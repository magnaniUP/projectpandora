import { NextResponse } from "next/server";
import { authenticateAgentRequest } from "@/lib/agents/auth";
import { checkRateLimit, getClientIp } from "@/lib/agents/rate-limit";
import { recordAuditLog } from "@/lib/audit";
import type { CiEnvironment, Database, Json } from "@/types/database";

function asString(val: unknown, maxLen = 255): string | null {
  if (typeof val !== "string") return null;
  const t = val.trim();
  return t.length > 0 ? t.slice(0, maxLen) : null;
}

const VALID_ENVS = new Set<CiEnvironment>([
  "production",
  "staging",
  "development",
  "test",
  "other",
]);

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(`agent_discovery_results:${getClientIp(request)}`, 60, 60 * 1000);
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

  const { id: jobId } = await context.params;
  const { admin, agent } = auth;
  const orgId = agent.organization_id;

  const { data: job } = await admin
    .from("discovery_jobs")
    .select("id, job_code, title, method, configuration_id, status, triggered_by")
    .eq("id", jobId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!job) {
    return NextResponse.json(
      { error: "Job de Discovery não encontrado para esta organização." },
      { status: 404 }
    );
  }

  if (job.status !== "running" && job.status !== "pending") {
    return NextResponse.json(
      { error: `Job já finalizado com status "${job.status}".` },
      { status: 409 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const rawDevices = Array.isArray(body.devices) ? body.devices.slice(0, 500) : [];
  const warnings = Array.isArray(body.warnings)
    ? body.warnings.filter((w): w is string => typeof w === "string").slice(0, 50)
    : [];
  const errorMessage = asString(body.error_message, 1000);

  let environment: CiEnvironment = "production";
  let requireApproval = true;
  if (job.configuration_id) {
    const { data: cfg } = await admin
      .from("discovery_configurations")
      .select("environment, require_approval_for_new_cis")
      .eq("id", job.configuration_id)
      .eq("organization_id", orgId)
      .maybeSingle();
    if (cfg) {
      if (VALID_ENVS.has(cfg.environment as CiEnvironment)) {
        environment = cfg.environment as CiEnvironment;
      }
      requireApproval = Boolean(cfg.require_approval_for_new_cis);
    }
  }

  const { data: existingCis } = await admin
    .from("configuration_items")
    .select("id, name, serial_number, specifications")
    .eq("organization_id", orgId);

  let newCount = 0;
  let matchedCount = 0;
  const resultRows: Database["public"]["Tables"]["discovery_results"]["Insert"][] = [];

  for (const item of rawDevices) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const d = item as Record<string, unknown>;
    const ipAddress = asString(d.ip_address, 64);
    const hostname = asString(d.hostname, 255) || ipAddress;
    if (!hostname) continue;

    const macAddress = asString(d.mac_address, 64);
    const serialNumber = asString(d.serial_number, 160);
    const manufacturer = asString(d.manufacturer, 160);
    const model = asString(d.model, 160);
    const deviceType = asString(d.device_type, 64) || "network_device";
    const osName = asString(d.os_name, 120);
    const osVersion = asString(d.os_version, 120);
    const fqdn = asString(d.fqdn, 255);

    const matchedCi = (existingCis ?? []).find((ci) => {
      if (serialNumber && ci.serial_number && ci.serial_number === serialNumber) return true;
      if (ci.name.toLowerCase() === hostname.toLowerCase()) return true;
      const specs = (ci.specifications ?? {}) as Record<string, unknown>;
      if (ipAddress && typeof specs.ip_addresses === "string" && specs.ip_addresses.includes(ipAddress)) {
        return true;
      }
      return false;
    });

    if (matchedCi) matchedCount += 1;
    else newCount += 1;

    resultRows.push({
      organization_id: orgId,
      job_id: job.id,
      hostname,
      fqdn,
      ip_address: ipAddress,
      mac_address: macAddress,
      serial_number: serialNumber,
      device_type: deviceType,
      manufacturer,
      model,
      environment,
      source_reliability: "verified_runtime",
      match_status: matchedCi ? "matched_ci" : "new_device",
      matched_ci_id: matchedCi?.id ?? null,
      approval_status: requireApproval ? "pending" : matchedCi ? "auto_updated" : "pending",
      hardware_data: (d.hardware_data && typeof d.hardware_data === "object"
        ? d.hardware_data
        : {}) as Json,
      os_data: (d.os_data && typeof d.os_data === "object"
        ? d.os_data
        : osName || osVersion
        ? { name: osName, version: osVersion }
        : {}) as Json,
      raw_payload: d as Json,
    });
  }

  if (resultRows.length > 0) {
    const { error: insertErr } = await admin.from("discovery_results").insert(resultRows);
    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }
  }

  const nowIso = new Date().toISOString();
  const finalStatus =
    errorMessage && resultRows.length === 0
      ? "failed"
      : warnings.length > 0
      ? "completed_with_warnings"
      : "completed";

  await admin
    .from("discovery_jobs")
    .update({
      status: finalStatus,
      finished_at: nowIso,
      total_found: resultRows.length,
      new_count: newCount,
      updated_count: matchedCount,
      failed_count: finalStatus === "failed" ? 1 : 0,
      warnings: warnings as Json,
      error_message: errorMessage,
    })
    .eq("id", job.id)
    .eq("organization_id", orgId);

  await recordAuditLog({
    organizationId: orgId,
    userId: job.triggered_by ?? agent.id,
    action: "DISCOVERY_COLLECTOR_JOB_COMPLETED",
    entityType: "discovery_job",
    entityId: job.id,
    description: `Coletor ${agent.agent_identifier} concluiu job ${job.job_code} (${resultRows.length} dispositivos).`,
    metadata: {
      agentId: agent.id,
      method: job.method,
      totalFound: resultRows.length,
      newCount,
      matchedCount,
      finalStatus,
    },
  });

  return NextResponse.json({
    ok: true,
    job_id: job.id,
    status: finalStatus,
    total_found: resultRows.length,
    new_count: newCount,
    matched_count: matchedCount,
  });
}
