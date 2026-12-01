-- Apply after agent-accounts-order-audit.sql.
-- Private agent contact, payout, emergency, date-of-birth, and profile-photo data.

alter table public.agent_accounts
  add column if not exists phone text,
  add column if not exists whatsapp text,
  add column if not exists service_area text,
  add column if not exists date_of_birth date,
  add column if not exists emergency_contact_name text,
  add column if not exists emergency_contact_phone text,
  add column if not exists bank_name text,
  add column if not exists bank_account_name text,
  add column if not exists bank_account_number text,
  add column if not exists profile_photo_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'agent-photos',
  'agent-photos',
  false,
  4194304,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = 4194304,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Keep agent photos private" on storage.objects;
create policy "Keep agent photos private"
  on storage.objects as restrictive for all to anon, authenticated
  using (bucket_id <> 'agent-photos')
  with check (bucket_id <> 'agent-photos');
