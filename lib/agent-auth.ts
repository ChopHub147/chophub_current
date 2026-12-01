import "server-only";

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { supabaseAdminRequest } from "@/lib/supabase-admin";

export type AuthenticatedAgent = {
  id: number;
  name: string;
  email: string;
};

const sessionDurationMs = 8 * 60 * 60 * 1000;
const verificationDurationMs = 24 * 60 * 60 * 1000;

function getSessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured");
  return secret;
}

function sign(value: string) {
  return createHmac("sha256", getSessionSecret()).update(value).digest("hex");
}

export function createAgentSession(agentId: number) {
  const value = `${agentId}:${Date.now()}`;
  return `${value}:${sign(value)}`;
}

function readAgentSession(session: string | undefined) {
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

export async function getAuthenticatedAgent(
  session: string | undefined
): Promise<AuthenticatedAgent | null> {
  const parsed = readAgentSession(session);
  if (!parsed) return null;

  const [agent] = await supabaseAdminRequest<Array<{
    id: number;
    name: string;
    email: string;
    email_verified_at: string | null;
    account_status: "pending" | "approved" | "suspended";
  }>>(
    `agent_accounts?id=eq.${parsed.id}&select=id,name,email,email_verified_at,account_status&limit=1`
  );

  if (!agent || !agent.email_verified_at || agent.account_status !== "approved") return null;
  return { id: agent.id, name: agent.name, email: agent.email };
}

export function createEmailVerificationToken() {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashEmailVerificationToken(token),
    expiresAt: new Date(Date.now() + verificationDurationMs).toISOString(),
  };
}

export function hashEmailVerificationToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
