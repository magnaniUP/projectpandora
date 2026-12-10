import { NextResponse } from "next/server";
import { authenticateAgentRequest } from "@/lib/agents/auth";
import { checkRateLimit, getClientIp } from "@/lib/agents/rate-limit";
import type { CiEnvironment, Json } from "@/types/database";

interface SoftwareItemInput {
  name: string;
  version: string | null;
  publisher: string | null;
  architecture: string | null;
  install_source: string | null;
}

const VALID_ENVS = new Set<CiEnvironment>([
  "production",
  "staging",
  "development",
  "test",
  "other",
]);

function asString(val: unknown, maxLen = 255): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLen) : null;
}

function asRecord(val: unknown): Record<string, unknown> {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    return val as Record<string, unknown>;
  }
  return {};
}

function parseSoftwareList(val: unknown): SoftwareItemInput[] {
  if (!Array.isArray(val)) return [];
  const items: SoftwareItemInput[] = [];
  for (const entry of val.slice(0, 2000)) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const obj = entry as Record<string, unknown>;
    const name = asString(obj.name, 255);
    if (!name) continue;
    items.push({
      name,
      version: asString(obj.version, 120),
      publisher: asString(obj.publisher, 255),
      architecture: asString(obj.architecture, 64),
      install_source: asString(obj.install_source, 120),
    });
  }
  return items;
}

export async function POST(request: Request) {
  const rl = checkRateLimit(`inventory:${getClientIp(request)}`, 60, 60 * 1000);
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

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON inválido." }, { status: 400 });
  }

  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return NextResponse.json({ error: "Payload JSON inválido." }, { status: 400 });
  }

  const body = rawBody as Record<string, unknown>;
  const hostname = asString(body.hostname, 255);
  if (!hostname) {
    return NextResponse.json({ error: "Hostname obrigatório no inventário." }, { status: 400 });
  }

  const envRaw = asString(body.environment, 32) as CiEnvironment | null;
  const environment: CiEnvironment =
    envRaw && VALID_ENVS.has(envRaw) ? envRaw : "production";

  const { admin, agent } = auth;
  const orgId = agent.organization_id;
  const nowIso = new Date().toISOString();
  const collectedAt = asString(body.collected_at, 64) || nowIso;
  const idempotencyKey = asString(body.idempotency_key, 128);
  const agentVersion = asString(body.agent_version, 64);
  const fqdn = asString(body.fqdn, 255);
  const deviceType = asString(body.device_type, 64) ?? "workstation";
  const manufacturer = asString(body.manufacturer, 160);
  const model = asString(body.model, 160);
  const serialNumber = asString(body.serial_number, 160);
  const hardwareUuid = asString(body.hardware_uuid, 160);
  const ipAddress = asString(body.ip_address, 120);
  const macAddress = asString(body.mac_address, 120);
  const osData = asRecord(body.os);
  const hardwareData = asRecord(body.hardware);
  const networkData = asRecord(body.network);
  const softwareList = parseSoftwareList(body.software);

  const deviceIdentifier =
    asString(body.device_identifier, 160) || hardwareUuid || agent.agent_identifier;

  if (idempotencyKey) {
    const { data: existingResult } = await admin
      .from("discovery_results")
      .select("id, job_id, match_status, matched_ci_id, matched_asset_id")
      .eq("organization_id", orgId)
      .contains("raw_payload", {
        agent_identifier: agent.agent_identifier,
        idempotency_key: idempotencyKey,
      })
      .limit(1)
      .maybeSingle();

    if (existingResult) {
      const { data: existingJob } = await admin
        .from("discovery_jobs")
        .select("job_code")
        .eq("id", existingResult.job_id)
        .maybeSingle();

      await admin
        .from("endpoint_agents")
        .update({ last_seen_at: nowIso, status: "connected" })
        .eq("id", agent.id);

      return NextResponse.json({
        ok: true,
        deduplicated: true,
        job_code: existingJob?.job_code ?? "DEDUP",
        result_id: existingResult.id,
        match_status: existingResult.match_status,
        matched_ci_id: existingResult.matched_ci_id,
        matched_asset_id: existingResult.matched_asset_id,
        policy: {
          collection_interval_minutes: agent.collection_interval_minutes,
          collect_hardware: agent.collect_hardware,
          collect_network: agent.collect_network,
          collect_software: agent.collect_software,
        },
      });
    }
  }

  const jobCode = `AGT-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 5)
    .toUpperCase()}`;

  const { data: job, error: jobErr } = await admin
    .from("discovery_jobs")
    .insert({
      organization_id: orgId,
      job_code: jobCode,
      title: `Inventário Endpoint: ${hostname}`,
      method: "endpoint_agent",
      connector_type: "agent",
      scope_summary: `Agente ${agent.agent_identifier} (${hostname})`,
      status: "running",
      execution_mode: "endpoint_agent",
      started_at: nowIso,
      total_found: 1,
    })
    .select("id")
    .single();

  if (jobErr || !job) {
    return NextResponse.json(
      { error: jobErr?.message ?? "Falha ao registrar job de discovery." },
      { status: 500 }
    );
  }

  try {
    // 1. Reconciliação com CMDB (configuration_items)
    const { data: cis } = await admin
      .from("configuration_items")
      .select("id, name, serial_number, external_id, specifications")
      .eq("organization_id", orgId);

    const ciList = cis ?? [];
    const matchedCi =
      (agent.matched_ci_id
        ? ciList.find((c) => c.id === agent.matched_ci_id)
        : undefined) ??
      ciList.find(
        (c) =>
          (c.external_id && c.external_id === deviceIdentifier) ||
          (serialNumber &&
            c.serial_number &&
            c.serial_number.toLowerCase() === serialNumber.toLowerCase()) ||
          c.name.toLowerCase() === hostname.toLowerCase()
      );

    // 2. Reconciliação com ITAM (assets)
    const { data: assets } = await admin
      .from("assets")
      .select("id, ci_id, serial_number, external_id")
      .eq("organization_id", orgId);

    const assetList = assets ?? [];
    const matchedAsset =
      (agent.matched_asset_id
        ? assetList.find((a) => a.id === agent.matched_asset_id)
        : undefined) ??
      assetList.find(
        (a) =>
          (matchedCi && a.ci_id === matchedCi.id) ||
          (serialNumber &&
            a.serial_number &&
            a.serial_number.toLowerCase() === serialNumber.toLowerCase()) ||
          (a.external_id && a.external_id === deviceIdentifier)
      );

    const matchedCiId = matchedCi?.id ?? null;
    const matchedAssetId = matchedAsset?.id ?? null;
    const matchStatus = matchedCiId ? "matched_ci" : "new_device";

    // 3. Registrar resultado em discovery_results
    const { data: resultRow, error: resErr } = await admin
      .from("discovery_results")
      .insert({
        organization_id: orgId,
        job_id: job.id,
        hostname,
        ip_address: ipAddress,
        mac_address: macAddress,
        fqdn,
        manufacturer,
        model,
        serial_number: serialNumber,
        device_identifier: deviceIdentifier,
        device_type: deviceType,
        environment,
        source_reliability: "verified_runtime",
        os_data: osData as Json,
        hardware_data: hardwareData as Json,
        infrastructure_data: networkData as Json,
        software_data: softwareList as unknown as Json,
        raw_payload: {
          agent_identifier: agent.agent_identifier,
          agent_version: agentVersion,
          collected_at: collectedAt,
          idempotency_key: idempotencyKey,
        },
        match_status: matchStatus,
        matched_ci_id: matchedCiId,
        matched_asset_id: matchedAssetId,
        approval_status: matchedCiId ? "auto_updated" : "pending",
        collected_at: collectedAt,
      })
      .select("id")
      .single();

    if (resErr || !resultRow) {
      throw new Error(resErr?.message ?? "Falha ao gravar discovery_results.");
    }

    // 4. Atualizar CI existente ou registrar achado de novo dispositivo
    if (matchedCi) {
      const prevSpecs =
        matchedCi.specifications &&
        typeof matchedCi.specifications === "object" &&
        !Array.isArray(matchedCi.specifications)
          ? (matchedCi.specifications as Record<string, unknown>)
          : {};

      const prevOsVersion = asString(
        (prevSpecs.os as Record<string, unknown> | undefined)?.version
      );
      const nextOsVersion = asString(osData.version);

      if (prevOsVersion && nextOsVersion && prevOsVersion !== nextOsVersion) {
        await admin.from("discovery_findings").insert({
          organization_id: orgId,
          job_id: job.id,
          result_id: resultRow.id,
          finding_type: "ci_updated",
          severity: "info",
          title: `SO alterado em ${hostname}`,
          description: `Versão anterior "${prevOsVersion}" -> nova "${nextOsVersion}" (via Endpoint Agent).`,
          related_ci_id: matchedCi.id,
          related_asset_id: matchedAssetId,
          status: "open",
        });
      }

      const nextSpecs: Record<string, unknown> = {
        ...prevSpecs,
        os: osData,
        hardware: hardwareData,
        network: networkData,
        agent_identifier: agent.agent_identifier,
        agent_last_collection_at: collectedAt,
      };

      await admin
        .from("configuration_items")
        .update({
          specifications: nextSpecs as Json,
          external_id: matchedCi.external_id ?? deviceIdentifier,
          serial_number: matchedCi.serial_number ?? serialNumber,
        })
        .eq("id", matchedCi.id)
        .eq("organization_id", orgId);
    } else {
      await admin.from("discovery_findings").insert({
        organization_id: orgId,
        job_id: job.id,
        result_id: resultRow.id,
        finding_type: "new_ci_candidate",
        severity: "info",
        title: `Novo endpoint descoberto: ${hostname}`,
        description: `Agente ${agent.agent_identifier} reportou ${hostname} (${asString(osData.name) ?? "SO desconhecido"}). Aguardando revisão/promoção na CMDB.`,
        related_asset_id: matchedAssetId,
        status: "open",
      });
    }

    // 5. Reconciliação SAM quando CI está vinculado e há software coletado
    if (matchedCiId && softwareList.length > 0) {
      const [{ data: existingInstalls }, { data: samProducts }] = await Promise.all([
        admin
          .from("software_installations")
          .select("id, product_id, installed_version, software_products(commercial_name)")
          .eq("organization_id", orgId)
          .eq("ci_id", matchedCiId)
          .eq("status", "active"),
        admin
          .from("software_products")
          .select("id, commercial_name, product_name")
          .eq("organization_id", orgId),
      ]);

      const installs = existingInstalls ?? [];
      const products = samProducts ?? [];
      let samFindingsCount = 0;

      for (const sw of softwareList) {
        const swLower = sw.name.toLowerCase();
        const existing = installs.find((inst) => {
          const prod = Array.isArray(inst.software_products)
            ? inst.software_products[0]
            : inst.software_products;
          return prod?.commercial_name?.toLowerCase() === swLower;
        });

        if (existing) {
          if (sw.version && existing.installed_version !== sw.version) {
            await admin
              .from("software_installations")
              .update({
                installed_version: sw.version,
                source: "imported",
                notes: `Versão atualizada via Endpoint Agent (${jobCode})`,
              })
              .eq("id", existing.id)
              .eq("organization_id", orgId);

            if (samFindingsCount < 25) {
              samFindingsCount++;
              await admin.from("discovery_findings").insert({
                organization_id: orgId,
                job_id: job.id,
                result_id: resultRow.id,
                finding_type: "sam_version_changed",
                severity: "info",
                title: `SAM: Versão alterada em ${sw.name}`,
                description: `Em ${hostname}: "${existing.installed_version ?? "—"}" -> "${sw.version}".`,
                related_ci_id: matchedCiId,
                status: "open",
              });
            }
          }
        } else {
          const matchedProduct = products.find(
            (p) =>
              p.commercial_name.toLowerCase() === swLower ||
              p.product_name.toLowerCase() === swLower
          );
          if (matchedProduct) {
            await admin.from("software_installations").insert({
              organization_id: orgId,
              product_id: matchedProduct.id,
              ci_id: matchedCiId,
              installed_version: sw.version,
              environment,
              source: "imported",
              status: "active",
              notes: `Detectado via Endpoint Agent (${jobCode})`,
            });

            if (samFindingsCount < 25) {
              samFindingsCount++;
              await admin.from("discovery_findings").insert({
                organization_id: orgId,
                job_id: job.id,
                result_id: resultRow.id,
                finding_type: "sam_software_detected",
                severity: "info",
                title: `SAM: Software vinculado em ${hostname}: ${sw.name}`,
                description: `Versão ${sw.version ?? "não informada"} registrada em software_installations.`,
                related_ci_id: matchedCiId,
                status: "open",
              });
            }
          }
        }
      }
    }

    // 6. Finalizar job e atualizar status do agente
    await admin
      .from("discovery_jobs")
      .update({
        status: "completed",
        finished_at: new Date().toISOString(),
        new_count: matchedCiId ? 0 : 1,
        updated_count: matchedCiId ? 1 : 0,
      })
      .eq("id", job.id);

    const osName = asString(osData.name) ?? agent.os_name;
    const osVersion = asString(osData.version) ?? agent.os_version;
    const arch = asString(osData.architecture) ?? agent.architecture;

    await admin
      .from("endpoint_agents")
      .update({
        hostname,
        os_name: osName,
        os_version: osVersion,
        architecture: arch,
        agent_version: agentVersion ?? agent.agent_version,
        status: "connected",
        last_seen_at: nowIso,
        last_collection_at: collectedAt,
        last_collection_status: "success",
        last_error: null,
        matched_ci_id: matchedCiId,
        matched_asset_id: matchedAssetId,
      })
      .eq("id", agent.id);

    await admin.from("audit_logs").insert({
      organization_id: orgId,
      user_id: null,
      action: "agent.inventory_received",
      entity_type: "endpoint_agent",
      entity_id: agent.id,
      description: `Inventário recebido do agente ${agent.agent_identifier} (${hostname}) — Job ${jobCode}.`,
      metadata: {
        job_code: jobCode,
        match_status: matchStatus,
        matched_ci_id: matchedCiId,
        matched_asset_id: matchedAssetId,
        software_count: softwareList.length,
      },
    });

    return NextResponse.json({
      ok: true,
      job_code: jobCode,
      result_id: resultRow.id,
      match_status: matchStatus,
      matched_ci_id: matchedCiId,
      matched_asset_id: matchedAssetId,
      policy: {
        collection_interval_minutes: agent.collection_interval_minutes,
        collect_hardware: agent.collect_hardware,
        collect_network: agent.collect_network,
        collect_software: agent.collect_software,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro interno ao processar inventário.";

    await admin
      .from("discovery_jobs")
      .update({
        status: "failed",
        finished_at: new Date().toISOString(),
        failed_count: 1,
        error_message: message,
      })
      .eq("id", job.id);

    await admin
      .from("endpoint_agents")
      .update({
        last_seen_at: nowIso,
        last_collection_status: "failed",
        last_error: message,
      })
      .eq("id", agent.id);

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
