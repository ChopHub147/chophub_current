import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getAuthenticatedAgent } from "@/lib/agent-auth";
import { agentCookieName } from "@/lib/admin-auth";
import { getLedgerSnapshot } from "@/lib/ledger-query";

export async function GET() {
  try {
    const agent = await getAuthenticatedAgent((await cookies()).get(agentCookieName)?.value);
    if (!agent) return NextResponse.json({ error: "Please sign in with an approved staff account." }, { status: 401 });
    const snapshot = await getLedgerSnapshot("agent", agent.id);
    return NextResponse.json(snapshot, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Agent earnings could not be loaded", error);
    return NextResponse.json({ error: "Agent earnings could not be loaded." }, { status: 500 });
  }
}
