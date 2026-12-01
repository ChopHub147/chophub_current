import { NextResponse } from "next/server";
import { getAuthenticatedRider } from "@/lib/rider-auth";
import { getLedgerSnapshot } from "@/lib/ledger-query";

export async function GET() {
  try {
    const rider = await getAuthenticatedRider();
    if (!rider) return NextResponse.json({ error: "Please sign in with an approved rider account." }, { status: 401 });
    const snapshot = await getLedgerSnapshot("rider", rider.id);
    return NextResponse.json(snapshot, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Rider earnings could not be loaded", error);
    return NextResponse.json({ error: "Rider earnings could not be loaded." }, { status: 500 });
  }
}
