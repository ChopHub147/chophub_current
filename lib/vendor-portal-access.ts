import "server-only";

import { sendVendorPortalSetupEmail } from "@/lib/email";
import { createVendorSetupToken } from "@/lib/vendor-auth";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

export async function inviteVendorPortalAccount(input: {
  vendorId: number;
  email: string;
  name: string;
  requestUrl: string;
}) {
  const [existingEmail] = await supabaseAdminRequest<Array<{ vendor_id: number }>>(
    `vendor_accounts?email=eq.${encodeURIComponent(input.email)}&select=vendor_id&limit=1`
  );
  if (existingEmail && existingEmail.vendor_id !== input.vendorId) {
    throw new Error("That email address is already linked to another vendor portal.");
  }

  const token = createVendorSetupToken();
  await supabaseAdminRequest("vendor_accounts?on_conflict=vendor_id", {
    method: "POST",
    headers: {
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({
      vendor_id: input.vendorId,
      email: input.email,
      password_hash: null,
      email_verified_at: null,
      account_status: "approved",
      setup_token_hash: token.tokenHash,
      setup_token_expires_at: token.expiresAt,
      updated_at: new Date().toISOString(),
    }),
  });

  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL;
  const vercelHost = process.env.VERCEL_URL;
  const origin = configuredOrigin
    ? new URL(configuredOrigin).origin
    : vercelHost
      ? `https://${vercelHost}`
      : process.env.NODE_ENV === "production"
        ? "https://www.chophub.ng"
        : new URL(input.requestUrl).origin;
  const setupUrl = new URL(`/vendor/setup?token=${encodeURIComponent(token.token)}`, origin).toString();
  return sendVendorPortalSetupEmail(input.email, input.name, setupUrl);
}
