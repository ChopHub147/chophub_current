import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/customer-auth";
import { hashVendorSetupToken } from "@/lib/vendor-auth";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { token?: unknown; password?: unknown } | null;
  const token = typeof body?.token === "string" ? body.token : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!token || token.length > 128 || password.length < 10 || password.length > 128) {
    return NextResponse.json({ error: "Use a valid setup link and a password between 10 and 128 characters." }, { status: 400 });
  }

  try {
    const now = new Date().toISOString();
    const accounts = await supabaseAdminRequest<Array<{ id: number }>>(
      `vendor_accounts?setup_token_hash=eq.${hashVendorSetupToken(token)}&setup_token_expires_at=gt.${encodeURIComponent(now)}&account_status=eq.approved&select=id&limit=1`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          password_hash: hashPassword(password),
          email_verified_at: now,
          setup_token_hash: null,
          setup_token_expires_at: null,
          updated_at: now,
        }),
      }
    );
    if (!accounts.length) return NextResponse.json({ error: "This setup link is invalid or expired. Ask an administrator to send a new one." }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Vendor portal password setup failed", error);
    return NextResponse.json({ error: "Vendor portal setup is temporarily unavailable." }, { status: 500 });
  }
}
