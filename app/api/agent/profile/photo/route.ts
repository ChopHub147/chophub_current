import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { agentCookieName } from "@/lib/admin-auth";
import { getAuthenticatedAgent, type AuthenticatedAgent } from "@/lib/agent-auth";
import { getPrivateAgentProfilePhoto, isAgentProfilePhotoStorageConfigured, uploadAgentProfilePhoto, validateAgentProfilePhoto } from "@/lib/agent-profile";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

export async function GET() {
  try {
    const agent = await getAuthenticatedAgent((await cookies()).get(agentCookieName)?.value);
    if (!agent) return NextResponse.json({ error: "Please sign in with your approved agent account." }, { status: 401 });
    const [profile] = await supabaseAdminRequest<Array<{ profile_photo_path: string | null }>>(
      `agent_accounts?id=eq.${agent.id}&account_status=eq.approved&select=profile_photo_path&limit=1`
    );
    if (!profile?.profile_photo_path) return NextResponse.json({ error: "No agent profile photo is available." }, { status: 404 });
    return await getPrivateAgentProfilePhoto(profile.profile_photo_path);
  } catch (error) {
    console.error("Agent profile photo could not be retrieved", error);
    return NextResponse.json({ error: "Agent profile photo could not be retrieved." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let agent: AuthenticatedAgent | null;
  try { agent = await getAuthenticatedAgent((await cookies()).get(agentCookieName)?.value); }
  catch (error) {
    console.error("Agent photo authorization failed", error);
    return NextResponse.json({ error: "Agent profile could not be authenticated." }, { status: 500 });
  }
  if (!agent) return NextResponse.json({ error: "Please sign in with your approved agent account." }, { status: 401 });

  let formData: FormData;
  try { formData = await request.formData(); }
  catch { return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 }); }
  const photo = formData.get("photo");
  if (!(photo instanceof File)) return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
  const validationError = await validateAgentProfilePhoto(photo);
  if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });
  if (!isAgentProfilePhotoStorageConfigured()) {
    return NextResponse.json({ error: "Private profile photo storage is not configured." }, { status: 503 });
  }

  try {
    const path = await uploadAgentProfilePhoto(agent.id, photo);
    const [updated] = await supabaseAdminRequest<Array<{ profile_photo_path: string }>>(
      `agent_accounts?id=eq.${agent.id}&account_status=eq.approved&select=profile_photo_path`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ profile_photo_path: path }),
      }
    );
    if (!updated) return NextResponse.json({ error: "Your agent account is no longer active. Refresh and try again." }, { status: 409 });
    return NextResponse.json({
      profilePhotoUrl: "/api/agent/profile/photo",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Agent profile photo could not be saved", { agentId: agent.id, error });
    return NextResponse.json({ error: "Agent profile photo could not be saved." }, { status: 500 });
  }
}
