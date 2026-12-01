import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { adminCookieName, isValidAdminSession } from "@/lib/admin-auth";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

type VendorCharge = {
  id: number;
  recipient_id: number;
  recipient_name: string;
  amount: number | string;
  description: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

async function requireAdmin() {
  return isValidAdminSession((await cookies()).get(adminCookieName)?.value);
}

export async function GET(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orderId = Number(new URL(request.url).searchParams.get("orderId"));
  if (!Number.isSafeInteger(orderId) || orderId < 1) return NextResponse.json({ error: "A valid order is required." }, { status: 400 });

  try {
    const [order] = await supabaseAdminRequest<Array<{
      id: number;
      payment_status: string | null;
      pickup_vendors: Array<{ id?: number; name?: string }> | null;
    }>>(`orders?id=eq.${orderId}&select=id,payment_status,pickup_vendors&limit=1`);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

    const items = await supabaseAdminRequest<Array<{ vendor_id: number | null }>>(
      `order_items?order_id=eq.${orderId}&vendor_id=not.is.null&select=vendor_id`
    );
    const vendorIds = new Set<number>();
    for (const vendor of order.pickup_vendors ?? []) {
      if (typeof vendor.id === "number" && Number.isSafeInteger(vendor.id) && vendor.id > 0) vendorIds.add(vendor.id);
    }
    for (const item of items) {
      if (typeof item.vendor_id === "number" && Number.isSafeInteger(item.vendor_id) && item.vendor_id > 0) vendorIds.add(item.vendor_id);
    }

    const [vendors, charges] = await Promise.all([
      vendorIds.size
        ? supabaseAdminRequest<Array<{ id: number; name: string }>>(
            `vendors?id=in.(${[...vendorIds].join(",")})&select=id,name&order=name.asc`
          )
        : Promise.resolve([]),
      supabaseAdminRequest<VendorCharge[]>(
        `earning_ledger_entries?order_id=eq.${orderId}&recipient_type=eq.vendor&entry_type=eq.vendor_charge&select=id,recipient_id,recipient_name,amount,description,metadata,created_at&order=created_at.asc,id.asc`
      ),
    ]);

    return NextResponse.json({ vendors, charges }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Vendor charges could not be loaded", { orderId, error });
    return NextResponse.json({ error: "Vendor charges could not be loaded. Apply the vendor cash-flow reconciliation SQL migration." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null) as {
    orderId?: unknown;
    vendorId?: unknown;
    amount?: unknown;
  } | null;
  const orderId = typeof body?.orderId === "number" && Number.isSafeInteger(body.orderId) && body.orderId > 0 ? body.orderId : null;
  const vendorId = typeof body?.vendorId === "number" && Number.isSafeInteger(body.vendorId) && body.vendorId > 0 ? body.vendorId : null;
  const amount = typeof body?.amount === "number" && Number.isFinite(body.amount) && body.amount > 0
    ? Math.round(body.amount * 100) / 100
    : null;
  if (orderId === null || vendorId === null || amount === null) {
    return NextResponse.json({ error: "Choose an order and vendor, then enter a positive vendor charge." }, { status: 400 });
  }

  try {
    const result = await supabaseAdminRequest<{ entry: VendorCharge }>("rpc/chophub_record_vendor_charge", {
      method: "POST",
      body: JSON.stringify({
        p_order_id: orderId,
        p_vendor_id: vendorId,
        p_amount: amount,
        p_recorded_by: process.env.ADMIN_EMAIL || "ChopHub admin",
      }),
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    console.error("Vendor charge could not be recorded", { orderId, vendorId, error });
    if (message.includes("Confirm customer payment")) return NextResponse.json({ error: message }, { status: 409 });
    if (message.includes("Vendor is not associated") || message.includes("Vendor not found") || message.includes("Order not found")) {
      return NextResponse.json({ error: message }, { status: 409 });
    }
    if (message.includes("cannot be reduced below")) return NextResponse.json({ error: message }, { status: 409 });
    return NextResponse.json({ error: "Vendor charge could not be saved. Apply the vendor cash-flow reconciliation SQL migration, then try again." }, { status: 500 });
  }
}
