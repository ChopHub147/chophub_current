import { cookies } from "next/headers";
import { getAuthenticatedAgent } from "@/lib/agent-auth";
import { agentCookieName } from "@/lib/admin-auth";
import AgentLogin from "./login";
import AgentPortal from "./portal";

export default async function AgentPage() {
  const session = (await cookies()).get(agentCookieName)?.value;
  const agent = await getAuthenticatedAgent(session);

  if (!agent) return <AgentLogin />;

  return <AgentPortal agent={agent} />;
}