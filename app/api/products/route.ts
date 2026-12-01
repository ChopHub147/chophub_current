import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { adminCookieName, isValidAdminSession } from "@/lib/admin-auth";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

type ProductPayload = {
  id?: unknown;
  name?: unknown;
  description?: unknown;
  category?: unknown;
  section?: unknown;
  unit?: unknown;
  price?: unknown;
  image?: unknown;
  stock_status?: unknown;
};

async function requireAdmin() {
  const session = (await cookies()).get(adminCookieName)?.value;
  return isValidAdminSession(session);
}

function productFields(body: ProductPayload) {
  return {
    ...(typeof body.name === "string" ? { name: body.name.trim() } : {}),
    ...(typeof body.description === "string" ? { description: body.description.trim() } : {}),
    ...(typeof body.category === "string" ? { category: body.category.trim() } : {}),
    ...(body.section === "foodstuff" || body.section === "fresh-food" ? { section: body.section } : {}),
    ...(typeof body.unit === "string" ? { unit: body.unit.trim() } : {}),
    ...(typeof body.price === "number" && Number.isFinite(body.price) && body.price >= 0 ? { price: body.price } : {}),
    ...(typeof body.image === "string" ? { image: body.image.trim() } : {}),
    ...(body.stock_status === "in_stock" || body.stock_status === "limited" || body.stock_status === "unavailable"
      ? { stock_status: body.stock_status }
      : {}),
  };
}

export async function GET(request: Request) {
  const section = new URL(request.url).searchParams.get("section");
  if (section !== "foodstuff" && section !== "fresh-food") {
    return NextResponse.json({ error: "A valid product section is required" }, { status: 400 });
  }
  let products: Array<Record<string, unknown>>;
  let removedProducts: Array<Record<string, unknown>> = [];
  try {
    products = await supabaseAdminRequest(`products?select=id,name,description,category,subcategory,section,unit,price,image,stock_status,variant_options&section=eq.${section}&is_deleted=eq.false&order=id.asc`);
  } catch {
    try {
      products = await supabaseAdminRequest(`products?select=id,name,description,category,subcategory,section,unit,price,image,stock_status&section=eq.${section}&is_deleted=eq.false&order=id.asc`);
      products = products.map((product) => ({ ...product, variant_options: [] }));
    } catch {
      try {
        const legacyProducts = await supabaseAdminRequest<Array<Record<string, unknown>>>(`products?select=id,name,description,category,subcategory,section,unit,price,image,stock_status&section=eq.${section}&order=id.asc`);
        products = legacyProducts.map((product) => ({ ...product, variant_options: [] }));
      } catch {
        const legacyProducts = await supabaseAdminRequest<Array<Record<string, unknown>>>(`products?select=id,name,description,category,section,unit,price,image,stock_status&section=eq.${section}&order=id.asc`);
        products = legacyProducts.map((product) => ({ ...product, subcategory: "", variant_options: [] }));
      }
    }
  }
  try {
    removedProducts = await supabaseAdminRequest(`products?select=id,name,section&section=eq.${section}&is_deleted=eq.true&order=id.asc`);
  } catch {
    removedProducts = [];
  }
  return NextResponse.json([...products, ...removedProducts.map((product) => ({ ...product, is_deleted: true }))], {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json()) as ProductPayload;
  const id = typeof body.id === "string" ? body.id.trim() : "";
  const fields = productFields(body);
  if (!id || !fields.name || !fields.category || !fields.section || !fields.unit || fields.price === undefined) {
    return NextResponse.json({ error: "Id, name, category, section, unit, and price are required" }, { status: 400 });
  }
  return NextResponse.json(await supabaseAdminRequest("products", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ id, ...fields }),
  }));
}

export async function PATCH(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json()) as ProductPayload;
  const id = typeof body.id === "string" ? body.id.trim() : "";
  const fields = productFields(body);
  if (!id || Object.keys(fields).length === 0) {
    return NextResponse.json({ error: "A product id and at least one valid field are required" }, { status: 400 });
  }
  return NextResponse.json(await supabaseAdminRequest(`products?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(fields),
  }));
}

export async function DELETE(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "A product id is required" }, { status: 400 });
  await supabaseAdminRequest(`products?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
  return NextResponse.json({ success: true });
}
