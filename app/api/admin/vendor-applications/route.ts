import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { adminCookieName, isValidAdminSession } from "@/lib/admin-auth";
import { supabaseAdminRequest } from "@/lib/supabase-admin";
import { inviteVendorPortalAccount } from "@/lib/vendor-portal-access";

type VendorApplication = {
  id: number;
  business_name: string;
  owner_name: string;
  email: string;
  phone: string;
  address: string;
  status: "pending" | "approved" | "rejected";
  approved_vendor_id: number | null;
  onboarding_data: Record<string, unknown>;
};

async function requireAdmin() {
  return isValidAdminSession((await cookies()).get(adminCookieName)?.value);
}

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const applications = await supabaseAdminRequest<VendorApplication[]>("vendor_applications?select=*&order=submitted_at.desc");
    return NextResponse.json(applications);
  } catch (error) {
    console.error("Vendor applications could not be loaded", error);
    return NextResponse.json({ error: "Vendor applications could not be loaded. Apply supabase/vendor-self-signup.sql." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { id?: unknown; status?: unknown };
  try {
    body = await request.json() as { id?: unknown; status?: unknown };
  } catch {
    return NextResponse.json({ error: "A valid application update is required." }, { status: 400 });
  }

  const id = typeof body.id === "number" && Number.isInteger(body.id) && body.id > 0 ? body.id : null;
  const status = body.status === "approved" || body.status === "rejected" ? body.status : null;
  if (id === null || status === null) return NextResponse.json({ error: "Application id and a valid decision are required." }, { status: 400 });

  try {
    const [application] = await supabaseAdminRequest<VendorApplication[]>(`vendor_applications?id=eq.${id}&select=*&limit=1`);
    if (!application) return NextResponse.json({ error: "Application not found." }, { status: 404 });
    if (application.status !== "pending") return NextResponse.json({ error: "This application has already been reviewed." }, { status: 409 });

    let vendor: Record<string, unknown> | null = null;
    if (status === "approved") {
      const onboardingData = application.onboarding_data && typeof application.onboarding_data === "object"
        ? { ...application.onboarding_data, verificationStatus: "pending" }
        : { ownerName: application.owner_name, email: application.email, verificationStatus: "pending" };
      const [createdVendor] = await supabaseAdminRequest<Array<Record<string, unknown>>>("vendors?on_conflict=application_id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify({
          application_id: application.id,
          name: application.business_name,
          phone: application.phone,
          address: application.address,
          notes: "Vendor self-signup application approved; complete onboarding and catalog setup before activation.",
          active: false,
          onboarding_data: onboardingData,
        }),
      });
      if (!createdVendor) return NextResponse.json({ error: "The vendor record could not be created." }, { status: 500 });
      vendor = createdVendor;
    }

    const [updatedApplication] = await supabaseAdminRequest<VendorApplication[]>(`vendor_applications?id=eq.${id}`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ status, reviewed_at: new Date().toISOString(), approved_vendor_id: vendor?.id ?? null }),
    });
    let vendorPortalInviteSent = false;
    if (vendor && status === "approved") {
      try {
        vendorPortalInviteSent = await inviteVendorPortalAccount({
          vendorId: Number(vendor.id),
          email: application.email.trim().toLowerCase(),
          name: application.owner_name,
          requestUrl: request.url,
        });
      } catch (inviteError) {
        console.error("Approved vendor portal invite could not be sent", inviteError);
      }
    }
    return NextResponse.json({ application: updatedApplication, vendor, vendorPortalInviteSent });
  } catch (error) {
    console.error("Vendor application review failed", error);
    return NextResponse.json({ error: "The application could not be reviewed." }, { status: 500 });
  }
}