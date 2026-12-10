import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  CiCriticality,
  CiEnvironment,
  IncidentImpact,
  IncidentPriority,
  IncidentUrgency,
  KnownErrorStatus,
  ProblemActionStatus,
  ProblemActivityType,
  ProblemOrigin,
  ProblemStatus,
  ProblemType,
  RcaMethod,
  RootCauseStatus,
} from "@/types/database";

export interface ProblemCategoryRow {
  id: string;
  slug: string;
  name: string;
}

export interface ProblemListRow {
  id: string;
  problemNumber: string;
  title: string;
  description: string;
  openedAt: string;
  updatedAt: string;
  origin: ProblemOrigin;
  problemType: ProblemType;
  categoryId: string | null;
  categoryName: string;
  subcategory: string | null;
  affectedService: string | null;
  serviceCriticality: CiCriticality;
  environment: CiEnvironment;
  impact: IncidentImpact;
  urgency: IncidentUrgency;
  priority: IncidentPriority;
  priorityOverridden: boolean;
  status: ProblemStatus;
  assignedUserId: string | null;
  assignedUserName: string | null;
  assignedGroup: string | null;
  relatedIncidentsCount: number;
  affectedCisCount: number;
  overdueActionsCount: number;
  hasKnownError: boolean;
}

export interface KnownErrorRow {
  id: string;
  problemId: string;
  problemNumber: string;
  keNumber: string;
  title: string;
  description: string;
  knownSymptoms: string;
  identifiedCause: string | null;
  workaround: string;
  limitations: string | null;
  risks: string | null;
  operationalInstructions: string | null;
  status: KnownErrorStatus;
  createdAt: string;
}

export interface ProblemDashboardMetrics {
  total: number;
  openCount: number;
  inInvestigationCount: number;
  rootCauseIdentifiedCount: number;
  knownErrorsCount: number;
  workaroundAvailableCount: number;
  resolutionInProgressCount: number;
  resolvedCount: number;
  criticalCount: number;
  unassignedCount: number;
  overdueActionsProblemsCount: number;
  totalRelatedIncidents: number;
  byPriority: Array<{ key: IncidentPriority; count: number }>;
  byStatus: Array<{ key: ProblemStatus; count: number }>;
  byCategory: Array<{ name: string; count: number }>;
  byService: Array<{ name: string; count: number }>;
}

export async function listProblemsData(organizationId: string) {
  const supabase = await createSupabaseServerClient();

  const [
    { data: probRows },
    { data: catRows },
    { data: linkIncRows },
    { data: linkCiRows },
    { data: keRows },
    { data: actionRows },
    { data: profileRows },
  ] = await Promise.all([
    supabase
      .from("problems")
      .select("*")
      .eq("organization_id", organizationId)
      .order("opened_at", { ascending: false }),
    supabase
      .from("problem_categories")
      .select("id, slug, name")
      .or(`organization_id.is.null,organization_id.eq.${organizationId}`)
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("problem_incidents")
      .select("problem_id, incident_id")
      .eq("organization_id", organizationId),
    supabase
      .from("problem_cis")
      .select("problem_id, ci_id")
      .eq("organization_id", organizationId),
    supabase
      .from("known_errors")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("problem_actions")
      .select("problem_id, due_date, status")
      .eq("organization_id", organizationId),
    supabase.from("profiles").select("id, full_name, email"),
  ]);

  const profileMap = new Map(
    (profileRows ?? []).map((p) => [
      p.id,
      p.full_name || p.email.split("@")[0],
    ])
  );

  const incCountByProb = new Map<string, number>();
  for (const r of linkIncRows ?? []) {
    incCountByProb.set(r.problem_id, (incCountByProb.get(r.problem_id) ?? 0) + 1);
  }

  const ciCountByProb = new Map<string, number>();
  for (const r of linkCiRows ?? []) {
    ciCountByProb.set(r.problem_id, (ciCountByProb.get(r.problem_id) ?? 0) + 1);
  }

  const keProbs = new Set((keRows ?? []).map((k) => k.problem_id));
  const todayStr = new Date().toISOString().slice(0, 10);
  const overdueByProb = new Map<string, number>();
  for (const a of actionRows ?? []) {
    if (
      a.due_date &&
      a.due_date < todayStr &&
      !["completed", "cancelled"].includes(a.status)
    ) {
      overdueByProb.set(a.problem_id, (overdueByProb.get(a.problem_id) ?? 0) + 1);
    }
  }

  const problems: ProblemListRow[] = (probRows ?? []).map((p) => ({
    id: p.id,
    problemNumber: p.problem_number,
    title: p.title,
    description: p.description,
    openedAt: p.opened_at,
    updatedAt: p.updated_at,
    origin: p.origin,
    problemType: p.problem_type,
    categoryId: p.category_id,
    categoryName: p.category_name,
    subcategory: p.subcategory,
    affectedService: p.affected_service,
    serviceCriticality: p.service_criticality,
    environment: p.environment,
    impact: p.impact,
    urgency: p.urgency,
    priority: p.priority,
    priorityOverridden: p.priority_overridden,
    status: p.status,
    assignedUserId: p.assigned_user_id,
    assignedUserName: p.assigned_user_id
      ? profileMap.get(p.assigned_user_id) ?? "Responsável"
      : null,
    assignedGroup: p.assigned_group,
    relatedIncidentsCount: incCountByProb.get(p.id) ?? 0,
    affectedCisCount: ciCountByProb.get(p.id) ?? 0,
    overdueActionsCount: overdueByProb.get(p.id) ?? 0,
    hasKnownError: keProbs.has(p.id),
  }));

  const probNumberMap = new Map(
    problems.map((p) => [p.id, p.problemNumber])
  );

  const knownErrors: KnownErrorRow[] = (keRows ?? []).map((k) => ({
    id: k.id,
    problemId: k.problem_id,
    problemNumber: probNumberMap.get(k.problem_id) ?? "PRB",
    keNumber: k.ke_number,
    title: k.title,
    description: k.description,
    knownSymptoms: k.known_symptoms,
    identifiedCause: k.identified_cause,
    workaround: k.workaround,
    limitations: k.limitations,
    risks: k.risks,
    operationalInstructions: k.operational_instructions,
    status: k.status,
    createdAt: k.created_at,
  }));

  const categories: ProblemCategoryRow[] = (catRows ?? []).map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
  }));

  const prioMap = new Map<IncidentPriority, number>([
    ["P1", 0],
    ["P2", 0],
    ["P3", 0],
    ["P4", 0],
  ]);
  const statusMap = new Map<ProblemStatus, number>();
  const catMap = new Map<string, number>();
  const svcMap = new Map<string, number>();

  for (const p of problems) {
    prioMap.set(p.priority, (prioMap.get(p.priority) ?? 0) + 1);
    statusMap.set(p.status, (statusMap.get(p.status) ?? 0) + 1);
    catMap.set(p.categoryName, (catMap.get(p.categoryName) ?? 0) + 1);
    if (p.affectedService) {
      svcMap.set(p.affectedService, (svcMap.get(p.affectedService) ?? 0) + 1);
    }
  }

  const metrics: ProblemDashboardMetrics = {
    total: problems.length,
    openCount: problems.filter(
      (p) => !["resolved", "closed", "cancelled"].includes(p.status)
    ).length,
    inInvestigationCount: problems.filter((p) => p.status === "investigation").length,
    rootCauseIdentifiedCount: problems.filter(
      (p) => p.status === "root_cause_identified"
    ).length,
    knownErrorsCount: knownErrors.filter((k) => k.status === "published").length,
    workaroundAvailableCount: problems.filter(
      (p) => p.status === "workaround_available"
    ).length,
    resolutionInProgressCount: problems.filter(
      (p) => p.status === "resolution_in_progress"
    ).length,
    resolvedCount: problems.filter((p) => p.status === "resolved").length,
    criticalCount: problems.filter(
      (p) => p.priority === "P1" && !["closed", "cancelled"].includes(p.status)
    ).length,
    unassignedCount: problems.filter(
      (p) =>
        !p.assignedUserId &&
        !p.assignedGroup &&
        !["resolved", "closed", "cancelled"].includes(p.status)
    ).length,
    overdueActionsProblemsCount: problems.filter(
      (p) => p.overdueActionsCount > 0
    ).length,
    totalRelatedIncidents: (linkIncRows ?? []).length,
    byPriority: Array.from(prioMap.entries()).map(([key, count]) => ({
      key,
      count,
    })),
    byStatus: Array.from(statusMap.entries()).map(([key, count]) => ({
      key,
      count,
    })),
    byCategory: Array.from(catMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    byService: Array.from(svcMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
  };

  return {
    problems,
    knownErrors,
    categories,
    metrics,
  };
}

export async function getProblemDetail(
  organizationId: string,
  problemId: string,
  includeInternal: boolean
) {
  const supabase = await createSupabaseServerClient();

  const { data: p } = await supabase
    .from("problems")
    .select("*")
    .eq("id", problemId)
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (!p) return null;

  let actQuery = supabase
    .from("problem_activities")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("problem_id", problemId)
    .order("created_at", { ascending: true });
  if (!includeInternal) {
    actQuery = actQuery.eq("is_internal", false);
  }

  const [
    { data: incLinks },
    { data: ciLinks },
    { data: rcaRecord },
    { data: rcaItems },
    { data: keRows },
    { data: actionRows },
    { data: activityRows },
    { data: profileRows },
    { data: allIncidents },
    { data: allCis },
  ] = await Promise.all([
    supabase
      .from("problem_incidents")
      .select("id, incident_id, notes, created_at")
      .eq("organization_id", organizationId)
      .eq("problem_id", problemId),
    supabase
      .from("problem_cis")
      .select("id, ci_id, created_at")
      .eq("organization_id", organizationId)
      .eq("problem_id", problemId),
    supabase
      .from("problem_rca_records")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("problem_id", problemId)
      .maybeSingle(),
    supabase
      .from("problem_rca_items")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("problem_id", problemId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("known_errors")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("problem_id", problemId)
      .order("created_at", { ascending: false }),
    supabase
      .from("problem_actions")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("problem_id", problemId)
      .order("created_at", { ascending: true }),
    actQuery,
    supabase.from("profiles").select("id, full_name, email"),
    supabase
      .from("incidents")
      .select("id, incident_number, title, status, priority, opened_at, ci_id")
      .eq("organization_id", organizationId)
      .order("opened_at", { ascending: false }),
    supabase
      .from("configuration_items")
      .select("id, code, name, operational_status, environment")
      .eq("organization_id", organizationId)
      .neq("lifecycle_status", "archived"),
  ]);

  const profileMap = new Map(
    (profileRows ?? []).map((pr) => [
      pr.id,
      pr.full_name || pr.email.split("@")[0],
    ])
  );
  const incMap = new Map((allIncidents ?? []).map((i) => [i.id, i]));
  const ciMap = new Map((allCis ?? []).map((c) => [c.id, c]));

  const linkedIncidents = (incLinks ?? [])
    .map((l) => {
      const inc = incMap.get(l.incident_id);
      if (!inc) return null;
      return {
        linkId: l.id,
        incidentId: inc.id,
        incidentNumber: inc.incident_number,
        title: inc.title,
        status: inc.status,
        priority: inc.priority,
        openedAt: inc.opened_at,
        notes: l.notes,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const linkedCis = (ciLinks ?? [])
    .map((l) => {
      const ci = ciMap.get(l.ci_id);
      if (!ci) return null;
      return {
        linkId: l.id,
        ciId: ci.id,
        code: ci.code,
        name: ci.name,
        operationalStatus: ci.operational_status,
        environment: ci.environment,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  return {
    problem: {
      id: p.id,
      problemNumber: p.problem_number,
      title: p.title,
      description: p.description,
      openedAt: p.opened_at,
      origin: p.origin,
      problemType: p.problem_type,
      categoryName: p.category_name,
      subcategory: p.subcategory,
      affectedService: p.affected_service,
      serviceCriticality: p.service_criticality,
      environment: p.environment,
      impact: p.impact,
      urgency: p.urgency,
      priority: p.priority,
      status: p.status,
      assignedUserId: p.assigned_user_id,
      assignedUserName: p.assigned_user_id
        ? profileMap.get(p.assigned_user_id) ?? "Responsável"
        : null,
      assignedGroup: p.assigned_group,
      resolutionSummary: p.resolution_summary,
      closureJustification: p.closure_justification,
    },
    linkedIncidents,
    linkedCis,
    rcaRecord: rcaRecord
      ? {
          rootCauseStatus: rcaRecord.root_cause_status as RootCauseStatus,
          symptoms: rcaRecord.symptoms ?? "",
          observedProblem: rcaRecord.observed_problem ?? "",
          probableCause: rcaRecord.probable_cause ?? "",
          confirmedRootCause: rcaRecord.confirmed_root_cause ?? "",
          evidenceSummary: rcaRecord.evidence_summary ?? "",
          hypotheses: rcaRecord.hypotheses ?? "",
          testsPerformed: rcaRecord.tests_performed ?? "",
          testResults: rcaRecord.test_results ?? "",
          contributingFactors: rcaRecord.contributing_factors ?? "",
          technicalImpact: rcaRecord.technical_impact ?? "",
          operationalImpact: rcaRecord.operational_impact ?? "",
          conclusions: rcaRecord.conclusions ?? "",
        }
      : null,
    rcaItems: (rcaItems ?? []).map((it) => ({
      id: it.id,
      method: it.method as RcaMethod,
      category: it.category,
      promptOrStep: it.prompt_or_step,
      answerOrFinding: it.answer_or_finding,
      conclusion: it.conclusion,
    })),
    knownErrors: (keRows ?? []).map((k) => ({
      id: k.id,
      keNumber: k.ke_number,
      title: k.title,
      description: k.description,
      knownSymptoms: k.known_symptoms,
      identifiedCause: k.identified_cause,
      workaround: k.workaround,
      limitations: k.limitations,
      risks: k.risks,
      operationalInstructions: k.operational_instructions,
      status: k.status as KnownErrorStatus,
      createdAt: k.created_at,
    })),
    actions: (actionRows ?? []).map((a) => ({
      id: a.id,
      title: a.title,
      description: a.description,
      assignedUserName: a.assigned_user_id
        ? profileMap.get(a.assigned_user_id) ?? "—"
        : "—",
      assignedGroup: a.assigned_group,
      dueDate: a.due_date,
      priority: a.priority as IncidentPriority,
      status: a.status as ProblemActionStatus,
      result: a.result,
      evidence: a.evidence,
    })),
    activities: (activityRows ?? []).map((a) => ({
      id: a.id,
      activityType: a.activity_type as ProblemActivityType,
      isInternal: a.is_internal,
      body: a.body,
      authorName: a.author_id
        ? profileMap.get(a.author_id) ?? "Usuário"
        : "Sistema",
      createdAt: a.created_at,
    })),
    availableIncidents: (allIncidents ?? []).map((i) => ({
      id: i.id,
      label: `${i.incident_number} — ${i.title}`,
    })),
    availableCis: (allCis ?? []).map((c) => ({
      id: c.id,
      label: `${c.code} — ${c.name}`,
    })),
  };
}
