import fs from "node:fs";
import path from "node:path";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { EndpointAgentStatus } from "@/types/database";

export interface AgentTokenRow {
  id: string;
  tokenPrefix: string;
  label: string;
  expiresAt: string;
  maxUses: number;
  usesCount: number;
  revokedAt: string | null;
  createdAt: string;
}

export interface EndpointAgentRow {
  id: string;
  agentIdentifier: string;
  hostname: string;
  organizationName: string;
  ipAddress: string | null;
  osName: string;
  osVersion: string | null;
  architecture: string | null;
  agentVersion: string;
  status: EndpointAgentStatus;
  effectiveStatus: EndpointAgentStatus;
  activatedAt: string;
  lastSeenAt: string | null;
  lastCollectionAt: string | null;
  lastCollectionStatus: string | null;
  lastInventoryStatus: string | null;
  lastError: string | null;
  matchedCiId: string | null;
  matchedAssetId: string | null;
  collectionIntervalMinutes: number;
  collectHardware: boolean;
  collectNetwork: boolean;
  collectSoftware: boolean;
}

export interface AgentDiagnosticJobRow {
  id: string;
  jobCode: string;
  title: string;
  scopeSummary: string | null;
  status: string;
  startedAt: string | null;
  finishedAt: string | null;
  errorMessage: string | null;
  newCount: number;
  updatedCount: number;
  failedCount: number;
}

export interface AgentDiagnosticAuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  description: string;
  createdAt: string;
}

export interface AgentDistArtifact {
  id: string;
  os: string;
  format: string;
  filename: string;
  label: string;
  sizeBytes: number;
  sha256: string;
  testedInEnv: boolean;
  notes: string;
  available: boolean;
}

export interface AgentDistManifest {
  agentVersion: string;
  builtAt: string | null;
  buildHostOs: string | null;
  artifacts: AgentDistArtifact[];
}

export function getAgentDistributionManifest(): AgentDistManifest {
  const distDir = path.join(process.cwd(), "agent", "dist");
  const manifestPath = path.join(distDir, "manifest.json");

  if (!fs.existsSync(manifestPath)) {
    return {
      agentVersion: "1.0.0",
      builtAt: null,
      buildHostOs: null,
      artifacts: [],
    };
  }

  try {
    const raw = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
      agent_version?: string;
      built_at?: string;
      build_host_os?: string;
      artifacts?: Array<{
        id: string;
        os: string;
        format: string;
        filename: string;
        label: string;
        size_bytes: number;
        sha256: string;
        tested_in_env: boolean;
        notes: string;
      }>;
    };

    const artifacts: AgentDistArtifact[] = (raw.artifacts ?? []).map((item) => {
      const safeName = path.basename(item.filename);
      const filePath = path.join(distDir, safeName);
      const exists = fs.existsSync(filePath);
      return {
        id: item.id,
        os: item.os,
        format: item.format,
        filename: safeName,
        label: item.label,
        sizeBytes: exists ? fs.statSync(filePath).size : item.size_bytes,
        sha256: item.sha256,
        testedInEnv: Boolean(item.tested_in_env),
        notes: item.notes,
        available: exists,
      };
    });

    return {
      agentVersion: raw.agent_version ?? "1.0.0",
      builtAt: raw.built_at ?? null,
      buildHostOs: raw.build_host_os ?? null,
      artifacts: artifacts.filter((a) => a.available),
    };
  } catch {
    return {
      agentVersion: "1.0.0",
      builtAt: null,
      buildHostOs: null,
      artifacts: [],
    };
  }
}

export async function listEndpointAgentsData(
  organizationId: string,
  organizationName = "Organização ativa"
) {
  const supabase = await createSupabaseServerClient();

  const [
    { data: agentRows },
    { data: tokenRows },
    { data: resultRows },
    { data: jobRows },
    { data: auditRows },
  ] = await Promise.all([
    supabase
      .from("endpoint_agents")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("agent_activation_tokens")
      .select(
        "id, token_prefix, label, expires_at, max_uses, uses_count, revoked_at, created_at"
      )
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("discovery_results")
      .select("hostname, ip_address, match_status, raw_payload, collected_at")
      .eq("organization_id", organizationId)
      .order("collected_at", { ascending: false })
      .limit(100),
    supabase
      .from("discovery_jobs")
      .select(
        "id, job_code, title, scope_summary, status, started_at, finished_at, error_message, new_count, updated_count, failed_count"
      )
      .eq("organization_id", organizationId)
      .eq("method", "endpoint_agent")
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("audit_logs")
      .select("id, action, entity_type, entity_id, description, created_at")
      .eq("organization_id", organizationId)
      .in("entity_type", ["endpoint_agent", "agent_activation_token"])
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  const latestByAgent = new Map<
    string,
    { ipAddress: string | null; matchStatus: string | null }
  >();

  for (const r of resultRows ?? []) {
    const raw =
      r.raw_payload && typeof r.raw_payload === "object" && !Array.isArray(r.raw_payload)
        ? (r.raw_payload as Record<string, unknown>)
        : null;
    const agentIdFromRaw =
      raw && typeof raw.agent_identifier === "string" ? raw.agent_identifier : null;
    if (agentIdFromRaw && !latestByAgent.has(agentIdFromRaw)) {
      latestByAgent.set(agentIdFromRaw, {
        ipAddress: r.ip_address,
        matchStatus: r.match_status,
      });
    }
  }

  const now = Date.now();
  const agents: EndpointAgentRow[] = (agentRows ?? []).map((a) => {
    let effectiveStatus: EndpointAgentStatus = a.status;
    if (a.status !== "revoked" && a.status !== "disabled" && a.status !== "error") {
      if (!a.last_seen_at) {
        effectiveStatus = "active";
      } else {
        const maxGapMs = Math.max(10, a.collection_interval_minutes * 2) * 60000;
        effectiveStatus =
          now - new Date(a.last_seen_at).getTime() <= maxGapMs
            ? "connected"
            : "offline";
      }
    }

    const latest = latestByAgent.get(a.agent_identifier);

    return {
      id: a.id,
      agentIdentifier: a.agent_identifier,
      hostname: a.hostname,
      organizationName,
      ipAddress: latest?.ipAddress ?? null,
      osName: a.os_name,
      osVersion: a.os_version,
      architecture: a.architecture,
      agentVersion: a.agent_version,
      status: a.status,
      effectiveStatus,
      activatedAt: a.activated_at,
      lastSeenAt: a.last_seen_at,
      lastCollectionAt: a.last_collection_at,
      lastCollectionStatus: a.last_collection_status,
      lastInventoryStatus: latest?.matchStatus ?? null,
      lastError: a.last_error,
      matchedCiId: a.matched_ci_id,
      matchedAssetId: a.matched_asset_id,
      collectionIntervalMinutes: a.collection_interval_minutes,
      collectHardware: a.collect_hardware,
      collectNetwork: a.collect_network,
      collectSoftware: a.collect_software,
    };
  });

  const tokens: AgentTokenRow[] = (tokenRows ?? []).map((t) => ({
    id: t.id,
    tokenPrefix: t.token_prefix,
    label: t.label,
    expiresAt: t.expires_at,
    maxUses: t.max_uses,
    usesCount: t.uses_count,
    revokedAt: t.revoked_at,
    createdAt: t.created_at,
  }));

  const jobs: AgentDiagnosticJobRow[] = (jobRows ?? []).map((j) => ({
    id: j.id,
    jobCode: j.job_code,
    title: j.title,
    scopeSummary: j.scope_summary,
    status: j.status,
    startedAt: j.started_at,
    finishedAt: j.finished_at,
    errorMessage: j.error_message,
    newCount: j.new_count,
    updatedCount: j.updated_count,
    failedCount: j.failed_count,
  }));

  const audits: AgentDiagnosticAuditRow[] = (auditRows ?? []).map((au) => ({
    id: au.id,
    action: au.action,
    entityType: au.entity_type,
    entityId: au.entity_id,
    description: au.description ?? "",
    createdAt: au.created_at,
  }));

  return { agents, tokens, jobs, audits };
}
