import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  ChangeApprovalDecision,
  ChangeApproverRole,
  ChangePirOutcome,
  ChangeRiskLevel,
  ChangeStatus,
  ChangeTaskStatus,
  ChangeType,
  CiEnvironment,
  IncidentImpact,
  IncidentPriority,
  IncidentUrgency,
} from "@/types/database";

export interface ChangeCategoryRow {
  id: string;
  slug: string;
  name: string;
}

export interface ChangeTemplateRow {
  id: string;
  name: string;
  description: string | null;
  categoryName: string;
  defaultImpact: IncidentImpact;
  defaultRiskLevel: ChangeRiskLevel;
  preApprovedProcedure: string;
  defaultRollbackPlan: string | null;
}

export interface MaintenanceWindowRow {
  id: string;
  name: string;
  environment: CiEnvironment;
  dayOfWeek: number | null;
  startTime: string;
  endTime: string;
}

export interface ChangeListRow {
  id: string;
  changeNumber: string;
  title: string;
  description: string;
  changeType: ChangeType;
  categoryName: string;
  affectedService: string | null;
  environment: CiEnvironment;
  priority: IncidentPriority;
  urgency: IncidentUrgency;
  riskLevel: ChangeRiskLevel;
  status: ChangeStatus;
  requesterUserId: string | null;
  requesterName: string;
  assignedUserId: string | null;
  assignedUserName: string | null;
  executorGroup: string | null;
  plannedStartAt: string | null;
  plannedEndAt: string | null;
  hasScheduleConflict: boolean;
  openedAt: string;
  updatedAt: string;
}

export interface ChangeDashboardMetrics {
  total: number;
  pendingCount: number;
  awaitingApprovalCount: number;
  approvedCount: number;
  scheduledCount: number;
  inProgressCount: number;
  completedCount: number;
  rejectedCount: number;
  cancelledCount: number;
  failedCount: number;
  emergencyCount: number;
  highCriticalRiskCount: number;
  conflictCount: number;
  successRatePct: number | null;
  byType: Array<{ key: ChangeType; count: number }>;
  byRisk: Array<{ key: ChangeRiskLevel; count: number }>;
  byStatus: Array<{ key: ChangeStatus; count: number }>;
  byService: Array<{ name: string; count: number }>;
}

export async function listChangesData(organizationId: string) {
  const supabase = await createSupabaseServerClient();

  const [
    { data: chgRows },
    { data: catRows },
    { data: tplRows },
    { data: mwRows },
    { data: cabRows },
    { data: profileRows },
  ] = await Promise.all([
    supabase
      .from("changes")
      .select("*")
      .eq("organization_id", organizationId)
      .order("opened_at", { ascending: false }),
    supabase
      .from("change_categories")
      .select("id, slug, name")
      .or(`organization_id.is.null,organization_id.eq.${organizationId}`)
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("change_templates")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("is_active", true)
      .order("name", { ascending: true }),
    supabase
      .from("change_maintenance_windows")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("is_active", true)
      .order("name", { ascending: true }),
    supabase
      .from("change_cab_meetings")
      .select("*")
      .eq("organization_id", organizationId)
      .order("meeting_date", { ascending: false })
      .limit(20),
    supabase.from("profiles").select("id, full_name, email"),
  ]);

  const profileMap = new Map(
    (profileRows ?? []).map((p) => [
      p.id,
      p.full_name || p.email.split("@")[0],
    ])
  );

  const changes: ChangeListRow[] = (chgRows ?? []).map((c) => ({
    id: c.id,
    changeNumber: c.change_number,
    title: c.title,
    description: c.description,
    changeType: c.change_type,
    categoryName: c.category_name,
    affectedService: c.affected_service,
    environment: c.environment,
    priority: c.priority,
    urgency: c.urgency,
    riskLevel: c.risk_level,
    status: c.status,
    requesterUserId: c.requester_user_id,
    requesterName: c.requester_name,
    assignedUserId: c.assigned_user_id,
    assignedUserName: c.assigned_user_id
      ? profileMap.get(c.assigned_user_id) ?? "Responsável"
      : null,
    executorGroup: c.executor_group,
    plannedStartAt: c.planned_start_at,
    plannedEndAt: c.planned_end_at,
    hasScheduleConflict: c.has_schedule_conflict,
    openedAt: c.opened_at,
    updatedAt: c.updated_at,
  }));

  const finishedCount = changes.filter((c) =>
    ["completed", "failed"].includes(c.status)
  ).length;
  const completedCount = changes.filter((c) => c.status === "completed").length;

  const typeMap = new Map<ChangeType, number>([
    ["standard", 0],
    ["normal", 0],
    ["emergency", 0],
  ]);
  const riskMap = new Map<ChangeRiskLevel, number>([
    ["low", 0],
    ["medium", 0],
    ["high", 0],
    ["critical", 0],
  ]);
  const statusMap = new Map<ChangeStatus, number>();
  const svcMap = new Map<string, number>();

  for (const c of changes) {
    typeMap.set(c.changeType, (typeMap.get(c.changeType) ?? 0) + 1);
    riskMap.set(c.riskLevel, (riskMap.get(c.riskLevel) ?? 0) + 1);
    statusMap.set(c.status, (statusMap.get(c.status) ?? 0) + 1);
    if (c.affectedService) {
      svcMap.set(c.affectedService, (svcMap.get(c.affectedService) ?? 0) + 1);
    }
  }

  const metrics: ChangeDashboardMetrics = {
    total: changes.length,
    pendingCount: changes.filter((c) =>
      ["draft", "submitted", "assessment"].includes(c.status)
    ).length,
    awaitingApprovalCount: changes.filter(
      (c) => c.status === "awaiting_approval"
    ).length,
    approvedCount: changes.filter((c) => c.status === "approved").length,
    scheduledCount: changes.filter((c) => c.status === "scheduled").length,
    inProgressCount: changes.filter((c) => c.status === "in_progress").length,
    completedCount,
    rejectedCount: changes.filter((c) => c.status === "rejected").length,
    cancelledCount: changes.filter((c) => c.status === "cancelled").length,
    failedCount: changes.filter((c) => c.status === "failed").length,
    emergencyCount: changes.filter((c) => c.changeType === "emergency").length,
    highCriticalRiskCount: changes.filter((c) =>
      ["high", "critical"].includes(c.riskLevel)
    ).length,
    conflictCount: changes.filter((c) => c.hasScheduleConflict).length,
    successRatePct:
      finishedCount > 0 ? Math.round((completedCount / finishedCount) * 100) : null,
    byType: Array.from(typeMap.entries()).map(([key, count]) => ({
      key,
      count,
    })),
    byRisk: Array.from(riskMap.entries()).map(([key, count]) => ({
      key,
      count,
    })),
    byStatus: Array.from(statusMap.entries()).map(([key, count]) => ({
      key,
      count,
    })),
    byService: Array.from(svcMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
  };

  return {
    changes,
    categories: (catRows ?? []).map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
    })),
    templates: (tplRows ?? []).map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      categoryName: t.category_name,
      defaultImpact: t.default_impact,
      defaultRiskLevel: t.default_risk_level,
      preApprovedProcedure: t.pre_approved_procedure,
      defaultRollbackPlan: t.default_rollback_plan,
    })),
    maintenanceWindows: (mwRows ?? []).map((w) => ({
      id: w.id,
      name: w.name,
      environment: w.environment,
      dayOfWeek: w.day_of_week,
      startTime: w.start_time,
      endTime: w.end_time,
    })),
    cabMeetings: (cabRows ?? []).map((m) => ({
      id: m.id,
      changeId: m.change_id,
      meetingDate: m.meeting_date,
      participants: m.participants,
      discussions: m.discussions,
      decisions: m.decisions,
      justifications: m.justifications,
      pendingItems: m.pending_items,
    })),
    metrics,
  };
}

export async function getChangeDetail(organizationId: string, changeId: string) {
  const supabase = await createSupabaseServerClient();

  const { data: c } = await supabase
    .from("changes")
    .select("*")
    .eq("id", changeId)
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (!c) return null;

  const [
    { data: riskRow },
    { data: taskRows },
    { data: rollbackRow },
    { data: approvalRows },
    { data: cabRows },
    { data: ciLinks },
    { data: incLinks },
    { data: probLinks },
    { data: pirRow },
    { data: activityRows },
    { data: profileRows },
    { data: allCis },
    { data: allIncidents },
    { data: allProblems },
  ] = await Promise.all([
    supabase
      .from("change_risk_assessments")
      .select("*")
      .eq("change_id", changeId)
      .eq("organization_id", organizationId)
      .maybeSingle(),
    supabase
      .from("change_tasks")
      .select("*")
      .eq("change_id", changeId)
      .eq("organization_id", organizationId)
      .order("step_order", { ascending: true }),
    supabase
      .from("change_rollback_plans")
      .select("*")
      .eq("change_id", changeId)
      .eq("organization_id", organizationId)
      .maybeSingle(),
    supabase
      .from("change_approvals")
      .select("*")
      .eq("change_id", changeId)
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: true }),
    supabase
      .from("change_cab_meetings")
      .select("*")
      .eq("change_id", changeId)
      .eq("organization_id", organizationId)
      .order("meeting_date", { ascending: false }),
    supabase
      .from("change_cis")
      .select("id, ci_id")
      .eq("change_id", changeId)
      .eq("organization_id", organizationId),
    supabase
      .from("change_incidents")
      .select("id, incident_id")
      .eq("change_id", changeId)
      .eq("organization_id", organizationId),
    supabase
      .from("change_problems")
      .select("id, problem_id")
      .eq("change_id", changeId)
      .eq("organization_id", organizationId),
    supabase
      .from("change_pir_records")
      .select("*")
      .eq("change_id", changeId)
      .eq("organization_id", organizationId)
      .maybeSingle(),
    supabase
      .from("change_activities")
      .select("*")
      .eq("change_id", changeId)
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: true }),
    supabase.from("profiles").select("id, full_name, email"),
    supabase
      .from("configuration_items")
      .select("id, code, name, operational_status")
      .eq("organization_id", organizationId),
    supabase
      .from("incidents")
      .select("id, incident_number, title")
      .eq("organization_id", organizationId),
    supabase
      .from("problems")
      .select("id, problem_number, title")
      .eq("organization_id", organizationId),
  ]);

  const profileMap = new Map(
    (profileRows ?? []).map((p) => [
      p.id,
      p.full_name || p.email.split("@")[0],
    ])
  );
  const ciMap = new Map((allCis ?? []).map((x) => [x.id, x]));
  const incMap = new Map((allIncidents ?? []).map((x) => [x.id, x]));
  const probMap = new Map((allProblems ?? []).map((x) => [x.id, x]));

  return {
    change: {
      id: c.id,
      changeNumber: c.change_number,
      title: c.title,
      description: c.description,
      changeType: c.change_type,
      reason: c.reason,
      objective: c.objective,
      expectedBenefits: c.expected_benefits,
      consequencesIfNotDone: c.consequences_if_not_done,
      businessNeed: c.business_need,
      categoryName: c.category_name,
      affectedService: c.affected_service,
      environment: c.environment,
      priority: c.priority,
      urgency: c.urgency,
      riskLevel: c.risk_level,
      status: c.status,
      requesterUserId: c.requester_user_id,
      requesterName: c.requester_name,
      assignedUserId: c.assigned_user_id,
      assignedUserName: c.assigned_user_id
        ? profileMap.get(c.assigned_user_id) ?? "Responsável"
        : null,
      executorGroup: c.executor_group,
      plannedStartAt: c.planned_start_at,
      plannedEndAt: c.planned_end_at,
      actualStartAt: c.actual_start_at,
      actualEndAt: c.actual_end_at,
      hasScheduleConflict: c.has_schedule_conflict,
      holdReason: c.hold_reason,
      failureReason: c.failure_reason,
    },
    riskAssessment: riskRow
      ? {
          operationalImpact: riskRow.operational_impact,
          financialImpact: riskRow.financial_impact,
          securityImpact: riskRow.security_impact,
          availabilityImpact: riskRow.availability_impact,
          performanceImpact: riskRow.performance_impact,
          affectedCisCount: riskRow.affected_cis_count,
          dependentServicesCount: riskRow.dependent_services_count,
          affectedUsersEstimate: riskRow.affected_users_estimate,
          technicalComplexity: riskRow.technical_complexity,
          downtimeExpected: riskRow.downtime_expected,
          calculatedRisk: riskRow.calculated_risk,
          contributingFactors: Array.isArray(riskRow.contributing_factors)
            ? (riskRow.contributing_factors as string[])
            : [],
        }
      : null,
    tasks: (taskRows ?? []).map((t) => ({
      id: t.id,
      stepOrder: t.step_order,
      title: t.title,
      description: t.description,
      executorGroup: t.executor_group,
      estimatedMinutes: t.estimated_minutes,
      successCriteria: t.success_criteria,
      evidence: t.evidence,
      status: t.status as ChangeTaskStatus,
    })),
    rollbackPlan: rollbackRow
      ? {
          description: rollbackRow.description,
          triggerConditions: rollbackRow.trigger_conditions,
          procedures: rollbackRow.procedures,
          responsibleName: rollbackRow.responsible_name ?? "",
          estimatedMinutes: rollbackRow.estimated_minutes ?? 30,
          successCriteria: rollbackRow.success_criteria ?? "",
        }
      : null,
    approvals: (approvalRows ?? []).map((a) => ({
      id: a.id,
      approverRole: a.approver_role as ChangeApproverRole,
      approverName: a.approver_user_id
        ? profileMap.get(a.approver_user_id) ?? "Aprovador"
        : "Aguardando",
      decision: a.decision as ChangeApprovalDecision,
      comments: a.comments,
      decidedAt: a.decided_at,
    })),
    cabMeetings: (cabRows ?? []).map((m) => ({
      id: m.id,
      meetingDate: m.meeting_date,
      participants: m.participants,
      decisions: m.decisions,
      justifications: m.justifications,
    })),
    linkedCis: (ciLinks ?? [])
      .map((l) => ciMap.get(l.ci_id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    linkedIncidents: (incLinks ?? [])
      .map((l) => incMap.get(l.incident_id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    linkedProblems: (probLinks ?? [])
      .map((l) => probMap.get(l.problem_id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    pirRecord: pirRow
      ? {
          outcome: pirRow.outcome as ChangePirOutcome,
          objectivesAchieved: pirRow.objectives_achieved,
          planDeviations: pirRow.plan_deviations ?? "",
          rollbackNeeded: pirRow.rollback_needed,
          lessonsLearned: pirRow.lessons_learned ?? "",
          recommendations: pirRow.recommendations ?? "",
          reviewedAt: pirRow.reviewed_at,
        }
      : null,
    activities: (activityRows ?? []).map((a) => ({
      id: a.id,
      activityType: a.activity_type,
      body: a.body,
      authorName: a.author_id
        ? profileMap.get(a.author_id) ?? "Usuário"
        : "Sistema",
      createdAt: a.created_at,
    })),
  };
}
