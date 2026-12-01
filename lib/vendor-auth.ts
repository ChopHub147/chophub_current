import "server-only";

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

export const vendorCookieName = "chophub-vendor";

const sessionDurationMs = 8 * 60 * 60 * 1000;
const setupTokenDurationMs = 24 * 60 * 60 * 1000;

function getSessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured");
  return secret;
}

function sign(value: string) {
  return createHmac("sha256", getSessionSecret()).update(value).digest("hex");
}

export function createVendorSession(accountId: number) {
  const value = `${accountId}:${Date.now()}`;
  return `${value}:${sign(value)}`;
}

function readVendorSession(session: string | undefined) {
  if (!session) return null;
  const [idText, timestampText, signature] = session.split(":");
  const id = Number(idText);
  const timestamp = Number(timestampText);
  if (!idText || !timestampText || !signature || !Number.isSafeInteger(id) || id < 1 || !Number.isFinite(timestamp)) return null;
  if (Date.now() - timestamp > sessionDurationMs || timestamp > Date.now() + 60_000) return null;
  const expected = Buffer.from(sign(`${idText}:${timestampText}`));
  const provided = Buffer.from(signature);
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) return null;
  return { id };
}

export async function getAuthenticatedVendor(session: string | undefined) {
  const parsed = readVendorSession(session);
  if (!parsed) return null;

  const [account] = await supabaseAdminRequest<Array<{
    id: number;
    vendor_id: number;
    email: string;
    password_hash: string | null;
    email_verified_at: string | null;
    account_status: "pending" | "approved" | "suspended";
  }>>(
    `vendor_accounts?id=eq.${parsed.id}&select=id,vendor_id,email,password_hash,email_verified_at,account_status&limit=1`
  );
  if (!account?.password_hash || !account.email_verified_at || account.account_status !== "approved") return null;

  const [vendor] = await supabaseAdminRequest<Array<{ id: number; name: string; active: boolean }>>(
    `vendors?id=eq.${account.vendor_id}&select=id,name,active&limit=1`
  );
  if (!vendor) return null;
  return { accountId: account.id, vendorId: vendor.id, name: vendor.name, email: account.email };
}

export function createVendorSetupToken() {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashVendorSetupToken(token),
    expiresAt: new Date(Date.now() + setupTokenDurationMs).toISOString(),
  };
}

export function hashVendorSetupToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
