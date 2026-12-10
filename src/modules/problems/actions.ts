"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import {
  CiCriticality,
  CiEnvironment,
  Database,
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
import { PROBLEM_TRANSITIONS } from "./constants";
import { calculateProblemPriority } from "./priority";

async function generateProblemNumber(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  orgId: string
): Promise<string> {
  const year = new Date().getFullYear();
  const { count } = await supabase
    .from("problems")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", orgId);

  const seq = ((count ?? 0) + 1).toString().padStart(4, "0");
  const suffix = Math.floor(Math.random() * 90 + 10);
  return `PRB-${year}-${seq}-${suffix}`;
}

export async function createProblemAction(input: {
  title: string;
  description: string;
  origin: ProblemOrigin;
  problemType: ProblemType;
  categoryId?: string;
  categoryName: string;
  subcategory?: string;
  affectedService?: string;
  serviceCriticality: CiCriticality;
  environment: CiEnvironment;
  impact: IncidentImpact;
  urgency: IncidentUrgency;
  manualPriority?: IncidentPriority;
  priorityJustification?: string;
  incidentIds: string[];
  ciIds: string[];
  assetId?: string;
  softwareProductId?: string;
  assignedUserId?: string;
  assignedGroup?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "problems:write")) {
    return { ok: false as const, error: "Sem permissão para criar problemas." };
  }

  const title = input.title.trim();
  const description = input.description.trim();
  if (!title || !description) {
    return { ok: false as const, error: "Informe título e descrição." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const computedPriority = calculateProblemPriority({
    impact: input.impact,
    urgency: input.urgency,
    relatedIncidentsCount: input.incidentIds.length,
    affectedCisCount: input.ciIds.length,
    serviceCriticality: input.serviceCriticality,
  });

  let finalPriority = computedPriority;
  let priorityOverridden = false;
  const priorityJustification = input.priorityJustification?.trim() || null;

  if (input.manualPriority && input.manualPriority !== computedPriority) {
    if (!hasPermission(ctx.activeOrganization.role, "problems:override_priority")) {
      return {
        ok: false as const,
        error: "Sem permissão para alterar prioridade manualmente.",
      };
    }
    if (!priorityJustification) {
      return {
        ok: false as const,
        error: "Informe a justificativa para exceção de prioridade.",
      };
    }
    finalPriority = input.manualPriority;
    priorityOverridden = true;
  }

  const problemNumber = await generateProblemNumber(supabase, orgId);

  const { data: created, error } = await supabase
    .from("problems")
    .insert({
      organization_id: orgId,
      problem_number: problemNumber,
      title,
      description,
      origin: input.origin,
      problem_type: input.problemType,
      category_id: input.categoryId || null,
      category_name: input.categoryName || "Outros",
      subcategory: input.subcategory?.trim() || null,
      affected_service: input.affectedService?.trim() || null,
      service_criticality: input.serviceCriticality,
      environment: input.environment,
      impact: input.impact,
      urgency: input.urgency,
      priority: finalPriority,
      priority_overridden: priorityOverridden,
      priority_justification: priorityJustification,
      status: "new",
      assigned_user_id: input.assignedUserId || null,
      assigned_group: input.assignedGroup?.trim() || null,
      asset_id: input.assetId || null,
      software_product_id: input.softwareProductId || null,
      created_by: ctx.user.id,
      updated_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    return {
      ok: false as const,
      error: error?.message ?? "Erro ao registrar problema.",
    };
  }

  if (input.incidentIds.length > 0) {
    await supabase.from("problem_incidents").insert(
      input.incidentIds.map((incidentId) => ({
        organization_id: orgId,
        problem_id: created.id,
        incident_id: incidentId,
        linked_by: ctx.user.id,
      }))
    );
  }

  if (input.ciIds.length > 0) {
    await supabase.from("problem_cis").insert(
      input.ciIds.map((ciId) => ({
        organization_id: orgId,
        problem_id: created.id,
        ci_id: ciId,
        linked_by: ctx.user.id,
      }))
    );
  }

  await supabase.from("problem_activities").insert({
    organization_id: orgId,
    problem_id: created.id,
    activity_type: "status_change",
    is_internal: true,
    body: `Problema ${problemNumber} registrado (${finalPriority}, ${input.incidentIds.length} incidente(s) associado(s)).`,
    author_id: ctx.user.id,
  });

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "PROBLEM_CREATED",
    entityType: "problem",
    entityId: created.id,
    description: `Problema ${problemNumber} "${title}" criado (${finalPriority}).`,
  });

  revalidatePath("/problems");
  return { ok: true as const, id: created.id, problemNumber };
}

export async function transitionProblemStatusAction(input: {
  problemId: string;
  targetStatus: ProblemStatus;
  resolutionSummary?: string;
  closureJustification?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "problems:write")) {
    return { ok: false as const, error: "Sem permissão para alterar status." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: prob } = await supabase
    .from("problems")
    .select("*")
    .eq("id", input.problemId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!prob) return { ok: false as const, error: "Problema não encontrado." };

  const allowed = PROBLEM_TRANSITIONS[prob.status] ?? [];
  if (!allowed.includes(input.targetStatus)) {
    return {
      ok: false as const,
      error: `Transição inválida de "${prob.status}" para "${input.targetStatus}".`,
    };
  }

  if (
    input.targetStatus === "closed" &&
    !hasPermission(ctx.activeOrganization.role, "problems:close")
  ) {
    return { ok: false as const, error: "Sem permissão para encerrar problemas." };
  }

  const resSummary =
    input.resolutionSummary?.trim() || prob.resolution_summary || "";
  const closeJust =
    input.closureJustification?.trim() || prob.closure_justification || "";

  if (input.targetStatus === "resolved" && !resSummary) {
    return {
      ok: false as const,
      error: "Informe o resumo da resolução definitiva para marcar como resolvido.",
    };
  }
  if (input.targetStatus === "closed" && (!resSummary || !closeJust)) {
    return {
      ok: false as const,
      error: "Informe resolução definitiva e justificativa de encerramento.",
    };
  }

  const nowIso = new Date().toISOString();
  const payload: Database["public"]["Tables"]["problems"]["Update"] = {
    status: input.targetStatus,
    updated_by: ctx.user.id,
  };

  if (input.targetStatus === "resolved") {
    payload.resolution_summary = resSummary;
    payload.resolved_by = ctx.user.id;
    payload.resolved_at = nowIso;
  }
  if (input.targetStatus === "closed") {
    payload.resolution_summary = resSummary;
    payload.closure_justification = closeJust;
    payload.closed_by = ctx.user.id;
    payload.closed_at = nowIso;
  }

  const { error } = await supabase
    .from("problems")
    .update(payload)
    .eq("id", prob.id)
    .eq("organization_id", orgId);

  if (error) return { ok: false as const, error: error.message };

  await supabase.from("problem_activities").insert({
    organization_id: orgId,
    problem_id: prob.id,
    activity_type: "status_change",
    is_internal: true,
    body: `Status alterado de "${prob.status}" para "${input.targetStatus}".`,
    author_id: ctx.user.id,
  });

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "PROBLEM_STATUS_CHANGED",
    entityType: "problem",
    entityId: prob.id,
    description: `Problema ${prob.problem_number}: ${prob.status} -> ${input.targetStatus}.`,
  });

  revalidatePath("/problems");
  revalidatePath(`/problems/${prob.id}`);
  return { ok: true as const };
}

export async function assignProblemAction(input: {
  problemId: string;
  assignedUserId?: string | null;
  assignedGroup?: string | null;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "problems:write")) {
    return { ok: false as const, error: "Sem permissão para atribuir problema." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("problems")
    .update({
      assigned_user_id: input.assignedUserId || null,
      assigned_group: input.assignedGroup?.trim() || null,
      updated_by: ctx.user.id,
    })
    .eq("id", input.problemId)
    .eq("organization_id", orgId);

  if (error) return { ok: false as const, error: error.message };

  await supabase.from("problem_activities").insert({
    organization_id: orgId,
    problem_id: input.problemId,
    activity_type: "assignment_change",
    is_internal: true,
    body: `Responsabilidade atualizada (Grupo: ${input.assignedGroup?.trim() || "—"}).`,
    author_id: ctx.user.id,
  });

  revalidatePath("/problems");
  revalidatePath(`/problems/${input.problemId}`);
  return { ok: true as const };
}

export async function linkProblemIncidentAction(
  problemId: string,
  incidentId: string
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "problems:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("problem_incidents").insert({
    organization_id: ctx.activeOrganization.id,
    problem_id: problemId,
    incident_id: incidentId,
    linked_by: ctx.user.id,
  });

  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/problems");
  revalidatePath(`/problems/${problemId}`);
  return { ok: true as const };
}

export async function unlinkProblemIncidentAction(
  problemId: string,
  linkId: string
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "problems:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("problem_incidents")
    .delete()
    .eq("id", linkId)
    .eq("organization_id", ctx.activeOrganization.id);

  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/problems");
  revalidatePath(`/problems/${problemId}`);
  return { ok: true as const };
}

export async function linkProblemCiAction(problemId: string, ciId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "problems:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("problem_cis").insert({
    organization_id: ctx.activeOrganization.id,
    problem_id: problemId,
    ci_id: ciId,
    linked_by: ctx.user.id,
  });

  if (error) return { ok: false as const, error: error.message };

  revalidatePath(`/problems/${problemId}`);
  return { ok: true as const };
}

export async function upsertProblemRcaAction(input: {
  problemId: string;
  rootCauseStatus: RootCauseStatus;
  symptoms?: string;
  observedProblem?: string;
  probableCause?: string;
  confirmedRootCause?: string;
  evidenceSummary?: string;
  hypotheses?: string;
  testsPerformed?: string;
  testResults?: string;
  contributingFactors?: string;
  technicalImpact?: string;
  operationalImpact?: string;
  conclusions?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "problems:write")) {
    return { ok: false as const, error: "Sem permissão para salvar RCA." };
  }

  if (
    input.rootCauseStatus === "confirmed" &&
    !input.confirmedRootCause?.trim()
  ) {
    return {
      ok: false as const,
      error: "Para marcar como causa confirmada, descreva a causa-raiz identificada.",
    };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("problem_rca_records").upsert(
    {
      organization_id: orgId,
      problem_id: input.problemId,
      root_cause_status: input.rootCauseStatus,
      symptoms: input.symptoms?.trim() || null,
      observed_problem: input.observedProblem?.trim() || null,
      probable_cause: input.probableCause?.trim() || null,
      confirmed_root_cause: input.confirmedRootCause?.trim() || null,
      evidence_summary: input.evidenceSummary?.trim() || null,
      hypotheses: input.hypotheses?.trim() || null,
      tests_performed: input.testsPerformed?.trim() || null,
      test_results: input.testResults?.trim() || null,
      contributing_factors: input.contributingFactors?.trim() || null,
      technical_impact: input.technicalImpact?.trim() || null,
      operational_impact: input.operationalImpact?.trim() || null,
      conclusions: input.conclusions?.trim() || null,
      updated_by: ctx.user.id,
    },
    { onConflict: "problem_id" }
  );

  if (error) return { ok: false as const, error: error.message };

  await supabase.from("problem_activities").insert({
    organization_id: orgId,
    problem_id: input.problemId,
    activity_type: "investigation_update",
    is_internal: true,
    body: `Análise de Causa-Raiz (RCA) atualizada (situação: ${input.rootCauseStatus}).`,
    author_id: ctx.user.id,
  });

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "PROBLEM_RCA_UPDATED",
    entityType: "problem",
    entityId: input.problemId,
    description: `RCA atualizada (${input.rootCauseStatus}).`,
  });

  revalidatePath(`/problems/${input.problemId}`);
  return { ok: true as const };
}

export async function addProblemRcaItemAction(input: {
  problemId: string;
  method: RcaMethod;
  category?: string;
  promptOrStep: string;
  answerOrFinding: string;
  conclusion?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "problems:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("problem_rca_items").insert({
    organization_id: ctx.activeOrganization.id,
    problem_id: input.problemId,
    method: input.method,
    category: input.category?.trim() || null,
    prompt_or_step: input.promptOrStep.trim(),
    answer_or_finding: input.answerOrFinding.trim(),
    conclusion: input.conclusion?.trim() || null,
    created_by: ctx.user.id,
  });

  if (error) return { ok: false as const, error: error.message };

  revalidatePath(`/problems/${input.problemId}`);
  return { ok: true as const };
}

export async function createKnownErrorAction(input: {
  problemId: string;
  title: string;
  description: string;
  knownSymptoms: string;
  identifiedCause?: string;
  workaround: string;
  limitations?: string;
  risks?: string;
  operationalInstructions?: string;
  publishImmediately?: boolean;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "problems:write")) {
    return { ok: false as const, error: "Sem permissão para criar erro conhecido." };
  }

  const canPublish = hasPermission(
    ctx.activeOrganization.role,
    "problems:approve_kedb"
  );
  const status: KnownErrorStatus =
    input.publishImmediately && canPublish ? "published" : "draft";

  const keNumber = `KE-${new Date().getFullYear()}-${Date.now()
    .toString(36)
    .toUpperCase()
    .slice(-5)}`;

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("known_errors").insert({
    organization_id: orgId,
    problem_id: input.problemId,
    ke_number: keNumber,
    title: input.title.trim(),
    description: input.description.trim(),
    known_symptoms: input.knownSymptoms.trim(),
    identified_cause: input.identifiedCause?.trim() || null,
    workaround: input.workaround.trim(),
    limitations: input.limitations?.trim() || null,
    risks: input.risks?.trim() || null,
    operational_instructions: input.operationalInstructions?.trim() || null,
    status,
    owner_user_id: ctx.user.id,
    approved_by: status === "published" ? ctx.user.id : null,
    approved_at: status === "published" ? new Date().toISOString() : null,
    created_by: ctx.user.id,
  });

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "KNOWN_ERROR_CREATED",
    entityType: "known_error",
    entityId: input.problemId,
    description: `Erro Conhecido ${keNumber} "${input.title}" criado (${status}).`,
  });

  revalidatePath("/problems");
  revalidatePath(`/problems/${input.problemId}`);
  return { ok: true as const, keNumber };
}

export async function updateKnownErrorStatusAction(
  knownErrorId: string,
  problemId: string,
  status: KnownErrorStatus
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "problems:approve_kedb")) {
    return { ok: false as const, error: "Sem permissão para publicar/alterar KEDB." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("known_errors")
    .update({
      status,
      approved_by: status === "published" ? ctx.user.id : null,
      approved_at: status === "published" ? new Date().toISOString() : null,
    })
    .eq("id", knownErrorId)
    .eq("organization_id", ctx.activeOrganization.id);

  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/problems");
  revalidatePath(`/problems/${problemId}`);
  return { ok: true as const };
}

export async function createProblemActionItemAction(input: {
  problemId: string;
  title: string;
  description?: string;
  assignedUserId?: string;
  assignedGroup?: string;
  dueDate?: string;
  priority: IncidentPriority;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "problems:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("problem_actions").insert({
    organization_id: orgId,
    problem_id: input.problemId,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    assigned_user_id: input.assignedUserId || null,
    assigned_group: input.assignedGroup?.trim() || null,
    start_date: new Date().toISOString().slice(0, 10),
    due_date: input.dueDate?.trim() || null,
    priority: input.priority,
    status: "pending",
    created_by: ctx.user.id,
  });

  if (error) return { ok: false as const, error: error.message };

  await supabase.from("problem_activities").insert({
    organization_id: orgId,
    problem_id: input.problemId,
    activity_type: "action_update",
    is_internal: true,
    body: `Ação adicionada ao plano: "${input.title.trim()}".`,
    author_id: ctx.user.id,
  });

  revalidatePath(`/problems/${input.problemId}`);
  return { ok: true as const };
}

export async function updateProblemActionStatusAction(input: {
  actionId: string;
  problemId: string;
  status: ProblemActionStatus;
  result?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "problems:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("problem_actions")
    .update({
      status: input.status,
      result: input.result?.trim() || null,
    })
    .eq("id", input.actionId)
    .eq("organization_id", ctx.activeOrganization.id);

  if (error) return { ok: false as const, error: error.message };

  revalidatePath(`/problems/${input.problemId}`);
  return { ok: true as const };
}

export async function addProblemActivityAction(input: {
  problemId: string;
  activityType: Extract<
    ProblemActivityType,
    "internal_note" | "technical_note" | "evidence"
  >;
  body: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "problems:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const body = input.body.trim();
  if (!body) return { ok: false as const, error: "Informe o texto." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("problem_activities").insert({
    organization_id: ctx.activeOrganization.id,
    problem_id: input.problemId,
    activity_type: input.activityType,
    is_internal: true,
    body,
    author_id: ctx.user.id,
  });

  if (error) return { ok: false as const, error: error.message };

  revalidatePath(`/problems/${input.problemId}`);
  return { ok: true as const };
}
