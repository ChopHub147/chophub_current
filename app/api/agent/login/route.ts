import { NextResponse } from "next/server";
import { createAgentSession } from "@/lib/agent-auth";
import { verifyPassword } from "@/lib/customer-auth";
import { agentCookieName } from "@/lib/admin-auth";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { email?: unknown; password?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length === 0 || password.length > 128) {
    return NextResponse.json({ error: "Enter a valid email and password." }, { status: 400 });
  }

  try {
    const [agent] = await supabaseAdminRequest<Array<{
      id: number;
      name: string;
      password_hash: string;
      email_verified_at: string | null;
      account_status: "pending" | "approved" | "suspended";
    }>>(
      `agent_accounts?select=id,name,password_hash,email_verified_at,account_status&email=eq.${encodeURIComponent(email)}&limit=1`
    );

    if (!agent?.password_hash || !verifyPassword(password, agent.password_hash)) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    if (!agent.email_verified_at) {
      return NextResponse.json({ error: "Verify your email using the link we sent before signing in." }, { status: 403 });
    }
    if (agent.account_status !== "approved") {
      const message = agent.account_status === "pending"
        ? "Your email is verified. Your account is waiting for admin approval."
        : "This staff account is suspended. Contact an administrator.";
      return NextResponse.json({ error: message }, { status: 403 });
    }

    const response = NextResponse.json({ ok: true, agent: { id: agent.id, name: agent.name, email } });
    response.cookies.set(agentCookieName, createAgentSession(agent.id), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 8 * 60 * 60,
      path: "/",
    });
    return response;
  } catch (error) {
    console.error("Agent login failed", error);
    return NextResponse.json({ error: "Staff sign-in is temporarily unavailable." }, { status: 500 });
  }
}