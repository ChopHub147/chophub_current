import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { agentCookieName } from "@/lib/admin-auth";
import { getAuthenticatedAgent, type AuthenticatedAgent } from "@/lib/agent-auth";
import { agentProfileColumns, validateAgentProfile } from "@/lib/agent-profile";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

type AgentProfileRow = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  whatsapp: string | null;
  service_area: string | null;
  date_of_birth: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  bank_name: string | null;
  bank_account_name: string | null;
  bank_account_number: string | null;
  profile_photo_path: string | null;
};

async function getProfile(agentId: number) {
  const [profile] = await supabaseAdminRequest<AgentProfileRow[]>(
    `agent_accounts?id=eq.${agentId}&account_status=eq.approved&select=id,name,email,phone,whatsapp,service_area,date_of_birth,emergency_contact_name,emergency_contact_phone,bank_name,bank_account_name,bank_account_number,profile_photo_path&limit=1`
  );
  return profile;
}

export async function GET() {
  try {
    const agent = await getAuthenticatedAgent((await cookies()).get(agentCookieName)?.value);
    if (!agent) return NextResponse.json({ error: "Please sign in with your approved agent account." }, { status: 401 });
    const profile = await getProfile(agent.id);
    if (!profile) return NextResponse.json({ error: "Agent profile was not found." }, { status: 404 });
    const { profile_photo_path, ...privateProfile } = profile;
    return NextResponse.json({
      profile: {
        ...privateProfile,
        profile_photo_url: profile_photo_path ? "/api/agent/profile/photo" : null,
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Agent profile could not be loaded", error);
    return NextResponse.json({ error: "Agent profile could not be loaded." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  let agent: AuthenticatedAgent | null;
  try { agent = await getAuthenticatedAgent((await cookies()).get(agentCookieName)?.value); }
  catch (error) {
    console.error("Agent profile authorization failed", error);
    return NextResponse.json({ error: "Agent profile could not be authenticated." }, { status: 500 });
  }
  if (!agent) return NextResponse.json({ error: "Please sign in with your approved agent account." }, { status: 401 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "A valid agent profile update is required." }, { status: 400 });

  const validation = validateAgentProfile(body);
  if (!validation.data) return NextResponse.json({ error: validation.error }, { status: 400 });

  try {
    const [updated] = await supabaseAdminRequest<AgentProfileRow[]>(
      `agent_accounts?id=eq.${agent.id}&account_status=eq.approved&select=id,name,email,phone,whatsapp,service_area,date_of_birth,emergency_contact_name,emergency_contact_phone,bank_name,bank_account_name,bank_account_number,profile_photo_path`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(agentProfileColumns(validation.data)),
      }
    );
    if (!updated) return NextResponse.json({ error: "Agent profile changed or is no longer active. Refresh and try again." }, { status: 409 });
    const { profile_photo_path, ...privateProfile } = updated;
    return NextResponse.json({
      profile: {
        ...privateProfile,
        profile_photo_url: profile_photo_path ? "/api/agent/profile/photo" : null,
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Agent profile could not be saved", { agentId: agent.id, error });
    return NextResponse.json({ error: "Agent profile could not be saved." }, { status: 500 });
  }
}
