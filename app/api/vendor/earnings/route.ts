import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getLedgerSnapshot } from "@/lib/ledger-query";
import { getAuthenticatedVendor, vendorCookieName } from "@/lib/vendor-auth";

export async function GET() {
  try {
    const vendor = await getAuthenticatedVendor((await cookies()).get(vendorCookieName)?.value);
    if (!vendor) return NextResponse.json({ error: "Please sign in with your approved vendor account." }, { status: 401 });
    const snapshot = await getLedgerSnapshot("vendor", vendor.vendorId);
    return NextResponse.json(snapshot, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Vendor earnings could not be loaded", error);
    return NextResponse.json({ error: "Vendor earnings could not be loaded." }, { status: 500 });
  }
}
