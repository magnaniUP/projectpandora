"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import {
  CiEnvironment,
  Database,
  DiscoveryConnectorType,
  DiscoveryMethod,
  DiscoveryScheduleFrequency,
  Json,
} from "@/types/database";
import { DISCOVERY_METHOD_META } from "./constants";
import {
  defaultScopeFromCredential,
  encryptConnectorSecrets,
  isInfraConnectorType,
  toJsonObject,
  type InfraConnectorType,
} from "./credentials";
import {
  CollectedDevicePayload,
  collectLocalHostInventory,
  parseDiscoveryImportPayload,
} from "./collector";

function buildTechSpecs(
  existingSpecs: Record<string, unknown> | null | undefined,
  device: CollectedDevicePayload
): Record<string, Json> {
  const base: Record<string, Json> = {};
  if (existingSpecs) {
    for (const [k, v] of Object.entries(existingSpecs)) {
      if (v !== undefined) base[k] = v as Json;
    }
  }
  if (device.hostname) base.hostname = device.hostname;
  if (device.ipAddress) base.ip_addresses = device.ipAddress;
  if (device.macAddress) base.mac_address = device.macAddress;
  if (device.fqdn) base.fqdn = device.fqdn;
  if (device.osData.name) base.os_name = device.osData.name;
  if (device.osData.version) base.os_version = device.osData.version;
  if (device.osData.architecture) base.os_architecture = device.osData.architecture;
  if (device.hardwareData.cpu) base.cpu_model = device.hardwareData.cpu;
  if (device.hardwareData.cpuCores !== null && device.hardwareData.cpuCores !== undefined) {
    base.cpu_cores = device.hardwareData.cpuCores;
  }
  if (device.hardwareData.ramGb !== null && device.hardwareData.ramGb !== undefined) {
    base.ram_installed = `${device.hardwareData.ramGb} GB`;
  }
  if (device.hardwareData.storageGb !== null && device.hardwareData.storageGb !== undefined) {
    base.storage_total_gb = device.hardwareData.storageGb;
  }
  base.last_discovery_at = new Date().toISOString();
  return base;
}

export async function createDiscoveryConfigAction(input: {
  name: string;
  description?: string;
  method: DiscoveryMethod;
  connectorType: DiscoveryConnectorType;
  scopeTargets: string;
  environment: CiEnvironment;
  requireApprovalForNewCis: boolean;
  autoUpdateExistingCis: boolean;
  scheduleFrequency: DiscoveryScheduleFrequency;
  scheduleCronOrInterval?: string;
  scheduleStartAt?: string;
  scheduleEnabled: boolean;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "discovery:manage")) {
    return { ok: false as const, error: "Sem permissão para gerenciar Discovery." };
  }

  const name = input.name.trim();
  if (!name) {
    return { ok: false as const, error: "Informe o nome da configuração." };
  }

  const scopeTargets = input.scopeTargets
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("discovery_configurations")
    .insert({
      organization_id: ctx.activeOrganization.id,
      name,
      description: input.description?.trim() || null,
      method: input.method,
      connector_type: input.connectorType,
      scope_targets: scopeTargets,
      environment: input.environment,
      require_approval_for_new_cis: input.requireApprovalForNewCis,
      auto_update_existing_cis: input.autoUpdateExistingCis,
      schedule_frequency: input.scheduleFrequency,
      schedule_cron_or_interval: input.scheduleCronOrInterval?.trim() || null,
      schedule_start_at: input.scheduleStartAt?.trim() || null,
      schedule_enabled: input.scheduleEnabled,
      is_active: true,
      created_by: ctx.user.id,
      updated_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    return {
      ok: false as const,
      error: error?.message ?? "Erro ao criar configuração de Discovery.",
    };
  }

  await recordAuditLog({
    organizationId: ctx.activeOrganization.id,
    userId: ctx.user.id,
    action: "DISCOVERY_CONFIG_CREATED",
    entityType: "discovery_configuration",
    entityId: created.id,
    description: `Configuração de Discovery "${name}" (${input.method}) criada.`,
    metadata: { method: input.method, connectorType: input.connectorType },
  });

  revalidatePath("/discovery");
  return { ok: true as const, id: created.id };
}

export async function toggleDiscoveryConfigAction(configId: string, isActive: boolean) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "discovery:manage")) {
    return { ok: false as const, error: "Sem permissão para alterar configurações." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("discovery_configurations")
    .update({ is_active: isActive, updated_by: ctx.user.id })
    .eq("id", configId)
    .eq("organization_id", ctx.activeOrganization.id);

  if (error) {
    return { ok: false as const, error: error.message };
  }

  await recordAuditLog({
    organizationId: ctx.activeOrganization.id,
    userId: ctx.user.id,
    action: "DISCOVERY_CONFIG_UPDATED",
    entityType: "discovery_configuration",
    entityId: configId,
    description: `Configuração de Discovery ${isActive ? "ativada" : "desativada"}.`,
  });

  revalidatePath("/discovery");
  return { ok: true as const };
}

export async function runDiscoveryJobAction(input: {
  configurationId?: string | null;
  title: string;
  method: DiscoveryMethod;
  connectorType?: DiscoveryConnectorType;
  credentialId?: string | null;
  environment?: CiEnvironment;
  scopeSummary?: string;
  importText?: string;
  requireApproval?: boolean;
  autoUpdateExisting?: boolean;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "discovery:manage")) {
    return { ok: false as const, error: "Sem permissão para executar Discovery." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  let method = input.method;
  let connectorType: DiscoveryConnectorType | undefined = input.connectorType;
  let credentialId: string | null = input.credentialId ?? null;
  let environment: CiEnvironment = input.environment ?? "production";
  let requireApproval = input.requireApproval ?? true;
  let autoUpdateExisting = input.autoUpdateExisting ?? false;
  let scopeSummary = input.scopeSummary?.trim() || null;

  if (input.configurationId) {
    const { data: cfg } = await supabase
      .from("discovery_configurations")
      .select("*")
      .eq("id", input.configurationId)
      .eq("organization_id", orgId)
      .maybeSingle();

    if (!cfg) {
      return { ok: false as const, error: "Configuração não encontrada nesta organização." };
    }
    method = cfg.method;
    connectorType = connectorType ?? cfg.connector_type;
    credentialId = credentialId ?? cfg.credential_id ?? null;
    environment = cfg.environment;
    requireApproval = cfg.require_approval_for_new_cis;
    autoUpdateExisting = cfg.auto_update_existing_cis;
    scopeSummary = scopeSummary ?? (cfg.scope_targets?.join(", ") || null);
  }

  const methodMeta = DISCOVERY_METHOD_META[method];
  const effectiveConnector = connectorType ?? methodMeta.defaultConnector;
  const jobCode = `DSC-${Date.now().toString(36).toUpperCase()}`;
  const title = input.title.trim() || `${methodMeta.label} (${jobCode})`;
  const startedAt = new Date().toISOString();

  // Métodos de rede/infraestrutura/conectores são despachados para um Endpoint Agent (Coletor) ativo da organização
  if (!methodMeta.supportedInCurrentEnv) {
    if (!scopeSummary && isInfraConnectorType(effectiveConnector)) {
      let credQuery = supabase
        .from("discovery_credentials")
        .select("id, config_public")
        .eq("organization_id", orgId)
        .eq("is_active", true);
      if (credentialId) {
        credQuery = credQuery.eq("id", credentialId);
      } else {
        credQuery = credQuery.eq("connector_type", effectiveConnector).limit(1);
      }
      const { data: credRow } = await credQuery.maybeSingle();
      if (credRow?.config_public && typeof credRow.config_public === "object" && !Array.isArray(credRow.config_public)) {
        scopeSummary = defaultScopeFromCredential(
          effectiveConnector,
          credRow.config_public as Record<string, unknown>
        );
      }
    }

    const { data: activeCollectors } = await supabase
      .from("endpoint_agents")
      .select("id, agent_identifier, hostname")
      .eq("organization_id", orgId)
      .in("status", ["active", "connected"])
      .limit(1);

    if (activeCollectors && activeCollectors.length > 0) {
      if (!scopeSummary) {
        return {
          ok: false as const,
          error:
            "Informe o escopo (IP, intervalo, sub-rede CIDR ou URL) para enfileirar a varredura ao Agente Coletor.",
        };
      }

      const { data: queuedJob, error: queueErr } = await supabase
        .from("discovery_jobs")
        .insert({
          organization_id: orgId,
          configuration_id: input.configurationId ?? null,
          job_code: jobCode,
          title,
          method,
          connector_type: effectiveConnector,
          credential_id: credentialId,
          scope_summary: scopeSummary,
          status: "pending",
          execution_mode: "endpoint_agent",
          triggered_by: ctx.user.id,
        })
        .select("id")
        .single();

      if (queueErr || !queuedJob) {
        return {
          ok: false as const,
          error: queueErr?.message ?? "Erro ao enfileirar job para o Agente Coletor.",
        };
      }

      await recordAuditLog({
        organizationId: orgId,
        userId: ctx.user.id,
        action: "DISCOVERY_JOB_QUEUED_FOR_COLLECTOR",
        entityType: "discovery_job",
        entityId: queuedJob.id,
        description: `Execução "${title}" (${jobCode}) enfileirada para coleta pelo Agente local.`,
        metadata: {
          method,
          jobCode,
          scopeSummary,
          collectorAgent: activeCollectors[0].agent_identifier,
        },
      });

      revalidatePath("/discovery");
      return {
        ok: true as const,
        jobId: queuedJob.id,
        jobCode,
        queuedForCollector: true,
        totalFound: 0,
        newCount: 0,
        matchedCount: 0,
      };
    }

    const reason =
      methodMeta.limitationReason ||
      "Nenhum Agente Coletor ativo nesta organização. Instale e ative um Endpoint Agent na rede interna para executar esta varredura.";

    const { data: blockedJob } = await supabase
      .from("discovery_jobs")
      .insert({
        organization_id: orgId,
        configuration_id: input.configurationId ?? null,
        job_code: jobCode,
        title,
        method,
        connector_type: methodMeta.defaultConnector,
        scope_summary: scopeSummary,
        status: "failed",
        execution_mode: "connector_blocked",
        triggered_by: ctx.user.id,
        started_at: startedAt,
        finished_at: new Date().toISOString(),
        failed_count: 1,
        error_message: reason,
      })
      .select("id")
      .single();

    if (blockedJob) {
      await supabase.from("discovery_findings").insert({
        organization_id: orgId,
        job_id: blockedJob.id,
        finding_type: "execution_error",
        severity: "critical",
        title: `Execução bloqueada: ${methodMeta.label}`,
        description: reason,
        status: "open",
      });
    }

    await recordAuditLog({
      organizationId: orgId,
      userId: ctx.user.id,
      action: "DISCOVERY_JOB_BLOCKED",
      entityType: "discovery_job",
      entityId: blockedJob?.id ?? null,
      description: `Execução "${title}" não realizada: ${reason}`,
      metadata: { method, jobCode },
    });

    revalidatePath("/discovery");
    return { ok: false as const, error: reason };
  }

  // Coleta real conforme o método habilitado
  let devices: CollectedDevicePayload[] = [];
  const parseWarnings: string[] = [];

  if (method === "local_runtime_inspection") {
    devices = [collectLocalHostInventory(environment)];
  } else if (method === "external_import") {
    const parsed = parseDiscoveryImportPayload(input.importText ?? "");
    devices = parsed.devices;
    parseWarnings.push(...parsed.errors);
  }

  if (devices.length === 0) {
    const msg =
      parseWarnings[0] ?? "Nenhum dispositivo válido encontrado para processar.";
    const { data: failedJob } = await supabase
      .from("discovery_jobs")
      .insert({
        organization_id: orgId,
        configuration_id: input.configurationId ?? null,
        job_code: jobCode,
        title,
        method,
        connector_type: methodMeta.defaultConnector,
        scope_summary: scopeSummary,
        status: "failed",
        execution_mode: method === "local_runtime_inspection" ? "local_runtime" : "import",
        triggered_by: ctx.user.id,
        started_at: startedAt,
        finished_at: new Date().toISOString(),
        failed_count: 1,
        error_message: msg,
        warnings: parseWarnings,
      })
      .select("id")
      .single();

    if (failedJob) {
      await supabase.from("discovery_findings").insert({
        organization_id: orgId,
        job_id: failedJob.id,
        finding_type: "execution_error",
        severity: "warning",
        title: `Falha na importação/coleta (${jobCode})`,
        description: msg,
        status: "open",
      });
    }

    revalidatePath("/discovery");
    return { ok: false as const, error: msg };
  }

  const { data: job, error: jobErr } = await supabase
    .from("discovery_jobs")
    .insert({
      organization_id: orgId,
      configuration_id: input.configurationId ?? null,
      job_code: jobCode,
      title,
      method,
      connector_type: methodMeta.defaultConnector,
      scope_summary: scopeSummary,
      status: "running",
      execution_mode: method === "local_runtime_inspection" ? "local_runtime" : "import",
      triggered_by: ctx.user.id,
      started_at: startedAt,
    })
    .select("id")
    .single();

  if (jobErr || !job) {
    return {
      ok: false as const,
      error: jobErr?.message ?? "Erro ao registrar tarefa de Discovery.",
    };
  }

  // Carregar CIs, Ativos ITAM e Produtos/Instalações SAM da organização
  const [{ data: existingCis }, { data: existingAssets }, { data: samProducts }] =
    await Promise.all([
      supabase
        .from("configuration_items")
        .select(
          "id, code, name, serial_number, external_id, manufacturer, model, specifications, lifecycle_status"
        )
        .eq("organization_id", orgId)
        .neq("lifecycle_status", "archived"),
      supabase
        .from("assets")
        .select("id, ci_id, asset_tag, manufacturer, model, serial_number")
        .eq("organization_id", orgId)
        .neq("patrimonial_status", "disposed"),
      supabase
        .from("software_products")
        .select("id, commercial_name, product_name")
        .eq("organization_id", orgId)
        .eq("status", "active"),
    ]);

  let newCount = 0;
  let updatedCount = 0;
  let duplicateCount = 0;
  let conflictCount = 0;

  for (const dev of devices) {
    const devSerial = dev.serialNumber?.toLowerCase() ?? null;
    const devHost = dev.hostname?.toLowerCase() ?? null;
    const devMac = dev.macAddress?.toLowerCase() ?? null;
    const devId = dev.deviceIdentifier?.toLowerCase() ?? null;

    const matchedCis = (existingCis ?? []).filter((ci) => {
      const specs = (ci.specifications as Record<string, unknown>) ?? {};
      const ciSerial = ci.serial_number?.toLowerCase() ?? null;
      const ciExt = ci.external_id?.toLowerCase() ?? null;
      const ciHost =
        typeof specs.hostname === "string" ? specs.hostname.toLowerCase() : null;
      const ciMac =
        typeof specs.mac_address === "string"
          ? specs.mac_address.toLowerCase()
          : null;
      const ciName = ci.name.toLowerCase();

      if (devSerial && ciSerial && devSerial === ciSerial) return true;
      if (devId && ciExt && devId === ciExt) return true;
      if (devMac && ciMac && devMac === ciMac) return true;
      if (devHost && (ciHost === devHost || ciName === devHost)) return true;
      return false;
    });

    let matchStatus: "new_device" | "matched_ci" | "possible_duplicate" | "conflict" =
      "new_device";
    let matchedCiId: string | null = null;
    let matchedAssetId: string | null = null;
    let duplicateIds: string[] = [];
    const conflicts: Array<{ field: string; current: string | null; discovered: string | null }> = [];
    let approvalStatus:
      | "pending"
      | "auto_updated"
      | "not_required" = requireApproval ? "pending" : "not_required";

    if (matchedCis.length > 1) {
      matchStatus = "possible_duplicate";
      duplicateIds = matchedCis.map((c) => c.id);
      duplicateCount++;
      approvalStatus = "pending";
    } else if (matchedCis.length === 1) {
      const ci = matchedCis[0];
      matchedCiId = ci.id;
      matchStatus = "matched_ci";

      // Proteger campos manuais importantes (manufacturer, model, serial_number)
      if (
        dev.manufacturer &&
        ci.manufacturer &&
        dev.manufacturer.toLowerCase() !== ci.manufacturer.toLowerCase()
      ) {
        conflicts.push({
          field: "manufacturer",
          current: ci.manufacturer,
          discovered: dev.manufacturer,
        });
      }
      if (
        dev.model &&
        ci.model &&
        dev.model.toLowerCase() !== ci.model.toLowerCase()
      ) {
        conflicts.push({
          field: "model",
          current: ci.model,
          discovered: dev.model,
        });
      }
      if (
        dev.serialNumber &&
        ci.serial_number &&
        dev.serialNumber.toLowerCase() !== ci.serial_number.toLowerCase()
      ) {
        conflicts.push({
          field: "serial_number",
          current: ci.serial_number,
          discovered: dev.serialNumber,
        });
      }

      if (conflicts.length > 0) {
        matchStatus = "conflict";
        conflictCount++;
        approvalStatus = "pending";
      } else if (autoUpdateExisting) {
        const mergedSpecs = buildTechSpecs(
          ci.specifications as Record<string, unknown>,
          dev
        );
        await supabase
          .from("configuration_items")
          .update({
            specifications: mergedSpecs,
            registration_source: "discovery",
            updated_by: ctx.user.id,
          })
          .eq("id", ci.id)
          .eq("organization_id", orgId);

        approvalStatus = "auto_updated";
        updatedCount++;
      } else {
        approvalStatus = "pending";
      }

      // Cruzamento ITAM
      const linkedAsset = (existingAssets ?? []).find(
        (a) =>
          a.ci_id === ci.id ||
          (devSerial && a.serial_number?.toLowerCase() === devSerial)
      );
      if (linkedAsset) {
        matchedAssetId = linkedAsset.id;
      }
    } else {
      newCount++;
      // Mesmo sendo novo CI, verificar se existe ativo ITAM pelo serial
      const assetBySerial = devSerial
        ? (existingAssets ?? []).find(
            (a) => a.serial_number?.toLowerCase() === devSerial
          )
        : undefined;
      if (assetBySerial) {
        matchedAssetId = assetBySerial.id;
      }
    }

    const { data: resultRow } = await supabase
      .from("discovery_results")
      .insert({
        organization_id: orgId,
        job_id: job.id,
        hostname: dev.hostname,
        ip_address: dev.ipAddress,
        mac_address: dev.macAddress,
        fqdn: dev.fqdn,
        manufacturer: dev.manufacturer,
        model: dev.model,
        serial_number: dev.serialNumber,
        device_identifier: dev.deviceIdentifier,
        device_type: dev.deviceType,
        environment: dev.environment,
        source_reliability: dev.sourceReliability,
        os_data: dev.osData as unknown as Json,
        hardware_data: dev.hardwareData as unknown as Json,
        infrastructure_data: dev.infrastructureData as unknown as Json,
        software_data: dev.softwareData as unknown as Json,
        raw_payload: dev.rawPayload as unknown as Json,
        match_status: matchStatus,
        matched_ci_id: matchedCiId,
        matched_asset_id: matchedAssetId,
        duplicate_candidate_ci_ids: duplicateIds,
        conflict_details: conflicts as unknown as Json,
        approval_status: approvalStatus,
      })
      .select("id")
      .single();

    const resultId = resultRow?.id ?? null;

    // Registrar achados (CMDB, ITAM, SAM)
    if (matchStatus === "new_device") {
      await supabase.from("discovery_findings").insert({
        organization_id: orgId,
        job_id: job.id,
        result_id: resultId,
        finding_type: "new_ci_candidate",
        severity: "info",
        title: `Novo dispositivo identificado: ${dev.hostname || dev.ipAddress || dev.serialNumber || "Sem nome"}`,
        description: requireApproval
          ? "Aguardando aprovação para criação de Configuration Item na CMDB."
          : "Novo dispositivo registrado.",
        related_asset_id: matchedAssetId,
        status: "open",
      });
    } else if (matchStatus === "possible_duplicate") {
      await supabase.from("discovery_findings").insert({
        organization_id: orgId,
        job_id: job.id,
        result_id: resultId,
        finding_type: "possible_duplicate",
        severity: "warning",
        title: `Possível duplicidade detectada para ${dev.hostname || dev.serialNumber}`,
        description: `${duplicateIds.length} CIs correspondentes encontrados. Revisão manual obrigatória.`,
        status: "open",
      });
    } else if (matchStatus === "conflict") {
      await supabase.from("discovery_findings").insert({
        organization_id: orgId,
        job_id: job.id,
        result_id: resultId,
        finding_type: "ci_field_conflict",
        severity: "warning",
        title: `Conflito de campos protegidos em ${dev.hostname || matchedCis[0]?.code}`,
        description: conflicts
          .map((c) => `${c.field}: atual="${c.current}" vs coletado="${c.discovered}"`)
          .join("; "),
        related_ci_id: matchedCiId,
        status: "open",
      });
    } else if (approvalStatus === "auto_updated") {
      await supabase.from("discovery_findings").insert({
        organization_id: orgId,
        job_id: job.id,
        result_id: resultId,
        finding_type: "ci_updated",
        severity: "info",
        title: `CI atualizado automaticamente via Discovery`,
        description: `Especificações técnicas atualizadas para ${matchedCis[0]?.code}.`,
        related_ci_id: matchedCiId,
        status: "resolved",
      });
    }

    // Divergências ITAM
    if (matchedAssetId) {
      const asset = (existingAssets ?? []).find((a) => a.id === matchedAssetId);
      if (
        asset &&
        dev.manufacturer &&
        asset.manufacturer &&
        dev.manufacturer.toLowerCase() !== asset.manufacturer.toLowerCase()
      ) {
        await supabase.from("discovery_findings").insert({
          organization_id: orgId,
          job_id: job.id,
          result_id: resultId,
          finding_type: "itam_divergence",
          severity: "warning",
          title: `Divergência ITAM no ativo ${asset.asset_tag}`,
          description: `Fabricante patrimonial="${asset.manufacturer}" vs descoberto="${dev.manufacturer}". Dados financeiros preservados.`,
          related_ci_id: matchedCiId,
          related_asset_id: matchedAssetId,
          status: "open",
        });
      }
    }

    // Integração SAM quando há software coletado e CI vinculado
    if (matchedCiId && dev.softwareData.length > 0) {
      const { data: existingInstalls } = await supabase
        .from("software_installations")
        .select("id, product_id, installed_version, status, software_products(commercial_name)")
        .eq("organization_id", orgId)
        .eq("ci_id", matchedCiId)
        .eq("status", "active");

      const seenInstallIds = new Set<string>();

      for (const sw of dev.softwareData) {
        const swLower = sw.name.toLowerCase();
        const existing = (existingInstalls ?? []).find((inst) => {
          const prod = Array.isArray(inst.software_products)
            ? inst.software_products[0]
            : inst.software_products;
          return prod?.commercial_name?.toLowerCase() === swLower;
        });

        if (existing) {
          seenInstallIds.add(existing.id);
          if (sw.version && existing.installed_version !== sw.version) {
            await supabase
              .from("software_installations")
              .update({
                installed_version: sw.version,
                source: "imported",
                notes: `Versão atualizada via Discovery (${jobCode})`,
              })
              .eq("id", existing.id)
              .eq("organization_id", orgId);

            await supabase.from("discovery_findings").insert({
              organization_id: orgId,
              job_id: job.id,
              result_id: resultId,
              finding_type: "sam_version_changed",
              severity: "info",
              title: `SAM: Alteração de versão em ${sw.name}`,
              description: `Versão anterior="${existing.installed_version ?? "—"}" -> nova="${sw.version}".`,
              related_ci_id: matchedCiId,
              status: "open",
            });
          }
        } else {
          const matchedProduct = (samProducts ?? []).find(
            (p) =>
              p.commercial_name.toLowerCase() === swLower ||
              p.product_name.toLowerCase() === swLower
          );
          if (matchedProduct) {
            await supabase.from("software_installations").insert({
              organization_id: orgId,
              product_id: matchedProduct.id,
              ci_id: matchedCiId,
              installed_version: sw.version ?? null,
              environment: dev.environment,
              installed_at: sw.installedAt ?? null,
              source: "imported",
              status: "active",
              notes: `Detectado via Discovery (${jobCode})`,
              created_by: ctx.user.id,
            });
          }
          await supabase.from("discovery_findings").insert({
            organization_id: orgId,
            job_id: job.id,
            result_id: resultId,
            finding_type: "sam_software_detected",
            severity: "info",
            title: `SAM: Software detectado (${sw.name} ${sw.version ?? ""})`,
            description: matchedProduct
              ? "Instalação registrada no inventário SAM (licenciamento preservado para reconciliação)."
              : "Software ainda não cadastrado no catálogo SAM.",
            related_ci_id: matchedCiId,
            status: "open",
          });
        }
      }

      // Evidência de software removido quando houve coleta de software no host
      for (const inst of existingInstalls ?? []) {
        if (!seenInstallIds.has(inst.id)) {
          const prod = Array.isArray(inst.software_products)
            ? inst.software_products[0]
            : inst.software_products;
          await supabase.from("discovery_findings").insert({
            organization_id: orgId,
            job_id: job.id,
            result_id: resultId,
            finding_type: "sam_software_removed",
            severity: "warning",
            title: `SAM: Possível remoção de ${prod?.commercial_name ?? "software"}`,
            description: `Não listado na coleta atual (${jobCode}). Licenças e atribuições existentes foram preservadas.`,
            related_ci_id: matchedCiId,
            status: "open",
          });
        }
      }
    }
  }

  const finalStatus =
    duplicateCount > 0 || conflictCount > 0 || parseWarnings.length > 0
      ? "completed_with_warnings"
      : "completed";

  await supabase
    .from("discovery_jobs")
    .update({
      status: finalStatus,
      finished_at: new Date().toISOString(),
      total_found: devices.length,
      new_count: newCount,
      updated_count: updatedCount,
      duplicate_count: duplicateCount,
      conflict_count: conflictCount,
      failed_count: parseWarnings.length,
      warnings: parseWarnings,
    })
    .eq("id", job.id)
    .eq("organization_id", orgId);

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "DISCOVERY_JOB_EXECUTED",
    entityType: "discovery_job",
    entityId: job.id,
    description: `Tarefa "${title}" (${jobCode}) concluída: ${devices.length} encontrados, ${newCount} novos, ${updatedCount} atualizados, ${duplicateCount} duplicidades.`,
    metadata: {
      jobCode,
      method,
      totalFound: devices.length,
      newCount,
      updatedCount,
      duplicateCount,
      conflictCount,
    },
  });

  revalidatePath("/discovery");
  revalidatePath("/cmdb");
  revalidatePath("/software");
  return { ok: true as const, jobId: job.id, totalFound: devices.length };
}

export async function reviewDiscoveryResultAction(input: {
  resultId: string;
  decision: "approve_create" | "approve_update" | "reject";
  notes?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "discovery:manage")) {
    return { ok: false as const, error: "Sem permissão para aprovar/rejeitar CIs." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: resRow } = await supabase
    .from("discovery_results")
    .select("*")
    .eq("id", input.resultId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!resRow) {
    return { ok: false as const, error: "Resultado de Discovery não encontrado." };
  }

  const reviewedAt = new Date().toISOString();
  const notes = input.notes?.trim() || null;

  if (input.decision === "reject") {
    await supabase
      .from("discovery_results")
      .update({
        approval_status: "rejected",
        reviewed_by: ctx.user.id,
        reviewed_at: reviewedAt,
        review_notes: notes,
      })
      .eq("id", resRow.id)
      .eq("organization_id", orgId);

    await recordAuditLog({
      organizationId: orgId,
      userId: ctx.user.id,
      action: "DISCOVERY_RESULT_REJECTED",
      entityType: "discovery_result",
      entityId: resRow.id,
      description: `Candidato "${resRow.hostname || resRow.ip_address || resRow.id}" rejeitado.`,
    });

    revalidatePath("/discovery");
    return { ok: true as const };
  }

  const payloadProxy: CollectedDevicePayload = {
    hostname: resRow.hostname,
    ipAddress: resRow.ip_address,
    macAddress: resRow.mac_address,
    fqdn: resRow.fqdn,
    manufacturer: resRow.manufacturer,
    model: resRow.model,
    serialNumber: resRow.serial_number,
    deviceIdentifier: resRow.device_identifier,
    deviceType: resRow.device_type,
    environment: resRow.environment,
    sourceReliability: resRow.source_reliability,
    osData: (resRow.os_data as CollectedDevicePayload["osData"]) ?? {},
    hardwareData: (resRow.hardware_data as CollectedDevicePayload["hardwareData"]) ?? {},
    infrastructureData:
      (resRow.infrastructure_data as CollectedDevicePayload["infrastructureData"]) ?? {},
    softwareData: [],
    rawPayload: {},
  };

  if (input.decision === "approve_create") {
    const { data: ciTypes } = await supabase
      .from("ci_types")
      .select("id, slug");

    const typeRow =
      (ciTypes ?? []).find((t) => t.slug === resRow.device_type) ??
      (ciTypes ?? []).find((t) => t.slug === "hardware") ??
      (ciTypes ?? [])[0];

    if (!typeRow) {
      return { ok: false as const, error: "Nenhum tipo de CI cadastrado na CMDB." };
    }

    const codeBase = (resRow.hostname || "DISC")
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .toUpperCase()
      .slice(0, 12);
    const code = `CI-${codeBase}-${Date.now().toString(36).toUpperCase().slice(-4)}`;
    const name = resRow.hostname || resRow.ip_address || code;

    const { data: createdCi, error: ciErr } = await supabase
      .from("configuration_items")
      .insert({
        organization_id: orgId,
        ci_type_id: typeRow.id,
        code,
        name,
        description: "Configuration Item criado via aprovação de Discovery.",
        manufacturer: resRow.manufacturer,
        model: resRow.model,
        serial_number: resRow.serial_number,
        external_id: resRow.device_identifier,
        environment: resRow.environment,
        registration_source: "discovery",
        specifications: buildTechSpecs({}, payloadProxy),
        created_by: ctx.user.id,
        updated_by: ctx.user.id,
      })
      .select("id")
      .single();

    if (ciErr || !createdCi) {
      return { ok: false as const, error: ciErr?.message ?? "Erro ao criar CI." };
    }

    await supabase
      .from("discovery_results")
      .update({
        matched_ci_id: createdCi.id,
        approval_status: "approved_create_ci",
        reviewed_by: ctx.user.id,
        reviewed_at: reviewedAt,
        review_notes: notes,
      })
      .eq("id", resRow.id)
      .eq("organization_id", orgId);

    await recordAuditLog({
      organizationId: orgId,
      userId: ctx.user.id,
      action: "DISCOVERY_CI_APPROVED_CREATE",
      entityType: "configuration_item",
      entityId: createdCi.id,
      description: `CI "${name}" (${code}) criado a partir do Discovery.`,
    });

    revalidatePath("/discovery");
    revalidatePath("/cmdb");
    return { ok: true as const };
  }

  // approve_update
  if (!resRow.matched_ci_id) {
    return { ok: false as const, error: "Resultado não possui CI correspondente para atualizar." };
  }

  const { data: existingCi } = await supabase
    .from("configuration_items")
    .select("id, code, specifications")
    .eq("id", resRow.matched_ci_id)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!existingCi) {
    return { ok: false as const, error: "CI vinculado não encontrado." };
  }

  await supabase
    .from("configuration_items")
    .update({
      specifications: buildTechSpecs(
        existingCi.specifications as Record<string, unknown>,
        payloadProxy
      ),
      registration_source: "discovery",
      updated_by: ctx.user.id,
    })
    .eq("id", existingCi.id)
    .eq("organization_id", orgId);

  await supabase
    .from("discovery_results")
    .update({
      approval_status: "approved_update_ci",
      reviewed_by: ctx.user.id,
      reviewed_at: reviewedAt,
      review_notes: notes,
    })
    .eq("id", resRow.id)
    .eq("organization_id", orgId);

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "DISCOVERY_CI_APPROVED_UPDATE",
    entityType: "configuration_item",
    entityId: existingCi.id,
    description: `Especificações técnicas do CI ${existingCi.code} atualizadas via aprovação de Discovery.`,
  });

  revalidatePath("/discovery");
  revalidatePath("/cmdb");
  return { ok: true as const };
}

export async function cancelDiscoveryJobAction(jobId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "discovery:manage")) {
    return { ok: false as const, error: "Sem permissão para cancelar tarefas." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("discovery_jobs")
    .update({ status: "cancelled", finished_at: new Date().toISOString() })
    .eq("id", jobId)
    .eq("organization_id", ctx.activeOrganization.id)
    .in("status", ["draft", "scheduled", "pending"]);

  if (error) {
    return { ok: false as const, error: error.message };
  }

  await recordAuditLog({
    organizationId: ctx.activeOrganization.id,
    userId: ctx.user.id,
    action: "DISCOVERY_JOB_CANCELLED",
    entityType: "discovery_job",
    entityId: jobId,
    description: "Tarefa de Discovery cancelada manualmente.",
  });

  revalidatePath("/discovery");
  return { ok: true as const };
}

export async function updateDiscoveryFindingStatusAction(
  findingId: string,
  status: "acknowledged" | "resolved" | "dismissed"
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "discovery:manage")) {
    return { ok: false as const, error: "Sem permissão para atualizar achados." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("discovery_findings")
    .update({ status })
    .eq("id", findingId)
    .eq("organization_id", ctx.activeOrganization.id);

  if (error) {
    return { ok: false as const, error: error.message };
  }

  revalidatePath("/discovery");
  return { ok: true as const };
}

export async function saveDiscoveryCredentialAction(input: {
  id?: string | null;
  connectorType: InfraConnectorType;
  name: string;
  description?: string | null;
  configPublic: Record<string, unknown>;
  secrets: Record<string, unknown>;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "discovery:manage")) {
    return { ok: false as const, error: "Sem permissão para gerenciar credenciais de Discovery." };
  }
  if (!isInfraConnectorType(input.connectorType)) {
    return { ok: false as const, error: "Tipo de conector inválido para o cofre." };
  }

  const cleanName = input.name.trim();
  if (!cleanName) {
    return { ok: false as const, error: "Informe um nome identificador para a credencial." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const cleanPublic = toJsonObject(input.configPublic);

  // Filtra apenas segredos não vazios
  const cleanSecrets: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input.secrets)) {
    if (typeof v === "string" && v.trim() !== "") {
      cleanSecrets[k] = v.trim();
    } else if (typeof v === "number" || typeof v === "boolean") {
      cleanSecrets[k] = v;
    }
  }

  if (input.id) {
    const updatePayload: Database["public"]["Tables"]["discovery_credentials"]["Update"] = {
      name: cleanName,
      description: input.description?.trim() || null,
      config_public: cleanPublic,
      updated_by: ctx.user.id,
    };
    if (Object.keys(cleanSecrets).length > 0) {
      updatePayload.encrypted_secrets = encryptConnectorSecrets(cleanSecrets);
    }

    const { error } = await supabase
      .from("discovery_credentials")
      .update(updatePayload)
      .eq("id", input.id)
      .eq("organization_id", orgId);

    if (error) {
      return { ok: false as const, error: error.message };
    }

    await recordAuditLog({
      organizationId: orgId,
      userId: ctx.user.id,
      action: "DISCOVERY_CREDENTIAL_UPDATED",
      entityType: "discovery_credential",
      entityId: input.id,
      description: `Credencial "${cleanName}" (${input.connectorType}) atualizada no cofre.`,
    });

    revalidatePath("/discovery");
    return { ok: true as const, id: input.id };
  }

  const encrypted = encryptConnectorSecrets(cleanSecrets);
  const { data: created, error } = await supabase
    .from("discovery_credentials")
    .insert({
      organization_id: orgId,
      connector_type: input.connectorType,
      name: cleanName,
      description: input.description?.trim() || null,
      config_public: cleanPublic,
      encrypted_secrets: encrypted,
      is_active: true,
      created_by: ctx.user.id,
      updated_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    return { ok: false as const, error: error?.message ?? "Erro ao salvar credencial." };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "DISCOVERY_CREDENTIAL_CREATED",
    entityType: "discovery_credential",
    entityId: created.id,
    description: `Credencial "${cleanName}" (${input.connectorType}) adicionada ao cofre.`,
  });

  revalidatePath("/discovery");
  return { ok: true as const, id: created.id };
}

export async function toggleDiscoveryCredentialAction(
  credentialId: string,
  isActive: boolean
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "discovery:manage")) {
    return { ok: false as const, error: "Sem permissão para gerenciar credenciais." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("discovery_credentials")
    .update({ is_active: isActive, updated_by: ctx.user.id })
    .eq("id", credentialId)
    .eq("organization_id", ctx.activeOrganization.id);

  if (error) {
    return { ok: false as const, error: error.message };
  }

  revalidatePath("/discovery");
  return { ok: true as const };
}

export async function deleteDiscoveryCredentialAction(credentialId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "discovery:manage")) {
    return { ok: false as const, error: "Sem permissão para remover credenciais." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("discovery_credentials")
    .delete()
    .eq("id", credentialId)
    .eq("organization_id", ctx.activeOrganization.id);

  if (error) {
    return { ok: false as const, error: error.message };
  }

  await recordAuditLog({
    organizationId: ctx.activeOrganization.id,
    userId: ctx.user.id,
    action: "DISCOVERY_CREDENTIAL_DELETED",
    entityType: "discovery_credential",
    entityId: credentialId,
    description: "Credencial removida do cofre de Discovery.",
  });

  revalidatePath("/discovery");
  return { ok: true as const };
}
