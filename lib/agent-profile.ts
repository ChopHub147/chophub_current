export type AgentProfileData = {
  phone: string;
  whatsapp: string;
  service_area: string;
  date_of_birth: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  bank_name: string;
  bank_account_name: string;
  bank_account_number: string;
};

const imageSignatures: Record<string, (bytes: Buffer) => boolean> = {
  "image/jpeg": (bytes) => bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  "image/png": (bytes) => bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  "image/webp": (bytes) => bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP",
};

export function isAgentProfilePhotoStorageConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function validPhone(value: string) {
  return /^\+?[0-9\s()-]{7,24}$/.test(value);
}

export function validateAgentProfile(value: Record<string, unknown>):
  | { data: AgentProfileData; error?: never }
  | { data?: never; error: string } {
  const data: AgentProfileData = {
    phone: text(value.phone),
    whatsapp: text(value.whatsapp),
    service_area: text(value.serviceArea),
    date_of_birth: text(value.dateOfBirth),
    emergency_contact_name: text(value.emergencyContactName),
    emergency_contact_phone: text(value.emergencyContactPhone),
    bank_name: text(value.bankName),
    bank_account_name: text(value.bankAccountName),
    bank_account_number: text(value.bankAccountNumber).replace(/\s/g, ""),
  };

  if (!validPhone(data.phone) || !validPhone(data.whatsapp)) {
    return { error: "Enter valid phone and WhatsApp numbers, including the country code if needed." };
  }
  if (!data.service_area || data.service_area.length > 120) {
    return { error: "Enter your service area (up to 120 characters)." };
  }
  const parsedDateOfBirth = new Date(`${data.date_of_birth}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(data.date_of_birth) ||
    Number.isNaN(parsedDateOfBirth.getTime()) ||
    parsedDateOfBirth.toISOString().slice(0, 10) !== data.date_of_birth ||
    data.date_of_birth > new Date().toISOString().slice(0, 10)
  ) {
    return { error: "Enter a valid date of birth that is not in the future." };
  }
  if (!data.emergency_contact_name || data.emergency_contact_name.length > 100 || !validPhone(data.emergency_contact_phone)) {
    return { error: "Enter an emergency contact name and valid phone number." };
  }
  if (!data.bank_name || data.bank_name.length > 100 || !data.bank_account_name || data.bank_account_name.length > 100) {
    return { error: "Enter the bank name and account holder name." };
  }
  if (!/^\d{6,34}$/.test(data.bank_account_number)) {
    return { error: "Enter a valid bank account number using 6 to 34 digits." };
  }
  return { data };
}

export async function validateAgentProfilePhoto(file: File) {
  if (file.size < 1 || file.size > 4 * 1024 * 1024) {
    return "Profile photos must be 4 MB or smaller.";
  }
  const verifySignature = imageSignatures[file.type];
  if (!verifySignature || !verifySignature(Buffer.from(await file.slice(0, 16).arrayBuffer()))) {
    return "Profile photos must be JPG, PNG, or WebP images.";
  }
  return null;
}

export async function uploadAgentProfilePhoto(agentId: number, file: File) {
  const validationError = await validateAgentProfilePhoto(file);
  if (validationError) throw new Error(validationError);

  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) throw new Error("Private profile photo storage is not configured.");

  const path = `${agentId}/profile`;
  const response = await fetch(`${base.replace(/\/$/, "")}/storage/v1/object/agent-photos/${path}`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": file.type,
      "x-upsert": "true",
    },
    body: file,
    cache: "no-store",
  });
  if (!response.ok) {
    console.error("Private agent photo upload failed", { agentId, status: response.status });
    throw new Error("Could not upload the profile photo.");
  }
  return path;
}

export async function getPrivateAgentProfilePhoto(path: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) throw new Error("Private profile photo storage is not configured.");

  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  const response = await fetch(`${base.replace(/\/$/, "")}/storage/v1/object/agent-photos/${encodedPath}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  if (!response.ok) {
    console.error("Private agent photo link could not be created", { status: response.status });
    throw new Error("Could not retrieve the private profile photo.");
  }
  const contentType = response.headers.get("content-type");
  if (!contentType || !["image/jpeg", "image/png", "image/webp"].includes(contentType.split(";")[0])) {
    throw new Error("The stored agent profile photo has an invalid image type.");
  }
  return new Response(await response.arrayBuffer(), {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function agentProfileColumns(profile: AgentProfileData) {
  return {
    phone: profile.phone,
    whatsapp: profile.whatsapp,
    service_area: profile.service_area,
    date_of_birth: profile.date_of_birth,
    emergency_contact_name: profile.emergency_contact_name,
    emergency_contact_phone: profile.emergency_contact_phone,
    bank_name: profile.bank_name,
    bank_account_name: profile.bank_account_name,
    bank_account_number: profile.bank_account_number,
  };
}
