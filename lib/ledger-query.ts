import "server-only";

import { supabaseAdminRequest } from "@/lib/supabase-admin";

export type LedgerRecipientType = "vendor" | "rider" | "agent";

type RawLedgerBalance = {
  recipient_type: LedgerRecipientType;
  recipient_id: number;
  total_earned: number | string;
  total_paid: number | string;
  available_balance: number | string;
};

export async function getLedgerSnapshot(recipientType: LedgerRecipientType, recipientId: number) {
  const [balances, entries] = await Promise.all([
    supabaseAdminRequest<RawLedgerBalance[]>("rpc/chophub_ledger_balances", {
      method: "POST",
      body: "{}",
    }),
    supabaseAdminRequest<Array<Record<string, unknown>>>(
      `earning_ledger_entries?recipient_type=eq.${recipientType}&recipient_id=eq.${recipientId}&select=id,order_id,payout_id,entry_type,amount,gross_amount,fee_amount,description,metadata,created_at&order=created_at.desc,id.desc&limit=100`
    ),
  ]);
  const balance = balances.find((item) => item.recipient_type === recipientType && item.recipient_id === recipientId);
  return {
    balance: {
      totalEarned: Number(balance?.total_earned ?? 0),
      totalPaid: Number(balance?.total_paid ?? 0),
      available: Number(balance?.available_balance ?? 0),
    },
    entries,
  };
}
