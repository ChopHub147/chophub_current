import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { adminCookieName, isValidAdminSession } from "@/lib/admin-auth";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

type LedgerBalance = {
  recipient_type: "vendor" | "rider" | "agent";
  recipient_id: number;
  total_earned: number | string;
  total_paid: number | string;
  available_balance: number | string;
};

async function requireAdmin() {
  return isValidAdminSession((await cookies()).get(adminCookieName)?.value);
}

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const [agents, riders, vendors, vendorAccounts, balances, entries, payouts] = await Promise.all([
      supabaseAdminRequest<Array<{ id: number; name: string; email: string; account_status: string; commission_per_delivery: number }>>("agent_accounts?select=id,name,email,account_status,commission_per_delivery&order=name.asc"),
      supabaseAdminRequest<Array<{ id: number; name: string; phone: string; account_status: string }>>("riders?select=id,name,phone,account_status&order=name.asc"),
      supabaseAdminRequest<Array<{ id: number; name: string; active: boolean; onboarding_data: Record<string, unknown> | null }>>("vendors?select=id,name,active,onboarding_data&order=name.asc"),
      supabaseAdminRequest<Array<{ vendor_id: number; email: string; account_status: string; email_verified_at: string | null }>>("vendor_accounts?select=vendor_id,email,account_status,email_verified_at"),
      supabaseAdminRequest<LedgerBalance[]>("rpc/chophub_ledger_balances", { method: "POST", body: "{}" }),
      supabaseAdminRequest<Array<Record<string, unknown>>>("earning_ledger_entries?select=*&order=created_at.desc,id.desc&limit=150"),
      supabaseAdminRequest<Array<Record<string, unknown>>>("ledger_payouts?select=*&order=paid_at.desc,id.desc&limit=100"),
    ]);

    return NextResponse.json({
      agents,
      riders,
      vendors: vendors.map((vendor) => {
        const onboarding = vendor.onboarding_data ?? {};
        const account = vendorAccounts.find((item) => item.vendor_id === vendor.id);
        return {
          id: vendor.id,
          name: vendor.name,
          active: vendor.active,
          email: account?.email || (typeof onboarding.email === "string" ? onboarding.email : ""),
          portalAccountStatus: account?.account_status ?? null,
          portalSetupComplete: Boolean(account?.email_verified_at),
          bankName: typeof onboarding.bankName === "string" ? onboarding.bankName : "",
          accountName: typeof onboarding.accountName === "string" ? onboarding.accountName : "",
          accountNumber: typeof onboarding.accountNumber === "string" ? onboarding.accountNumber : "",
        };
      }),
      balances: balances.map((balance) => ({
        recipientType: balance.recipient_type,
        recipientId: balance.recipient_id,
        totalEarned: Number(balance.total_earned),
        totalPaid: Number(balance.total_paid),
        available: Number(balance.available_balance),
      })),
      entries,
      payouts,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Admin earnings ledger could not be loaded", error);
    return NextResponse.json({ error: "Earnings ledger could not be loaded. Apply the vendor cash-flow reconciliation SQL migration." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null) as {
    recipientType?: unknown;
    recipientId?: unknown;
    amount?: unknown;
    paymentReference?: unknown;
    note?: unknown;
  } | null;
  const recipientType = body?.recipientType === "vendor" || body?.recipientType === "rider" || body?.recipientType === "agent"
    ? body.recipientType
    : null;
  const recipientId = typeof body?.recipientId === "number" && Number.isSafeInteger(body.recipientId) && body.recipientId > 0
    ? body.recipientId
    : null;
  const amount = typeof body?.amount === "number" && Number.isFinite(body.amount) && body.amount > 0
    ? Math.round(body.amount * 100) / 100
    : null;
  const paymentReference = typeof body?.paymentReference === "string" ? body.paymentReference.trim() : "";
  const note = typeof body?.note === "string" ? body.note.trim() : "";
  if (!recipientType || recipientId === null || amount === null || !paymentReference || paymentReference.length > 120 || note.length > 500) {
    return NextResponse.json({ error: "Choose a recipient, enter a positive amount and transfer reference, and keep the note under 500 characters." }, { status: 400 });
  }

  try {
    const result = await supabaseAdminRequest<{ payout: Record<string, unknown> }>("rpc/chophub_record_ledger_payout", {
      method: "POST",
      body: JSON.stringify({
        p_recipient_type: recipientType,
        p_recipient_id: recipientId,
        p_amount: amount,
        p_payment_reference: paymentReference,
        p_note: note,
        p_recorded_by: process.env.ADMIN_EMAIL || "ChopHub admin",
      }),
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    console.error("Manual earnings payout could not be recorded", error);
    if (message.includes("Payout exceeds the available balance")) {
      return NextResponse.json({ error: "The payout amount is greater than the recipient's available balance." }, { status: 409 });
    }
    if (message.includes("No ledger account exists")) {
      return NextResponse.json({ error: "This recipient has no earnings balance yet." }, { status: 409 });
    }
    return NextResponse.json({ error: "Payout could not be recorded. Confirm the transfer details and ledger setup." }, { status: 500 });
  }
}
