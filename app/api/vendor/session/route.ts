import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getAuthenticatedVendor, vendorCookieName } from "@/lib/vendor-auth";

export async function GET() {
  const vendor = await getAuthenticatedVendor((await cookies()).get(vendorCookieName)?.value);
  return NextResponse.json({ vendor }, { headers: { "Cache-Control": "no-store" } });
}
