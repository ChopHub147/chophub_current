import { NextResponse } from "next/server";
import { verifyPassword } from "@/lib/customer-auth";
import { createVendorSession, vendorCookieName } from "@/lib/vendor-auth";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { email?: unknown; password?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length === 0 || password.length > 128) {
    return NextResponse.json({ error: "Enter the email address and password for your vendor portal." }, { status: 400 });
  }

  try {
    const [account] = await supabaseAdminRequest<Array<{
      id: number;
      vendor_id: number;
      email: string;
      password_hash: string | null;
      email_verified_at: string | null;
      account_status: "pending" | "approved" | "suspended";
    }>>(
      `vendor_accounts?email=eq.${encodeURIComponent(email)}&select=id,vendor_id,email,password_hash,email_verified_at,account_status&limit=1`
    );
    if (!account?.password_hash || !verifyPassword(password, account.password_hash)) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    if (!account.email_verified_at || account.account_status !== "approved") {
      return NextResponse.json({ error: "Vendor portal access is not active. Contact a ChopHub administrator." }, { status: 403 });
    }
    const [vendor] = await supabaseAdminRequest<Array<{ id: number; name: string }>>(
      `vendors?id=eq.${account.vendor_id}&select=id,name&limit=1`
    );
    if (!vendor) return NextResponse.json({ error: "This vendor account is no longer available." }, { status: 403 });

    const response = NextResponse.json({
      ok: true,
      vendor: { id: vendor.id, name: vendor.name, email: account.email },
    });
    response.cookies.set(vendorCookieName, createVendorSession(account.id), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 8 * 60 * 60,
      path: "/",
    });
    return response;
  } catch (error) {
    console.error("Vendor portal login failed", error);
    return NextResponse.json({ error: "Vendor sign-in is temporarily unavailable." }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(vendorCookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
    path: "/",
  });
  return response;
}
