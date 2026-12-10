import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasPermission, Permission } from "@/lib/permissions";
import {
  OrganizationRole,
  ReportScheduleFrequency,
  ReportSourceModule,
  ReportVisualization,
} from "@/types/database";
import { listConfigurationItems } from "@/modules/cmdb/queries";
import { listAssets } from "@/modules/assets/queries";
import { listSoftwareData } from "@/modules/sam/queries";
import { listDiscoveryData } from "@/modules/discovery/queries";
import { listIncidentsData } from "@/modules/incidents/queries";
import { listProblemsData } from "@/modules/problems/queries";
import { listChangesData } from "@/modules/changes/queries";
import { listKnowledgeData } from "@/modules/knowledge/queries";
import { MODULE_CATALOG_META, ReportPeriodPreset } from "./constants";

export function resolvePeriodRange(
  preset: ReportPeriodPreset,
  customStart?: string,
  customEnd?: string
): { startTs: number | null; endTs: number | null } {
  const now = new Date();
  if (preset === "all") return { startTs: null, endTs: null };
  if (preset === "today") {
    const s = new Date(now);
    s.setHours(0, 0, 0, 0);
    return { startTs: s.getTime(), endTs: now.getTime() };
  }
  if (preset === "7d") {
    return { startTs: now.getTime() - 7 * 86400000, endTs: now.getTime() };
  }
  if (preset === "30d") {
    return { startTs: now.getTime() - 30 * 86400000, endTs: now.getTime() };
  }
  if (preset === "90d") {
    return { startTs: now.getTime() - 90 * 86400000, endTs: now.getTime() };
  }
  if (preset === "this_month") {
    const s = new Date(now.getFullYear(), now.getMonth(), 1);
    return { startTs: s.getTime(), endTs: now.getTime() };
  }
  if (preset === "last_month") {
    const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const e = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    return { startTs: s.getTime(), endTs: e.getTime() };
  }
  if (preset === "this_year") {
    const s = new Date(now.getFullYear(), 0, 1);
    return { startTs: s.getTime(), endTs: now.getTime() };
  }
  const startTs = customStart ? new Date(customStart).getTime() : null;
  const endTs = customEnd ? new Date(customEnd).getTime() + 86399999 : null;
  return {
    startTs: startTs && !Number.isNaN(startTs) ? startTs : null,
    endTs: endTs && !Number.isNaN(endTs) ? endTs : null,
  };
}

function inRange(
  dateStr: string | null | undefined,
  startTs: number | null,
  endTs: number | null
): boolean {
  if (!startTs && !endTs) return true;
  if (!dateStr) return false;
  const ts = new Date(dateStr).getTime();
  if (Number.isNaN(ts)) return false;
  if (startTs && ts < startTs) return false;
  if (endTs && ts > endTs) return false;
  return true;
}

export async function getReportsAnalyticsData(input: {
  organizationId: string;
  userId: string;
  userRole: OrganizationRole;
  organizationsCount: number;
  period?: ReportPeriodPreset;
  customStart?: string;
  customEnd?: string;
}) {
  const { organizationId, userId, userRole } = input;
  const { startTs, endTs } = resolvePeriodRange(
    input.period ?? "all",
    input.customStart,
    input.customEnd
  );

  const supabase = await createSupabaseServerClient();

  const [
    membersRes,
    cisAll,
    assetsAll,
    samData,
    discoveryData,
    incData,
    probData,
    chgData,
    kbData,
    configsRes,
    schedulesRes,
    historyRes,
    profilesRes,
  ] = await Promise.all([
    supabase
      .from("organization_members")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .eq("status", "active"),
    hasPermission(userRole, "cmdb:read")
      ? listConfigurationItems(organizationId)
      : Promise.resolve([]),
    hasPermission(userRole, "assets:read")
      ? listAssets(organizationId)
      : Promise.resolve([]),
    hasPermission(userRole, "sam:read")
      ? listSoftwareData(organizationId)
      : Promise.resolve(null),
    hasPermission(userRole, "discovery:read")
      ? listDiscoveryData(organizationId)
      : Promise.resolve(null),
    hasPermission(userRole, "incidents:read")
      ? listIncidentsData(organizationId)
      : Promise.resolve(null),
    hasPermission(userRole, "problems:read")
      ? listProblemsData(organizationId)
      : Promise.resolve(null),
    hasPermission(userRole, "changes:read")
      ? listChangesData(organizationId)
      : Promise.resolve(null),
    hasPermission(userRole, "knowledge:read")
      ? listKnowledgeData(organizationId, userId, userRole)
      : Promise.resolve(null),
    supabase
      .from("report_configurations")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("report_schedules")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("report_execution_history")
      .select("*")
      .eq("organization_id", organizationId)
      .order("executed_at", { ascending: false })
      .limit(50),
    supabase.from("profiles").select("id, full_name, email"),
  ]);

  const profileMap = new Map(
    (profilesRes.data ?? []).map((p) => [
      p.id,
      p.full_name || p.email.split("@")[0],
    ])
  );

  // Filtragem por período
  const cis = cisAll.filter((c) => inRange(c.updatedAt, startTs, endTs));
  const assets = assetsAll.filter((a) => inRange(a.createdAt, startTs, endTs));
  const incidents = (incData?.incidents ?? []).filter((i) =>
    inRange(i.openedAt, startTs, endTs)
  );
  const problems = (probData?.problems ?? []).filter((p) =>
    inRange(p.openedAt, startTs, endTs)
  );
  const changes = (chgData?.changes ?? []).filter((c) =>
    inRange(c.openedAt, startTs, endTs)
  );
  const articles = (kbData?.articles ?? []).filter((a) =>
    inRange(a.updatedAt, startTs, endTs)
  );

  // Indicadores financeiros reais de ITAM & SAM (sem valores fictícios)
  const totalAcquisitionCost = assets.reduce(
    (sum, a) => sum + (a.acquisitionValue ?? 0),
    0
  );
  const totalCurrentAssetValue = assets.reduce(
    (sum, a) => sum + (a.currentValue ?? 0),
    0
  );
  const saasRecurringTotal = (samData?.saasSubscriptions ?? []).reduce(
    (sum, s) => sum + (s.recurringCost ?? 0),
    0
  );

  // Taxa de cumprimento de SLA real
  const slaEligible = incidents.filter((i) => i.resolutionDueAt);
  const slaMet = slaEligible.filter((i) => i.liveSlaStatus !== "breached");
  const slaCompliancePct =
    slaEligible.length > 0
      ? Math.round((slaMet.length / slaEligible.length) * 100)
      : null;

  // Datasets padronizados por módulo (respeitando permissões)
  const moduleDatasets: Partial<
    Record<ReportSourceModule, Array<Record<string, string | number | null>>>
  > = {};

  if (hasPermission(userRole, "cmdb:read")) {
    moduleDatasets.cmdb = cis.slice(0, 500).map((c) => ({
      code: c.code,
      name: c.name,
      typeName: c.ciTypeName,
      category: c.ciCategory,
      operationalStatus: c.operationalStatus,
      environment: c.environment,
      location: c.location ?? "—",
    }));
  }
  if (hasPermission(userRole, "assets:read")) {
    moduleDatasets.assets = assets.slice(0, 500).map((a) => ({
      assetTag: a.assetTag,
      name: a.name,
      categoryName: a.categoryName,
      lifecycleStatus: a.lifecycleStatus,
      department: a.department ?? "—",
      acquisitionValue: a.acquisitionValue ?? 0,
      warrantyEndDate: a.warrantyEndDate ?? "—",
    }));
  }
  if (hasPermission(userRole, "sam:read") && samData) {
    moduleDatasets.sam = samData.products.slice(0, 500).map((p) => ({
      commercialName: p.commercialName,
      publisher: p.publisher,
      category: p.category,
      version: p.version ?? "—",
      status: p.status,
    }));
  }
  if (hasPermission(userRole, "discovery:read") && discoveryData) {
    moduleDatasets.discovery = discoveryData.jobs.slice(0, 500).map((j) => ({
      jobCode: j.jobCode,
      title: j.title,
      method: j.method,
      status: j.status,
      totalFound: j.totalFound,
      newCount: j.newCount,
    }));
  }
  if (hasPermission(userRole, "incidents:read")) {
    moduleDatasets.incidents = incidents.slice(0, 500).map((i) => ({
      incidentNumber: i.incidentNumber,
      title: i.title,
      categoryName: i.categoryName,
      priority: i.priority,
      status: i.status,
      liveSlaStatus: i.liveSlaStatus,
      assignedUserName: i.assignedUserName ?? "Não atribuído",
      assignedGroup: i.assignedGroup ?? "—",
    }));
  }
  if (hasPermission(userRole, "problems:read")) {
    moduleDatasets.problems = problems.slice(0, 500).map((p) => ({
      problemNumber: p.problemNumber,
      title: p.title,
      categoryName: p.categoryName,
      priority: p.priority,
      status: p.status,
      relatedIncidentsCount: p.relatedIncidentsCount,
    }));
  }
  if (hasPermission(userRole, "changes:read")) {
    moduleDatasets.changes = changes.slice(0, 500).map((c) => ({
      changeNumber: c.changeNumber,
      title: c.title,
      changeType: c.changeType,
      priority: c.priority,
      riskLevel: c.riskLevel,
      status: c.status,
      affectedService: c.affectedService ?? "—",
    }));
  }
  if (hasPermission(userRole, "knowledge:read")) {
    moduleDatasets.knowledge = articles.slice(0, 500).map((a) => ({
      articleNumber: a.articleNumber,
      title: a.title,
      categoryName: a.categoryName,
      articleType: a.articleType,
      effectiveStatus: a.effectiveStatus,
      viewsCount: a.viewsCount,
      helpfulCount: a.helpfulCount,
    }));
  }

  const allowedModules = (Object.keys(MODULE_CATALOG_META) as ReportSourceModule[]).filter(
    (m) =>
      hasPermission(userRole, MODULE_CATALOG_META[m].permission as Permission)
  );

  return {
    executive: {
      organizationsCount: input.organizationsCount,
      activeUsersCount: membersRes.count ?? 0,
      cisCount: cis.length,
      assetsCount: assets.length,
      softwareCount: samData?.products.length ?? 0,
      incidentsCount: incidents.length,
      problemsCount: problems.length,
      changesCount: changes.length,
      publishedArticlesCount: articles.filter(
        (a) => a.effectiveStatus === "published"
      ).length,
      openIncidentsCount: incidents.filter((i) =>
        ["new", "open", "assigned", "in_progress"].includes(i.status)
      ).length,
      criticalIncidentsCount: incidents.filter(
        (i) => i.priority === "P1" && !["closed", "cancelled"].includes(i.status)
      ).length,
      problemsInInvestigationCount: problems.filter(
        (p) => p.status === "investigation"
      ).length,
      changesAwaitingApprovalCount: changes.filter(
        (c) => c.status === "awaiting_approval"
      ).length,
      assetsInMaintenanceCount: assets.filter(
        (a) => a.lifecycleStatus === "in_maintenance"
      ).length,
      expiringLicensesCount: samData?.metrics.expiringLicenses ?? 0,
      discoveredDevicesCount: discoveryData?.metrics.discoveredDevices ?? 0,
      avgFirstResponseMinutes: incData?.metrics.avgFirstResponseMinutes ?? null,
      avgResolutionMinutes: incData?.metrics.avgResolutionMinutes ?? null,
      slaCompliancePct,
      changeSuccessRatePct: chgData?.metrics.successRatePct ?? null,
      totalAcquisitionCost,
      totalCurrentAssetValue,
      saasRecurringTotal,
    },
    allowedModules,
    moduleDatasets,
    savedConfigs: (configsRes.data ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      sourceModule: c.source_module as ReportSourceModule,
      selectedFields: c.selected_fields ?? [],
      groupBy: c.group_by,
      visualization: c.visualization as ReportVisualization,
      createdAt: c.created_at,
    })),
    schedules: (schedulesRes.data ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      reportKey: s.report_key,
      frequency: s.frequency as ReportScheduleFrequency,
      recipients: s.recipients ?? [],
      isActive: s.is_active,
      createdAt: s.created_at,
    })),
    executionHistory: (historyRes.data ?? []).map((h) => ({
      id: h.id,
      reportName: h.report_name,
      sourceModule: h.source_module,
      exportFormat: h.export_format,
      rowCount: h.row_count,
      status: h.status,
      executedByName: h.executed_by
        ? profileMap.get(h.executed_by) ?? "Usuário"
        : "Sistema",
      executedAt: h.executed_at,
    })),
  };
}
