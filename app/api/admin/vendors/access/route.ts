import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { adminCookieName, isValidAdminSession } from "@/lib/admin-auth";
import { inviteVendorPortalAccount } from "@/lib/vendor-portal-access";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

export async function POST(request: Request) {
  if (!isValidAdminSession((await cookies()).get(adminCookieName)?.value)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null) as { vendorId?: unknown; email?: unknown } | null;
  const vendorId = typeof body?.vendorId === "number" && Number.isSafeInteger(body.vendorId) && body.vendorId > 0
    ? body.vendorId
    : null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (vendorId === null || !/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ error: "A vendor and valid portal email are required." }, { status: 400 });
  }

  try {
    const [vendor] = await supabaseAdminRequest<Array<{
      id: number;
      name: string;
      onboarding_data: { ownerName?: unknown } | null;
    }>>(`vendors?id=eq.${vendorId}&select=id,name,onboarding_data&limit=1`);
    if (!vendor) return NextResponse.json({ error: "Vendor not found." }, { status: 404 });
    const ownerName = typeof vendor.onboarding_data?.ownerName === "string"
      ? vendor.onboarding_data.ownerName
      : vendor.name;
    const sent = await inviteVendorPortalAccount({
      vendorId: vendor.id,
      email,
      name: ownerName,
      requestUrl: request.url,
    });
    if (!sent) {
      return NextResponse.json({
        error: "Vendor access was prepared, but the setup email could not be sent. Check RESEND_API_KEY and try again.",
      }, { status: 503 });
    }
    return NextResponse.json({ ok: true, email });
  } catch (error) {
    console.error("Vendor portal access could not be provisioned", error);
    const conflict = error instanceof Error && error.message.includes("already linked");
    const message = conflict
      ? error.message
      : "Vendor portal access could not be provisioned.";
    return NextResponse.json({ error: message }, { status: conflict ? 409 : 500 });
  }
}
