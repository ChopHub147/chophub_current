import { NextResponse } from "next/server";
import { hashEmailVerificationToken } from "@/lib/agent-auth";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  if (!token || token.length > 128) {
    return NextResponse.redirect(new URL("/agent/verify?status=invalid", request.url));
  }

  try {
    const verified = await supabaseAdminRequest<Array<{ id: number }>>(
      `agent_accounts?verification_token_hash=eq.${hashEmailVerificationToken(token)}&verification_token_expires_at=gt.${encodeURIComponent(new Date().toISOString())}&email_verified_at=is.null&account_status=eq.pending`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          email_verified_at: new Date().toISOString(),
          verification_token_hash: null,
          verification_token_expires_at: null,
        }),
      }
    );
    const status = verified.length ? "verified" : "invalid";
    return NextResponse.redirect(new URL(`/agent/verify?status=${status}`, request.url));
  } catch (error) {
    console.error("Agent email verification failed", error);
    return NextResponse.redirect(new URL("/agent/verify?status=unavailable", request.url));
  }
}
