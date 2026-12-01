import { NextResponse } from "next/server";
import { sendWelcomeEmail } from "@/lib/email";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

const businessTypes = new Set([
  "Restaurant / Food Seller",
  "Meat / Poultry / Fish",
  "Grocery / Supermarket",
  "Bakery / Confectionery",
  "Fresh Food / Produce",
  "Other",
]);

function text(value: unknown, maxLength: number) {
  return typeof value === "string" && value.trim().length <= maxLength ? value.trim() : "";
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 16_000) return NextResponse.json({ error: "The application is too large." }, { status: 413 });

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Submit the application using the form." }, { status: 400 });
  }

  if (text(body.website, 200)) return NextResponse.json({ success: true });

  const businessName = text(body.businessName, 120);
  const ownerName = text(body.ownerName, 100);
  const email = text(body.email, 254).toLowerCase();
  const phone = text(body.phone, 30);
  const whatsapp = text(body.whatsapp, 30);
  const businessType = text(body.businessType, 80);
  const address = text(body.address, 300);
  const area = text(body.area, 120);
  const landmark = text(body.landmark, 150);
  const yearsInBusiness = text(body.yearsInBusiness, 40);
  const description = text(body.description, 1200);
  const supplyItemNames = text(body.supplyItems, 2400).split(/\r?\n/).map((item) => item.trim()).filter(Boolean).slice(0, 20);
  const accountName = text(body.accountName, 120);
  const bankName = text(body.bankName, 100);
  const accountNumber = text(body.accountNumber, 20);
  const paymentContact = text(body.paymentContact, 100);
  const scheduleInput = body.schedule && typeof body.schedule === "object" && !Array.isArray(body.schedule)
    ? body.schedule as Record<string, unknown>
    : {};
  const openingDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const schedule: Record<string, { opening: string; closing: string; available: boolean }> = {};

  for (const day of openingDays) {
    const entry = scheduleInput[day] && typeof scheduleInput[day] === "object" && !Array.isArray(scheduleInput[day])
      ? scheduleInput[day] as Record<string, unknown>
      : {};
    const available = entry.available === true;
    const opening = text(entry.opening, 5);
    const closing = text(entry.closing, 5);
    if (available && (!/^([01]\d|2[0-3]):[0-5]\d$/.test(opening) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(closing) || opening >= closing)) {
      return NextResponse.json({ error: `Enter valid opening and closing times for ${day}.` }, { status: 400 });
    }
    schedule[day] = { opening, closing, available };
  }

  if ([businessName, ownerName, phone, address, area].some((value) => !value)) {
    return NextResponse.json({ error: "Complete all required fields." }, { status: 400 });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  if (!/^[+()0-9\s.-]{7,30}$/.test(phone) || phone.replace(/\D/g, "").length < 7) {
    return NextResponse.json({ error: "Enter a valid phone number." }, { status: 400 });
  }
  if (!businessTypes.has(businessType)) return NextResponse.json({ error: "Select a valid business type." }, { status: 400 });
  if (!openingDays.some((day) => schedule[day].available)) return NextResponse.json({ error: "Select at least one opening day." }, { status: 400 });
  if ([accountName, bankName, accountNumber].some(Boolean) && (!accountName || !bankName || !/^\d{6,20}$/.test(accountNumber))) {
    return NextResponse.json({ error: "Enter the account name, bank name, and a valid account number, or leave all three blank." }, { status: 400 });
  }

  const supplyItems = supplyItemNames.map((name) => ({ name, unit: "", price: "", notes: "" }));
  const onboardingData = {
    ownerName,
    email,
    whatsapp,
    yearsInBusiness,
    area,
    landmark,
    businessTypes: [businessType],
    description,
    supplyItems,
    schedule,
    accountName,
    bankName,
    accountNumber,
    paymentContact,
    verificationStatus: "pending",
  };

  try {
    await supabaseAdminRequest("vendor_applications", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        business_name: businessName,
        owner_name: ownerName,
        email,
        phone,
        whatsapp,
        business_type: businessType,
        address,
        area,
        landmark,
        years_in_business: yearsInBusiness,
        description,
        supply_items: supplyItems,
        onboarding_data: onboardingData,
      }),
    });
  } catch (error) {
    console.error("Vendor application could not be saved", error);
    return NextResponse.json({ error: "We couldn’t submit your application right now. Please try again later." }, { status: 503 });
  }

  await sendWelcomeEmail(email, ownerName, "vendor");
  return NextResponse.json({ success: true }, { status: 201 });
}