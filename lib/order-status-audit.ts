import { supabaseAdminRequest } from "@/lib/supabase-admin";

export type OrderUpdateActor = {
  type: "admin" | "agent" | "rider" | "system";
  id: number | null;
  name: string;
};

type AuditedOrderUpdate = {
  orderId: number;
  expectedStatus: string;
  updates: Record<string, unknown>;
  actor: OrderUpdateActor;
  eventType?: string;
  note?: string;
  reason?: string;
};

export async function updateOrderWithAudit({
  orderId,
  expectedStatus,
  updates,
  actor,
  eventType = "",
  note = "",
  reason = "",
}: AuditedOrderUpdate) {
  return supabaseAdminRequest<{
    order: Record<string, unknown>;
    event: Record<string, unknown> | null;
  }>("rpc/chophub_update_order_status", {
    method: "POST",
    body: JSON.stringify({
      p_order_id: orderId,
      p_expected_status: expectedStatus,
      p_updates: updates,
      p_actor_type: actor.type,
      p_actor_id: actor.id,
      p_actor_name: actor.name,
      p_event_type: eventType,
      p_note: note,
      p_reason: reason,
    }),
  });
}

export async function confirmOrderPayment({
  orderId,
  expectedStatus,
  amountReceived,
  actor,
  note,
}: {
  orderId: number;
  expectedStatus: string;
  amountReceived: number;
  actor: { type: "admin" | "system"; id: number | null; name: string };
  note: string;
}) {
  return supabaseAdminRequest<{
    order: Record<string, unknown>;
    event: Record<string, unknown> | null;
  }>("rpc/chophub_confirm_order_payment", {
    method: "POST",
    body: JSON.stringify({
      p_order_id: orderId,
      p_expected_status: expectedStatus,
      p_amount_received: amountReceived,
      p_actor_type: actor.type,
      p_actor_name: actor.name,
      p_note: note,
    }),
  });
}
