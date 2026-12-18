import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DiscoveryCredentialSummary, InfraConnectorType } from "./credential-types";
import {
  CiEnvironment,
  DiscoveryApprovalStatus,
  DiscoveryConnectorType,
  DiscoveryExecutionMode,
  DiscoveryFindingType,
  DiscoveryJobStatus,
  DiscoveryMethod,
  DiscoveryResultMatchStatus,
  DiscoveryScheduleFrequency,
  DiscoverySourceReliability,
} from "@/types/database";

export interface DiscoveryConfigurationRow {
  id: string;
  name: string;
  description: string | null;
  method: DiscoveryMethod;
  connectorType: DiscoveryConnectorType;
  scopeTargets: string[];
  environment: CiEnvironment;
  requireApprovalForNewCis: boolean;
  autoUpdateExistingCis: boolean;
  scheduleFrequency: DiscoveryScheduleFrequency;
  scheduleCronOrInterval: string | null;
  scheduleStartAt: string | null;
  scheduleEnabled: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DiscoveryJobRow {
  id: string;
  configurationId: string | null;
  jobCode: string;
  title: string;
  method: DiscoveryMethod;
  connectorType: string;
  scopeSummary: string | null;
  status: DiscoveryJobStatus;
  executionMode: DiscoveryExecutionMode;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  totalFound: number;
  newCount: number;
  updatedCount: number;
  duplicateCount: number;
  conflictCount: number;
  failedCount: number;
  errorMessage: string | null;
}

export interface DiscoveryResultRow {
  id: string;
  jobId: string;
  hostname: string | null;
  ipAddress: string | null;
  macAddress: string | null;
  fqdn: string | null;
  manufacturer: string | null;
  model: string | null;
  serialNumber: string | null;
  deviceIdentifier: string | null;
  deviceType: string;
  environment: CiEnvironment;
  sourceReliability: DiscoverySourceReliability;
  osData: Record<string, unknown>;
  hardwareData: Record<string, unknown>;
  infrastructureData: Record<string, unknown>;
  softwareData: Array<{ name: string; publisher?: string | null; version?: string | null }>;
  matchStatus: DiscoveryResultMatchStatus;
  matchedCiId: string | null;
  matchedCiCode: string | null;
  matchedCiName: string | null;
  matchedAssetId: string | null;
  matchedAssetTag: string | null;
  duplicateCandidateCiIds: string[];
  conflictDetails: Array<{ field: string; current: string | null; discovered: string | null }>;
  approvalStatus: DiscoveryApprovalStatus;
  reviewedAt: string | null;
  reviewNotes: string | null;
  collectedAt: string;
}

export interface DiscoveryFindingRow {
  id: string;
  jobId: string;
  resultId: string | null;
  findingType: DiscoveryFindingType;
  severity: "info" | "warning" | "critical";
  title: string;
  description: string | null;
  relatedCiId: string | null;
  relatedAssetId: string | null;
  status: "open" | "acknowledged" | "resolved" | "dismissed";
  createdAt: string;
}

export interface ItamCrossCheckSummary {
  unmatchedAssets: Array<{ id: string; assetTag: string; name: string; serialNumber: string | null }>;
  cisWithoutAsset: Array<{ id: string; code: string; name: string; serialNumber: string | null }>;
  divergencesCount: number;
}

export interface DiscoveryDashboardMetrics {
  totalJobs: number;
  completedJobs: number;
  warningJobs: number;
  failedJobs: number;
  discoveredDevices: number;
  newDevices: number;
  updatedDevices: number;
  pendingApproval: number;
  possibleDuplicates: number;
  staleInventories: number;
}

export async function listDiscoveryData(organizationId: string) {
  const supabase = await createSupabaseServerClient();

  const [
    { data: configRows },
    { data: jobRows },
    { data: resultRows },
    { data: findingRows },
    { data: ciRows },
    { data: assetRows },
    { data: credentialRows },
  ] = await Promise.all([
    supabase
      .from("discovery_configurations")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("discovery_jobs")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("discovery_results")
      .select("*")
      .eq("organization_id", organizationId)
      .order("collected_at", { ascending: false })
      .limit(200),
    supabase
      .from("discovery_findings")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("configuration_items")
      .select("id, code, name, serial_number, updated_at, lifecycle_status")
      .eq("organization_id", organizationId)
      .neq("lifecycle_status", "archived"),
    supabase
      .from("assets")
      .select("id, ci_id, asset_tag, name, serial_number, patrimonial_status")
      .eq("organization_id", organizationId)
      .neq("patrimonial_status", "disposed"),
    supabase
      .from("discovery_credentials")
      .select("id, connector_type, name, description, config_public, is_active, created_at, updated_at")
      .eq("organization_id", organizationId)
      .order("updated_at", { ascending: false }),
  ]);

  const ciMap = new Map(
    (ciRows ?? []).map((c) => [c.id, { code: c.code, name: c.name, serialNumber: c.serial_number }])
  );
  const assetMap = new Map(
    (assetRows ?? []).map((a) => [a.id, { assetTag: a.asset_tag, name: a.name }])
  );

  const configurations: DiscoveryConfigurationRow[] = (configRows ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    method: c.method,
    connectorType: c.connector_type,
    scopeTargets: c.scope_targets ?? [],
    environment: c.environment,
    requireApprovalForNewCis: c.require_approval_for_new_cis,
    autoUpdateExistingCis: c.auto_update_existing_cis,
    scheduleFrequency: c.schedule_frequency,
    scheduleCronOrInterval: c.schedule_cron_or_interval,
    scheduleStartAt: c.schedule_start_at,
    scheduleEnabled: c.schedule_enabled,
    isActive: c.is_active,
    createdAt: c.created_at,
    updatedAt: c.updated_at,
  }));

  const jobs: DiscoveryJobRow[] = (jobRows ?? []).map((j) => ({
    id: j.id,
    configurationId: j.configuration_id,
    jobCode: j.job_code,
    title: j.title,
    method: j.method,
    connectorType: j.connector_type,
    scopeSummary: j.scope_summary,
    status: j.status,
    executionMode: j.execution_mode,
    createdAt: j.created_at,
    startedAt: j.started_at,
    finishedAt: j.finished_at,
    totalFound: j.total_found,
    newCount: j.new_count,
    updatedCount: j.updated_count,
    duplicateCount: j.duplicate_count,
    conflictCount: j.conflict_count,
    failedCount: j.failed_count,
    errorMessage: j.error_message,
  }));

  const results: DiscoveryResultRow[] = (resultRows ?? []).map((r) => {
    const ci = r.matched_ci_id ? ciMap.get(r.matched_ci_id) : undefined;
    const asset = r.matched_asset_id ? assetMap.get(r.matched_asset_id) : undefined;
    return {
      id: r.id,
      jobId: r.job_id,
      hostname: r.hostname,
      ipAddress: r.ip_address,
      macAddress: r.mac_address,
      fqdn: r.fqdn,
      manufacturer: r.manufacturer,
      model: r.model,
      serialNumber: r.serial_number,
      deviceIdentifier: r.device_identifier,
      deviceType: r.device_type,
      environment: r.environment,
      sourceReliability: r.source_reliability,
      osData: (r.os_data as Record<string, unknown>) ?? {},
      hardwareData: (r.hardware_data as Record<string, unknown>) ?? {},
      infrastructureData: (r.infrastructure_data as Record<string, unknown>) ?? {},
      softwareData: Array.isArray(r.software_data)
        ? (r.software_data as Array<{ name: string; publisher?: string | null; version?: string | null }>)
        : [],
      matchStatus: r.match_status,
      matchedCiId: r.matched_ci_id,
      matchedCiCode: ci?.code ?? null,
      matchedCiName: ci?.name ?? null,
      matchedAssetId: r.matched_asset_id,
      matchedAssetTag: asset?.assetTag ?? null,
      duplicateCandidateCiIds: r.duplicate_candidate_ci_ids ?? [],
      conflictDetails: Array.isArray(r.conflict_details)
        ? (r.conflict_details as Array<{ field: string; current: string | null; discovered: string | null }>)
        : [],
      approvalStatus: r.approval_status,
      reviewedAt: r.reviewed_at,
      reviewNotes: r.review_notes,
      collectedAt: r.collected_at,
    };
  });

  const findings: DiscoveryFindingRow[] = (findingRows ?? []).map((f) => ({
    id: f.id,
    jobId: f.job_id,
    resultId: f.result_id,
    findingType: f.finding_type,
    severity: f.severity,
    title: f.title,
    description: f.description,
    relatedCiId: f.related_ci_id,
    relatedAssetId: f.related_asset_id,
    status: f.status,
    createdAt: f.created_at,
  }));

  const linkedCiIds = new Set(
    (assetRows ?? []).map((a) => a.ci_id).filter((id): id is string => Boolean(id))
  );

  const itamCrossCheck: ItamCrossCheckSummary = {
    unmatchedAssets: (assetRows ?? [])
      .filter((a) => !a.ci_id)
      .slice(0, 25)
      .map((a) => ({
        id: a.id,
        assetTag: a.asset_tag,
        name: a.name,
        serialNumber: a.serial_number,
      })),
    cisWithoutAsset: (ciRows ?? [])
      .filter((c) => !linkedCiIds.has(c.id))
      .slice(0, 25)
      .map((c) => ({
        id: c.id,
        code: c.code,
        name: c.name,
        serialNumber: c.serial_number,
      })),
    divergencesCount: findings.filter(
      (f) => f.findingType === "itam_divergence" && f.status === "open"
    ).length,
  };

  const staleThreshold = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const staleInventories = (ciRows ?? []).filter(
    (c) => new Date(c.updated_at).getTime() < staleThreshold
  ).length;

  const metrics: DiscoveryDashboardMetrics = {
    totalJobs: jobs.length,
    completedJobs: jobs.filter((j) => j.status === "completed").length,
    warningJobs: jobs.filter((j) => j.status === "completed_with_warnings").length,
    failedJobs: jobs.filter((j) => j.status === "failed").length,
    discoveredDevices: results.length,
    newDevices: results.filter((r) => r.matchStatus === "new_device").length,
    updatedDevices: results.filter(
      (r) => r.approvalStatus === "auto_updated" || r.approvalStatus === "approved_update_ci"
    ).length,
    pendingApproval: results.filter((r) => r.approvalStatus === "pending").length,
    possibleDuplicates: results.filter((r) => r.matchStatus === "possible_duplicate").length,
    staleInventories,
  };

  const credentials: DiscoveryCredentialSummary[] = (credentialRows ?? []).map((c) => ({
    id: c.id,
    connectorType: c.connector_type as InfraConnectorType,
    name: c.name,
    description: c.description,
    configPublic:
      c.config_public && typeof c.config_public === "object" && !Array.isArray(c.config_public)
        ? (c.config_public as Record<string, unknown>)
        : {},
    isActive: c.is_active,
    createdAt: c.created_at,
    updatedAt: c.updated_at,
  }));

  return {
    configurations,
    jobs,
    results,
    findings,
    itamCrossCheck,
    metrics,
    credentials,
  };
}
