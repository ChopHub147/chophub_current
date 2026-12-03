import { NextResponse } from "next/server";
import { createEmailVerificationToken } from "@/lib/agent-auth";
import { hashPassword, verifyPassword } from "@/lib/customer-auth";
import { sendAgentVerificationEmail } from "@/lib/email";
import { supabaseAdminRequest } from "@/lib/supabase-admin";
import { agentProfileColumns, isAgentProfilePhotoStorageConfigured, validateAgentProfile, validateAgentProfilePhoto, uploadAgentProfilePhoto } from "@/lib/agent-profile";

const genericResponse = () => NextResponse.json({
  ok: true,
  message: "If this email can be registered, a verification link will be sent. Verify it and wait for admin approval.",
}, { status: 202 });

function verificationUrl(requestUrl: string, token: string) {
  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL;
  const vercelHost = process.env.VERCEL_URL;
  const origin = process.env.VERCEL_ENV === "production"
    ? "https://www.chophub.ng"
    : configuredOrigin
      ? new URL(configuredOrigin).origin
      : vercelHost
        ? `https://${vercelHost}`
        : process.env.NODE_ENV === "production"
          ? "https://www.chophub.ng"
          : new URL(requestUrl).origin;
  return new URL(`/api/agent/verify?token=${encodeURIComponent(token)}`, origin).toString();
}

export async function POST(request: Request) {
  let formData: FormData;
  try { formData = await request.formData(); }
  catch { return NextResponse.json({ error: "Complete the agent application form." }, { status: 400 }); }
  const name = typeof formData.get("name") === "string" ? String(formData.get("name")).trim().replace(/\s+/g, " ") : "";
  const email = typeof formData.get("email") === "string" ? String(formData.get("email")).trim().toLowerCase() : "";
  const password = typeof formData.get("password") === "string" ? String(formData.get("password")) : "";
  const profileValidation = validateAgentProfile({
    phone: formData.get("phone"),
    whatsapp: formData.get("whatsapp"),
    serviceArea: formData.get("serviceArea"),
    dateOfBirth: formData.get("dateOfBirth"),
    emergencyContactName: formData.get("emergencyContactName"),
    emergencyContactPhone: formData.get("emergencyContactPhone"),
    bankName: formData.get("bankName"),
    bankAccountName: formData.get("bankAccountName"),
    bankAccountNumber: formData.get("bankAccountNumber"),
  });
  const photoValue = formData.get("photo");
  if (photoValue !== null && !(photoValue instanceof File)) {
    return NextResponse.json({ error: "Choose a valid profile photo." }, { status: 400 });
  }
  const photo = photoValue instanceof File && photoValue.size > 0 ? photoValue : null;
  const photoError = photo ? await validateAgentProfilePhoto(photo) : null;
  if (photoError) return NextResponse.json({ error: photoError }, { status: 400 });
  if (photo && !isAgentProfilePhotoStorageConfigured()) {
    return NextResponse.json({ error: "Private photo storage is not configured. Remove the photo and contact ChopHub to apply without one." }, { status: 503 });
  }

  if (
    name.length < 2 ||
    name.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length < 10 ||
    password.length > 128 ||
    !profileValidation.data
  ) {
    return NextResponse.json({
      error: profileValidation.error || "Enter your name, valid email, complete contact details, and a password between 10 and 128 characters.",
    }, { status: 400 });
  }

  try {
    const [existing] = await supabaseAdminRequest<Array<{
      id: number;
      password_hash: string;
      email_verified_at: string | null;
      account_status: "pending" | "approved" | "suspended";
      verification_sent_at: string | null;
    }>>(
      `agent_accounts?select=id,password_hash,email_verified_at,account_status,verification_sent_at&email=eq.${encodeURIComponent(email)}&limit=1`
    );

    if (existing) {
      if (existing.account_status !== "pending" || !verifyPassword(password, existing.password_hash)) {
        return genericResponse();
      }
    }

    const shouldSendVerification = !existing?.email_verified_at &&
      (!existing?.verification_sent_at || Date.now() - Date.parse(existing.verification_sent_at) >= 60_000);
    const verification = shouldSendVerification ? createEmailVerificationToken() : null;
    let accountId: number;

    if (existing) {
      await supabaseAdminRequest(
        `agent_accounts?id=eq.${existing.id}&account_status=eq.pending`,
        {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({
            name,
            ...agentProfileColumns(profileValidation.data),
            ...(verification ? {
              verification_token_hash: verification.tokenHash,
              verification_token_expires_at: verification.expiresAt,
            } : {}),
          }),
        }
      );
      accountId = existing.id;
    } else {
      const [created] = await supabaseAdminRequest<Array<{ id: number }>>("agent_accounts", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          name,
          email,
          password_hash: hashPassword(password),
          account_status: "pending",
          ...agentProfileColumns(profileValidation.data),
          ...(verification ? {
            verification_token_hash: verification.tokenHash,
            verification_token_expires_at: verification.expiresAt,
          } : {}),
        }),
      });
      if (!created) throw new Error("Agent account was not created");
      accountId = created.id;
    }

    if (photo) {
      const path = await uploadAgentProfilePhoto(accountId, photo);
      const [updated] = await supabaseAdminRequest<Array<{ id: number }>>(
        `agent_accounts?id=eq.${accountId}&account_status=eq.pending&select=id`,
        {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({ profile_photo_path: path }),
        }
      );
      if (!updated) {
        return NextResponse.json({
          error: "Your application was saved, but its profile photo could not be attached. Contact ChopHub to complete your application.",
        }, { status: 503 });
      }
    }

    if (!shouldSendVerification || !verification) {
      return NextResponse.json({
        ok: true,
        message: existing?.email_verified_at
          ? "Your application details were updated. Your account is waiting for admin approval."
          : "Your application is saved. Check your email for the verification link.",
      }, { status: 202 });
    }

    await supabaseAdminRequest(`agent_accounts?id=eq.${accountId}&account_status=eq.pending&email_verified_at=is.null`, {
      method: "PATCH",
      body: JSON.stringify({ verification_sent_at: new Date().toISOString() }),
    });
    const emailSent = await sendAgentVerificationEmail(
      email,
      name,
      verificationUrl(request.url, verification.token)
    );
    if (!emailSent) {
      console.error("Agent verification email could not be sent", { agentId: accountId });
      return NextResponse.json({
        error: "Your application is saved, but the verification email could not be sent. Please try again in one minute.",
      }, { status: 503 });
    }

    return genericResponse();
  } catch (error) {
    if (error instanceof Error && error.message.includes("23505")) {
      return genericResponse();
    }
    console.error("Agent signup failed", error);
    return NextResponse.json({
      error: error instanceof Error && /profile photo/i.test(error.message)
        ? `Your application was saved, but ${error.message} Please retry your application to finish setup.`
        : "Agent signup is temporarily unavailable. Please try again.",
    }, { status: error instanceof Error && /profile photo/i.test(error.message) ? 503 : 500 });
  }
}
