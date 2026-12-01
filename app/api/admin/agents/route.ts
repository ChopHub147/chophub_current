import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { adminCookieName, isValidAdminSession } from "@/lib/admin-auth";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

type AgentAccount = {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  account_status: "pending" | "approved" | "suspended";
  created_at: string;
  approved_at: string | null;
  approved_by: string | null;
  commission_per_delivery: number;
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

const agentFields = "id,name,email,email_verified_at,account_status,created_at,approved_at,approved_by,commission_per_delivery,phone,whatsapp,service_area,date_of_birth,emergency_contact_name,emergency_contact_phone,bank_name,bank_account_name,bank_account_number,profile_photo_path";

async function requireAdmin() {
  return isValidAdminSession((await cookies()).get(adminCookieName)?.value);
}

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const agents = await supabaseAdminRequest<AgentAccount[]>(
      `agent_accounts?select=${agentFields}&order=created_at.desc`
    );
    const privateAgents = agents.map(({ profile_photo_path, ...agent }) => ({
      ...agent,
      profile_photo_url: profile_photo_path ? `/api/admin/agent-photo?agentId=${agent.id}` : null,
    }));
    return NextResponse.json(privateAgents, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load agent accounts", error);
    return NextResponse.json({ error: "Agent accounts could not be loaded." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null) as {
    id?: unknown;
    accountStatus?: unknown;
    commissionPerDelivery?: unknown;
  } | null;
  const id = typeof body?.id === "number" && Number.isSafeInteger(body.id) && body.id > 0
    ? body.id
    : null;
  const accountStatus = body?.accountStatus === "approved" || body?.accountStatus === "suspended"
    ? body.accountStatus
    : null;
  const commissionPerDelivery = typeof body?.commissionPerDelivery === "number" &&
      Number.isFinite(body.commissionPerDelivery) &&
      body.commissionPerDelivery >= 0 &&
      body.commissionPerDelivery <= 1_000_000
    ? Math.round(body.commissionPerDelivery * 100) / 100
    : null;
  if (id === null || (accountStatus === null && commissionPerDelivery === null)) {
    return NextResponse.json({ error: "A valid account id and update are required." }, { status: 400 });
  }

  try {
    const [existing] = await supabaseAdminRequest<Array<{
      id: number;
      email_verified_at: string | null;
    }>>(`agent_accounts?id=eq.${id}&select=id,email_verified_at&limit=1`);
    if (!existing) return NextResponse.json({ error: "Agent account not found." }, { status: 404 });
    if (accountStatus === "approved" && !existing.email_verified_at) {
      return NextResponse.json({ error: "The agent must verify their email before approval." }, { status: 409 });
    }

    const fields = {
      ...(accountStatus ? { account_status: accountStatus } : {}),
      ...(commissionPerDelivery !== null ? { commission_per_delivery: commissionPerDelivery } : {}),
      ...(accountStatus === "approved"
        ? {
          approved_at: new Date().toISOString(),
          approved_by: process.env.ADMIN_EMAIL || "ChopHub admin",
        }
        : {}),
    };
    const [updated] = await supabaseAdminRequest<AgentAccount[]>(
      `agent_accounts?id=eq.${id}${accountStatus === "approved" ? "&email_verified_at=not.is.null" : ""}&select=${agentFields}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(fields),
      }
    );
    if (!updated) {
      return NextResponse.json({ error: "The account changed before this update. Refresh and try again." }, { status: 409 });
    }
    const { profile_photo_path, ...privateAgent } = updated;
    return NextResponse.json({
      agent: {
        ...privateAgent,
        profile_photo_url: profile_photo_path ? `/api/admin/agent-photo?agentId=${privateAgent.id}` : null,
      },
    });
  } catch (error) {
    console.error("Could not update agent account", error);
    return NextResponse.json({ error: "Agent access could not be updated." }, { status: 500 });
  }
}
