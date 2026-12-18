import { NextResponse } from "next/server";
import { authenticateAgentRequest } from "@/lib/agents/auth";
import { checkRateLimit, getClientIp } from "@/lib/agents/rate-limit";
import {
  resolveActiveConnectorConfig,
  type ResolvedConnectorConfig,
} from "@/modules/discovery/credentials";

export async function GET(request: Request) {
  const rl = checkRateLimit(`agent_discovery_jobs:${getClientIp(request)}`, 60, 60 * 1000);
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

  const { admin, agent } = auth;
  const orgId = agent.organization_id;
  const nowIso = new Date().toISOString();

  await admin
    .from("endpoint_agents")
    .update({ last_seen_at: nowIso, status: "connected" })
    .eq("id", agent.id);

  const { data: pendingJobs, error } = await admin
    .from("discovery_jobs")
    .select("id, job_code, title, method, connector_type, credential_id, scope_summary, configuration_id")
    .eq("organization_id", orgId)
    .eq("status", "pending")
    .eq("execution_mode", "endpoint_agent")
    .order("created_at", { ascending: true })
    .limit(5);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const claimedJobs: Array<{
    id: string;
    job_code: string;
    title: string;
    method: string;
    connector_type: string;
    scope_summary: string | null;
    scope_targets: string[];
    environment: string;
    connector_config: ResolvedConnectorConfig | null;
  }> = [];

  for (const job of pendingJobs ?? []) {
    const { data: claimed } = await admin
      .from("discovery_jobs")
      .update({
        status: "running",
        started_at: nowIso,
      })
      .eq("id", job.id)
      .eq("organization_id", orgId)
      .eq("status", "pending")
      .select("id, job_code, title, method, connector_type, credential_id, scope_summary, configuration_id")
      .maybeSingle();

    if (!claimed) continue;

    let scopeTargets: string[] = [];
    let environment = "production";
    let configCredentialId: string | null = claimed.credential_id ?? null;

    if (claimed.configuration_id) {
      const { data: cfg } = await admin
        .from("discovery_configurations")
        .select("scope_targets, environment, credential_id")
        .eq("id", claimed.configuration_id)
        .eq("organization_id", orgId)
        .maybeSingle();
      if (cfg) {
        scopeTargets = Array.isArray(cfg.scope_targets) ? cfg.scope_targets : [];
        environment = cfg.environment || "production";
        if (!configCredentialId && cfg.credential_id) {
          configCredentialId = cfg.credential_id;
        }
      }
    }

    if (scopeTargets.length === 0 && claimed.scope_summary) {
      scopeTargets = claimed.scope_summary
        .split(/[\n,;]+/)
        .map((s: string) => s.trim())
        .filter(Boolean);
    }

    const connectorConfig = await resolveActiveConnectorConfig(
      admin,
      orgId,
      claimed.connector_type,
      configCredentialId
    );

    claimedJobs.push({
      id: claimed.id,
      job_code: claimed.job_code,
      title: claimed.title,
      method: claimed.method,
      connector_type: claimed.connector_type,
      scope_summary: claimed.scope_summary,
      scope_targets: scopeTargets,
      environment,
      connector_config: connectorConfig,
    });
  }

  return NextResponse.json({
    ok: true,
    agent_id: agent.id,
    jobs: claimedJobs,
  });
}
