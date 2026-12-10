import { NextResponse } from "next/server";
import { authenticateAgentRequest } from "@/lib/agents/auth";
import { checkRateLimit, getClientIp } from "@/lib/agents/rate-limit";

export async function GET(request: Request) {
  const rl = checkRateLimit(`policy:${getClientIp(request)}`, 60, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit excedido." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const auth = await authenticateAgentRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const nowIso = new Date().toISOString();
  await auth.admin
    .from("endpoint_agents")
    .update({
      last_seen_at: nowIso,
      status: "connected",
    })
    .eq("id", auth.agent.id);

  return NextResponse.json({
    ok: true,
    agent_id: auth.agent.id,
    agent_identifier: auth.agent.agent_identifier,
    status: "connected",
    policy: {
      collection_interval_minutes: auth.agent.collection_interval_minutes,
      collect_hardware: auth.agent.collect_hardware,
      collect_network: auth.agent.collect_network,
      collect_software: auth.agent.collect_software,
    },
  });
}
