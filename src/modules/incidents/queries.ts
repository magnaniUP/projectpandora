import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  CiEnvironment,
  IncidentActivityType,
  IncidentChannel,
  IncidentImpact,
  IncidentOrigin,
  IncidentPriority,
  IncidentRelationshipType,
  IncidentSlaStatus,
  IncidentStatus,
  IncidentType,
  IncidentUrgency,
} from "@/types/database";
import { evaluateLiveSlaStatus } from "./priority-sla";

export interface IncidentCategoryRow {
  id: string;
  organizationId: string | null;
  slug: string;
  name: string;
  subcategories: string[];
  isActive: boolean;
}

export interface PriorityMatrixEntryRow {
  impact: IncidentImpact;
  urgency: IncidentUrgency;
  priority: IncidentPriority;
}

export interface SlaPolicyRow {
  id: string;
  name: string;
  priority: IncidentPriority;
  firstResponseMinutes: number;
  resolutionMinutes: number;
  calendarType: "24x7" | "business_hours";
  businessStartHour: number;
  businessEndHour: number;
  businessDays: number[];
  isActive: boolean;
}

export interface IncidentListRow {
  id: string;
  incidentNumber: string;
  title: string;
  description: string;
  openedAt: string;
  updatedAt: string;
  requesterUserId: string | null;
  requesterName: string;
  requesterEmail: string | null;
  requesterDepartment: string | null;
  requesterLocation: string | null;
  channel: IncidentChannel;
  origin: IncidentOrigin;
  categoryId: string | null;
  categoryName: string;
  subcategory: string | null;
  incidentType: IncidentType;
  affectedService: string | null;
  environment: CiEnvironment;
  ciId: string | null;
  ciLabel: string | null;
  assetId: string | null;
  assetLabel: string | null;
  softwareProductId: string | null;
  softwareLabel: string | null;
  impact: IncidentImpact;
  urgency: IncidentUrgency;
  priority: IncidentPriority;
  priorityOverridden: boolean;
  priorityJustification: string | null;
  status: IncidentStatus;
  assignedUserId: string | null;
  assignedUserName: string | null;
  assignedGroup: string | null;
  slaPolicyName: string | null;
  firstResponseDueAt: string | null;
  resolutionDueAt: string | null;
  firstRespondedAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  reopenedCount: number;
  liveSlaStatus: IncidentSlaStatus;
  elapsedMinutes: number;
  remainingMinutes: number | null;
  symptoms: string | null;
  observedImpact: string | null;
  diagnosis: string | null;
  rootCause: string | null;
  actionsTaken: string | null;
  resolutionSummary: string | null;
  technicalNotes: string | null;
}

export interface IncidentDashboardMetrics {
  total: number;
  openCount: number;
  inProgressCount: number;
  pendingCount: number;
  resolvedCount: number;
  closedCount: number;
  criticalCount: number;
  unassignedCount: number;
  slaAtRiskCount: number;
  slaBreachedCount: number;
  avgFirstResponseMinutes: number | null;
  avgResolutionMinutes: number | null;
  byPriority: Array<{ key: IncidentPriority; count: number }>;
  byStatus: Array<{ key: IncidentStatus; count: number }>;
  byCategory: Array<{ name: string; count: number }>;
  byTechnician: Array<{ name: string; count: number }>;
  byGroup: Array<{ name: string; count: number }>;
}

export async function listIncidentsData(organizationId: string) {
  const supabase = await createSupabaseServerClient();

  const [
    { data: incRows },
    { data: catRows },
    { data: matrixRows },
    { data: slaRows },
    { data: ciRows },
    { data: assetRows },
    { data: swRows },
    { data: profileRows },
  ] = await Promise.all([
    supabase
      .from("incidents")
      .select("*")
      .eq("organization_id", organizationId)
      .order("opened_at", { ascending: false }),
    supabase
      .from("incident_categories")
      .select("*")
      .or(`organization_id.is.null,organization_id.eq.${organizationId}`)
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("incident_priority_matrix")
      .select("impact, urgency, priority")
      .eq("organization_id", organizationId),
    supabase
      .from("incident_sla_policies")
      .select("*")
      .eq("organization_id", organizationId)
      .order("priority", { ascending: true }),
    supabase
      .from("configuration_items")
      .select("id, code, name")
      .eq("organization_id", organizationId),
    supabase
      .from("assets")
      .select("id, asset_tag, name")
      .eq("organization_id", organizationId),
    supabase
      .from("software_products")
      .select("id, commercial_name")
      .eq("organization_id", organizationId),
    supabase.from("profiles").select("id, full_name, email"),
  ]);

  const ciMap = new Map(
    (ciRows ?? []).map((c) => [c.id, `${c.code} — ${c.name}`])
  );
  const assetMap = new Map(
    (assetRows ?? []).map((a) => [a.id, `${a.asset_tag} — ${a.name}`])
  );
  const swMap = new Map(
    (swRows ?? []).map((s) => [s.id, s.commercial_name])
  );
  const slaMap = new Map((slaRows ?? []).map((s) => [s.id, s.name]));
  const profileMap = new Map(
    (profileRows ?? []).map((p) => [
      p.id,
      p.full_name || p.email.split("@")[0],
    ])
  );

  const incidents: IncidentListRow[] = (incRows ?? []).map((r) => {
    const live = evaluateLiveSlaStatus({
      status: r.status,
      openedAt: r.opened_at,
      resolutionDueAt: r.resolution_due_at,
      resolvedAt: r.resolved_at,
      pausedSeconds: r.sla_paused_seconds,
      slaPausedAt: r.sla_paused_at,
    });

    return {
      id: r.id,
      incidentNumber: r.incident_number,
      title: r.title,
      description: r.description,
      openedAt: r.opened_at,
      updatedAt: r.updated_at,
      requesterUserId: r.requester_user_id,
      requesterName: r.requester_name,
      requesterEmail: r.requester_email,
      requesterDepartment: r.requester_department,
      requesterLocation: r.requester_location,
      channel: r.channel,
      origin: r.origin,
      categoryId: r.category_id,
      categoryName: r.category_name,
      subcategory: r.subcategory,
      incidentType: r.incident_type,
      affectedService: r.affected_service,
      environment: r.environment,
      ciId: r.ci_id,
      ciLabel: r.ci_id ? ciMap.get(r.ci_id) ?? null : null,
      assetId: r.asset_id,
      assetLabel: r.asset_id ? assetMap.get(r.asset_id) ?? null : null,
      softwareProductId: r.software_product_id,
      softwareLabel: r.software_product_id
        ? swMap.get(r.software_product_id) ?? null
        : null,
      impact: r.impact,
      urgency: r.urgency,
      priority: r.priority,
      priorityOverridden: r.priority_overridden,
      priorityJustification: r.priority_justification,
      status: r.status,
      assignedUserId: r.assigned_user_id,
      assignedUserName: r.assigned_user_id
        ? profileMap.get(r.assigned_user_id) ?? "Técnico"
        : null,
      assignedGroup: r.assigned_group,
      slaPolicyName: r.sla_policy_id ? slaMap.get(r.sla_policy_id) ?? null : null,
      firstResponseDueAt: r.first_response_due_at,
      resolutionDueAt: r.resolution_due_at,
      firstRespondedAt: r.first_responded_at,
      resolvedAt: r.resolved_at,
      closedAt: r.closed_at,
      reopenedCount: r.reopened_count,
      liveSlaStatus: live.slaStatus,
      elapsedMinutes: live.elapsedMinutes,
      remainingMinutes: live.remainingMinutes,
      symptoms: r.symptoms,
      observedImpact: r.observed_impact,
      diagnosis: r.diagnosis,
      rootCause: r.root_cause,
      actionsTaken: r.actions_taken,
      resolutionSummary: r.resolution_summary,
      technicalNotes: r.technical_notes,
    };
  });

  const categories: IncidentCategoryRow[] = (catRows ?? []).map((c) => ({
    id: c.id,
    organizationId: c.organization_id,
    slug: c.slug,
    name: c.name,
    subcategories: c.subcategories ?? [],
    isActive: c.is_active,
  }));

  const priorityMatrix: PriorityMatrixEntryRow[] = (matrixRows ?? []).map((m) => ({
    impact: m.impact,
    urgency: m.urgency,
    priority: m.priority,
  }));

  const slaPolicies: SlaPolicyRow[] = (slaRows ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    priority: s.priority,
    firstResponseMinutes: s.first_response_minutes,
    resolutionMinutes: s.resolution_minutes,
    calendarType: s.calendar_type,
    businessStartHour: s.business_start_hour,
    businessEndHour: s.business_end_hour,
    businessDays: s.business_days ?? [1, 2, 3, 4, 5],
    isActive: s.is_active,
  }));

  // Métricas reais
  const firstResponseSamples = incidents
    .filter((i) => i.firstRespondedAt)
    .map((i) =>
      Math.max(
        0,
        Math.round(
          (new Date(i.firstRespondedAt!).getTime() -
            new Date(i.openedAt).getTime()) /
            60000
        )
      )
    );
  const resolutionSamples = incidents
    .filter((i) => i.resolvedAt)
    .map((i) => i.elapsedMinutes);

  const catCounts = new Map<string, number>();
  const techCounts = new Map<string, number>();
  const groupCounts = new Map<string, number>();
  const statusCounts = new Map<IncidentStatus, number>();
  const prioCounts = new Map<IncidentPriority, number>([
    ["P1", 0],
    ["P2", 0],
    ["P3", 0],
    ["P4", 0],
  ]);

  for (const inc of incidents) {
    prioCounts.set(inc.priority, (prioCounts.get(inc.priority) ?? 0) + 1);
    statusCounts.set(inc.status, (statusCounts.get(inc.status) ?? 0) + 1);
    catCounts.set(inc.categoryName, (catCounts.get(inc.categoryName) ?? 0) + 1);
    if (inc.assignedUserName) {
      techCounts.set(
        inc.assignedUserName,
        (techCounts.get(inc.assignedUserName) ?? 0) + 1
      );
    }
    if (inc.assignedGroup) {
      groupCounts.set(
        inc.assignedGroup,
        (groupCounts.get(inc.assignedGroup) ?? 0) + 1
      );
    }
  }

  const metrics: IncidentDashboardMetrics = {
    total: incidents.length,
    openCount: incidents.filter((i) =>
      ["new", "open", "assigned"].includes(i.status)
    ).length,
    inProgressCount: incidents.filter((i) => i.status === "in_progress").length,
    pendingCount: incidents.filter((i) =>
      ["pending", "on_hold"].includes(i.status)
    ).length,
    resolvedCount: incidents.filter((i) => i.status === "resolved").length,
    closedCount: incidents.filter((i) => i.status === "closed").length,
    criticalCount: incidents.filter(
      (i) => i.priority === "P1" && !["closed", "cancelled"].includes(i.status)
    ).length,
    unassignedCount: incidents.filter(
      (i) =>
        !i.assignedUserId &&
        !i.assignedGroup &&
        !["resolved", "closed", "cancelled"].includes(i.status)
    ).length,
    slaAtRiskCount: incidents.filter((i) => i.liveSlaStatus === "at_risk").length,
    slaBreachedCount: incidents.filter((i) => i.liveSlaStatus === "breached").length,
    avgFirstResponseMinutes:
      firstResponseSamples.length > 0
        ? Math.round(
            firstResponseSamples.reduce((a, b) => a + b, 0) /
              firstResponseSamples.length
          )
        : null,
    avgResolutionMinutes:
      resolutionSamples.length > 0
        ? Math.round(
            resolutionSamples.reduce((a, b) => a + b, 0) /
              resolutionSamples.length
          )
        : null,
    byPriority: Array.from(prioCounts.entries()).map(([key, count]) => ({
      key,
      count,
    })),
    byStatus: Array.from(statusCounts.entries()).map(([key, count]) => ({
      key,
      count,
    })),
    byCategory: Array.from(catCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    byTechnician: Array.from(techCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    byGroup: Array.from(groupCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
  };

  return {
    incidents,
    categories,
    priorityMatrix,
    slaPolicies,
    metrics,
  };
}

export async function getIncidentDetail(
  organizationId: string,
  incidentId: string,
  includeInternalNotes: boolean
) {
  const listData = await listIncidentsData(organizationId);
  const incident = listData.incidents.find((i) => i.id === incidentId);
  if (!incident) return null;

  const supabase = await createSupabaseServerClient();

  let actQuery = supabase
    .from("incident_activities")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("incident_id", incidentId)
    .order("created_at", { ascending: true });

  if (!includeInternalNotes) {
    actQuery = actQuery.eq("is_internal", false);
  }

  const [
    { data: activityRows },
    { data: assignmentRows },
    { data: relRows },
    { data: profileRows },
    ciRes,
    assetRes,
    swRes,
    discoveryRes,
  ] = await Promise.all([
    actQuery,
    supabase
      .from("incident_assignments")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("incident_id", incidentId)
      .order("created_at", { ascending: false }),
    supabase
      .from("incident_relationships")
      .select("*")
      .eq("organization_id", organizationId)
      .or(`source_incident_id.eq.${incidentId},target_incident_id.eq.${incidentId}`),
    supabase.from("profiles").select("id, full_name, email"),
    incident.ciId
      ? supabase
          .from("configuration_items")
          .select("id, code, name, operational_status, lifecycle_status, environment, specifications")
          .eq("id", incident.ciId)
          .eq("organization_id", organizationId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    incident.assetId
      ? supabase
          .from("assets")
          .select("id, asset_tag, name, serial_number, site_unit, lifecycle_status")
          .eq("id", incident.assetId)
          .eq("organization_id", organizationId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    incident.softwareProductId
      ? supabase
          .from("software_products")
          .select("id, commercial_name, publisher, version, edition")
          .eq("id", incident.softwareProductId)
          .eq("organization_id", organizationId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    incident.ciId
      ? supabase
          .from("discovery_results")
          .select("id, hostname, ip_address, collected_at, match_status")
          .eq("organization_id", organizationId)
          .eq("matched_ci_id", incident.ciId)
          .order("collected_at", { ascending: false })
          .limit(3)
      : Promise.resolve({ data: [] }),
  ]);

  const profileMap = new Map(
    (profileRows ?? []).map((p) => [
      p.id,
      p.full_name || p.email.split("@")[0],
    ])
  );
  const incMap = new Map(
    listData.incidents.map((i) => [
      i.id,
      { number: i.incidentNumber, title: i.title, status: i.status },
    ])
  );

  const activities = (activityRows ?? []).map((a) => ({
    id: a.id,
    activityType: a.activity_type as IncidentActivityType,
    isInternal: a.is_internal,
    body: a.body,
    authorName: a.author_id ? profileMap.get(a.author_id) ?? "Usuário" : "Sistema",
    createdAt: a.created_at,
  }));

  const assignments = (assignmentRows ?? []).map((a) => ({
    id: a.id,
    previousUserName: a.previous_user_id
      ? profileMap.get(a.previous_user_id) ?? "—"
      : "Não atribuído",
    newUserName: a.new_user_id
      ? profileMap.get(a.new_user_id) ?? "—"
      : "Não atribuído",
    previousGroup: a.previous_group ?? "—",
    newGroup: a.new_group ?? "—",
    assignedByName: a.assigned_by
      ? profileMap.get(a.assigned_by) ?? "Sistema"
      : "Sistema",
    reason: a.reason,
    createdAt: a.created_at,
  }));

  const relationships = (relRows ?? []).map((r) => {
    const otherId =
      r.source_incident_id === incidentId
        ? r.target_incident_id
        : r.source_incident_id;
    const other = incMap.get(otherId);
    return {
      id: r.id,
      relationshipType: r.relationship_type as IncidentRelationshipType,
      otherIncidentId: otherId,
      otherIncidentNumber: other?.number ?? "INC",
      otherIncidentTitle: other?.title ?? "Incidente",
      otherIncidentStatus: other?.status ?? "open",
      notes: r.notes,
    };
  });

  // Incidentes semelhantes/recorrentes no mesmo CI
  const recurringOnSameCi = incident.ciId
    ? listData.incidents
        .filter((i) => i.ciId === incident.ciId && i.id !== incident.id)
        .slice(0, 5)
    : [];

  return {
    incident,
    activities,
    assignments,
    relationships,
    recurringOnSameCi,
    allIncidents: listData.incidents.filter((i) => i.id !== incident.id),
    cmdbCi: ciRes.data,
    itamAsset: assetRes.data,
    samSoftware: swRes.data,
    discoveryResults: discoveryRes.data ?? [],
  };
}
