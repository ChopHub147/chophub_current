-- Apply after earnings-ledger.sql and agent-accounts-order-audit.sql.
-- This preserves legacy vendor_earning rows but excludes them from vendor balances.

alter table public.orders
  add column if not exists amount_received numeric(12, 2),
  add column if not exists amount_received_at timestamptz;

alter table public.orders
  drop constraint if exists orders_amount_received_positive_check;
alter table public.orders
  add constraint orders_amount_received_positive_check
  check (amount_received is null or amount_received > 0);

update public.orders
   set amount_received = total_amount,
       amount_received_at = coalesce(payment_confirmed_at, created_at)
 where payment_method = 'paystack'
   and payment_status = 'paid'
   and amount_received is null;

alter table public.earning_ledger_entries
  drop constraint if exists earning_ledger_entries_entry_type_check;
alter table public.earning_ledger_entries
  add constraint earning_ledger_entries_entry_type_check
  check (entry_type in (
    'vendor_earning', 'vendor_charge', 'rider_earning', 'agent_commission',
    'payout', 'adjustment'
  ));

update public.earning_ledger_entries
   set metadata = metadata || jsonb_build_object('legacy_customer_price_model', true),
       description = 'Legacy estimate (excluded from vendor balance): ' || description
 where recipient_type = 'vendor'
   and entry_type = 'vendor_earning'
   and coalesce(metadata->>'legacy_customer_price_model', 'false') <> 'true';

create or replace function public.chophub_confirm_order_payment(
  p_order_id bigint,
  p_expected_status text,
  p_amount_received numeric,
  p_actor_type text,
  p_actor_name text,
  p_note text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_order public.orders%rowtype;
  updated_order public.orders%rowtype;
  event_row public.order_events%rowtype;
begin
  if p_actor_type is null
     or p_actor_type not in ('admin', 'system')
     or nullif(btrim(p_actor_name), '') is null
     or p_amount_received is null
     or p_amount_received <= 0 then
    raise exception 'A valid payment amount and authorized confirmer are required';
  end if;

  select *
    into current_order
    from public.orders
   where id = p_order_id
   for update;

  if not found then
    raise exception 'Order not found';
  end if;
  if current_order.status is distinct from p_expected_status then
    raise exception 'Order changed; refresh and try again';
  end if;
  if current_order.payment_status is distinct from 'pending' then
    raise exception 'Only a pending order payment can be confirmed';
  end if;
  if (p_actor_type = 'admin' and current_order.payment_method is distinct from 'bank_transfer')
     or (p_actor_type = 'system' and current_order.payment_method is distinct from 'paystack') then
    raise exception 'Payment method does not match the confirmer';
  end if;
  if round(p_amount_received, 2) is distinct from round(current_order.total_amount, 2) then
    raise exception 'Received amount must match the full order total';
  end if;

  update public.orders
     set status = 'new',
         payment_status = 'paid',
         payment_confirmed_at = now(),
         amount_received = round(p_amount_received, 2),
         amount_received_at = now()
   where id = p_order_id
   returning * into updated_order;

  insert into public.order_events (
    order_id, event_type, note, actor_type, actor_id, actor_name,
    from_status, to_status, reason
  )
  values (
    p_order_id,
    'payment_confirmed',
    coalesce(nullif(btrim(p_note), ''), 'Full order payment confirmed.'),
    p_actor_type,
    null,
    btrim(p_actor_name),
    case when updated_order.status is distinct from current_order.status then current_order.status else null end,
    case when updated_order.status is distinct from current_order.status then updated_order.status else null end,
    ''
  )
  returning * into event_row;

  return jsonb_build_object(
    'order', to_jsonb(updated_order),
    'event', to_jsonb(event_row)
  );
end;
$$;

revoke all on function public.chophub_confirm_order_payment(bigint, text, numeric, text, text, text)
  from public, anon, authenticated;
grant execute on function public.chophub_confirm_order_payment(bigint, text, numeric, text, text, text)
  to service_role;

create or replace function public.chophub_accrue_order_earnings(p_order_id bigint)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  completed_order public.orders%rowtype;
  agent_rate numeric(12, 2);
begin
  select *
    into completed_order
    from public.orders
   where id = p_order_id
   for update;

  if not found
     or completed_order.status <> 'delivered'
     or completed_order.payment_status <> 'paid' then
    return;
  end if;

  if completed_order.rider_id is not null and coalesce(completed_order.delivery_fee, 0) > 0 then
    insert into public.earning_ledger_entries (
      recipient_type, recipient_id, recipient_name, order_id, entry_type,
      amount, gross_amount, description
    )
    values (
      'rider',
      completed_order.rider_id,
      coalesce(nullif(completed_order.rider_name, ''), 'Rider'),
      p_order_id,
      'rider_earning',
      completed_order.delivery_fee,
      completed_order.delivery_fee,
      'Delivery fee for completed order #' || p_order_id
    )
    on conflict (order_id, recipient_type, recipient_id, entry_type) do nothing;
  end if;

  if completed_order.assigned_agent_id is not null then
    select commission_per_delivery
      into agent_rate
      from public.agent_accounts
     where id = completed_order.assigned_agent_id;

    if coalesce(agent_rate, 0) > 0 then
      insert into public.earning_ledger_entries (
        recipient_type, recipient_id, recipient_name, order_id, entry_type,
        amount, gross_amount, description
      )
      values (
        'agent',
        completed_order.assigned_agent_id,
        coalesce(nullif(completed_order.assigned_agent_name, ''), 'Agent'),
        p_order_id,
        'agent_commission',
        agent_rate,
        agent_rate,
        'Completion commission for order #' || p_order_id
      )
      on conflict (order_id, recipient_type, recipient_id, entry_type) do nothing;
    end if;
  end if;
end;
$$;

create or replace function public.chophub_ledger_balances()
returns table (
  recipient_type text,
  recipient_id bigint,
  total_earned numeric,
  total_paid numeric,
  available_balance numeric
)
language sql
security definer
set search_path = public, pg_temp
as $$
  select entry.recipient_type,
         entry.recipient_id,
         coalesce(sum(entry.amount) filter (
           where (entry.recipient_type = 'vendor' and entry.entry_type = 'vendor_charge')
              or (entry.recipient_type = 'rider' and entry.entry_type = 'rider_earning')
              or (entry.recipient_type = 'agent' and entry.entry_type = 'agent_commission')
         ), 0) as total_earned,
         coalesce(-sum(entry.amount) filter (where entry.entry_type = 'payout'), 0) as total_paid,
         coalesce(sum(entry.amount) filter (
           where not (entry.recipient_type = 'vendor' and entry.entry_type = 'vendor_earning')
         ), 0) as available_balance
    from public.earning_ledger_entries entry
   group by entry.recipient_type, entry.recipient_id;
$$;

create or replace function public.chophub_record_vendor_charge(
  p_order_id bigint,
  p_vendor_id bigint,
  p_amount numeric,
  p_recorded_by text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  order_row public.orders%rowtype;
  vendor_name_snapshot text;
  charge_entry public.earning_ledger_entries%rowtype;
  current_balance numeric(12, 2);
begin
  if p_order_id is null or p_vendor_id is null or p_amount is null
     or p_amount <= 0 or round(p_amount, 2) <> p_amount
     or nullif(btrim(p_recorded_by), '') is null then
    raise exception 'A valid order, vendor, positive amount, and admin identity are required';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('vendor:' || p_vendor_id::text, 0));

  select *
    into order_row
    from public.orders
   where id = p_order_id
   for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if order_row.payment_status is distinct from 'paid' then
    raise exception 'Confirm customer payment before recording a vendor charge';
  end if;
  if not exists (select 1 from public.vendors where id = p_vendor_id) then
    raise exception 'Vendor not found';
  end if;
  if not exists (
    select 1
      from public.order_items
     where order_id = p_order_id and vendor_id = p_vendor_id
  ) and not exists (
    select 1
      from jsonb_array_elements(
        case when jsonb_typeof(order_row.pickup_vendors) = 'array'
             then order_row.pickup_vendors else '[]'::jsonb end
      ) as selected_vendor(value)
     where selected_vendor.value->>'id' = p_vendor_id::text
  ) then
    raise exception 'Vendor is not associated with this order';
  end if;

  select name into vendor_name_snapshot
    from public.vendors
   where id = p_vendor_id;

  insert into public.earning_ledger_entries as current_entry (
    recipient_type, recipient_id, recipient_name, order_id, entry_type,
    amount, gross_amount, description, metadata
  )
  values (
    'vendor',
    p_vendor_id,
    vendor_name_snapshot,
    p_order_id,
    'vendor_charge',
    round(p_amount, 2),
    round(p_amount, 2),
    'Confirmed vendor charge for order #' || p_order_id,
    jsonb_build_object('recorded_by', btrim(p_recorded_by))
  )
  on conflict (order_id, recipient_type, recipient_id, entry_type)
  do update set
    amount = excluded.amount,
    gross_amount = excluded.gross_amount,
    recipient_name = excluded.recipient_name,
    description = excluded.description,
    metadata = current_entry.metadata || jsonb_build_object(
      'recorded_by', excluded.metadata->>'recorded_by',
      'revisions',
      coalesce(current_entry.metadata->'revisions', '[]'::jsonb)
        || jsonb_build_array(jsonb_build_object(
          'amount', current_entry.amount,
          'changed_at', now(),
          'changed_by', excluded.metadata->>'recorded_by'
        ))
    )
  returning * into charge_entry;

  select coalesce(sum(amount), 0)
    into current_balance
    from public.earning_ledger_entries
   where recipient_type = 'vendor'
     and recipient_id = p_vendor_id
     and entry_type <> 'vendor_earning';
  if current_balance < 0 then
    raise exception 'Vendor charge cannot be reduced below the amount already paid';
  end if;

  return jsonb_build_object('entry', to_jsonb(charge_entry));
end;
$$;

create or replace function public.chophub_record_ledger_payout(
  p_recipient_type text,
  p_recipient_id bigint,
  p_amount numeric,
  p_payment_reference text,
  p_note text,
  p_recorded_by text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  available_balance numeric(12, 2);
  recipient_name_snapshot text;
  payout_row public.ledger_payouts%rowtype;
  payout_entry public.earning_ledger_entries%rowtype;
begin
  if p_recipient_type not in ('vendor', 'rider', 'agent')
     or p_recipient_id is null
     or p_amount is null
     or p_amount <= 0
     or round(p_amount, 2) <> p_amount
     or nullif(btrim(p_payment_reference), '') is null
     or nullif(btrim(p_recorded_by), '') is null then
    raise exception 'A valid recipient, positive amount, payment reference, and admin identity are required';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(p_recipient_type || ':' || p_recipient_id::text, 0)
  );

  select coalesce(sum(amount), 0)
    into available_balance
    from public.earning_ledger_entries
   where recipient_type = p_recipient_type
     and recipient_id = p_recipient_id
     and not (recipient_type = 'vendor' and entry_type = 'vendor_earning');

  if p_amount > available_balance then
    raise exception 'Payout exceeds the available balance';
  end if;

  select recipient_name
    into recipient_name_snapshot
    from public.earning_ledger_entries
   where recipient_type = p_recipient_type
     and recipient_id = p_recipient_id
     and not (recipient_type = 'vendor' and entry_type = 'vendor_earning')
   order by id desc
   limit 1;

  if recipient_name_snapshot is null then
    raise exception 'No ledger account exists for this recipient';
  end if;

  insert into public.ledger_payouts (
    recipient_type, recipient_id, recipient_name, amount,
    payment_reference, note, recorded_by
  )
  values (
    p_recipient_type, p_recipient_id, recipient_name_snapshot, p_amount,
    btrim(p_payment_reference), coalesce(btrim(p_note), ''), btrim(p_recorded_by)
  )
  returning * into payout_row;

  insert into public.earning_ledger_entries (
    recipient_type, recipient_id, recipient_name, payout_id, entry_type,
    amount, description, metadata
  )
  values (
    p_recipient_type,
    p_recipient_id,
    recipient_name_snapshot,
    payout_row.id,
    'payout',
    -p_amount,
    'Manual bank-transfer payout',
    jsonb_build_object('payment_reference', btrim(p_payment_reference))
  )
  returning * into payout_entry;

  return jsonb_build_object('payout', to_jsonb(payout_row), 'entry', to_jsonb(payout_entry));
end;
$$;

revoke all on function public.chophub_record_vendor_charge(bigint, bigint, numeric, text)
  from public, anon, authenticated;
grant execute on function public.chophub_record_vendor_charge(bigint, bigint, numeric, text)
  to service_role;
