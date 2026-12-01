import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { adminCookieName, isValidAdminSession } from "@/lib/admin-auth";
import { getPrivateAgentProfilePhoto } from "@/lib/agent-profile";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

export async function GET(request: Request) {
  if (!isValidAdminSession((await cookies()).get(adminCookieName)?.value)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const agentId = Number(new URL(request.url).searchParams.get("agentId"));
  if (!Number.isSafeInteger(agentId) || agentId < 1) {
    return NextResponse.json({ error: "A valid agent is required." }, { status: 400 });
  }

  try {
    const [agent] = await supabaseAdminRequest<Array<{ profile_photo_path: string | null }>>(
      `agent_accounts?id=eq.${agentId}&select=profile_photo_path&limit=1`
    );
    if (!agent?.profile_photo_path) return NextResponse.json({ error: "No agent profile photo is available." }, { status: 404 });
    return await getPrivateAgentProfilePhoto(agent.profile_photo_path);
  } catch (error) {
    console.error("Admin could not retrieve agent profile photo", { agentId, error });
    return NextResponse.json({ error: "Agent profile photo could not be retrieved." }, { status: 500 });
  }
}
