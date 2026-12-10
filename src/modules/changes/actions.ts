"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import {
  ChangeApprovalDecision,
  ChangeApproverRole,
  ChangePirOutcome,
  ChangeRiskLevel,
  ChangeStatus,
  ChangeTaskStatus,
  ChangeType,
  CiEnvironment,
  Database,
  IncidentImpact,
  IncidentPriority,
  IncidentUrgency,
} from "@/types/database";
import { CHANGE_TRANSITIONS } from "./constants";
import { calculateChangeRisk, detectScheduleOverlap } from "./risk-conflict";

async function generateChangeNumber(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  orgId: string
): Promise<string> {
  const year = new Date().getFullYear();
  const { count } = await supabase
    .from("changes")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", orgId);

  const seq = ((count ?? 0) + 1).toString().padStart(4, "0");
  const suffix = Math.floor(Math.random() * 90 + 10);
  return `CHG-${year}-${seq}-${suffix}`;
}

export async function createChangeAction(input: {
  title: string;
  description: string;
  changeType: ChangeType;
  templateId?: string;
  reason: string;
  objective?: string;
  expectedBenefits?: string;
  consequencesIfNotDone?: string;
  businessNeed?: string;
  categoryId?: string;
  categoryName: string;
  affectedService?: string;
  environment: CiEnvironment;
  priority: IncidentPriority;
  urgency: IncidentUrgency;
  executorGroup?: string;
  assignedUserId?: string;
  plannedStartAt?: string;
  plannedEndAt?: string;
  ciIds: string[];
  incidentIds: string[];
  problemIds: string[];
  assetId?: string;
  softwareProductId?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "changes:write")) {
    return { ok: false as const, error: "Sem permissão para criar mudanças." };
  }

  const title = input.title.trim();
  const description = input.description.trim();
  const reason = input.reason.trim();
  if (!title || !description || !reason) {
    return {
      ok: false as const,
      error: "Informe título, descrição e motivo/justificativa da mudança.",
    };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const changeNumber = await generateChangeNumber(supabase, orgId);
  const initialRisk: ChangeRiskLevel =
    input.changeType === "standard"
      ? "low"
      : input.changeType === "emergency"
      ? "high"
      : "medium";

  // Verificar conflito de agenda
  let hasConflict = false;
  if (input.plannedStartAt && input.plannedEndAt) {
    const { data: otherChanges } = await supabase
      .from("changes")
      .select("id, environment, affected_service, planned_start_at, planned_end_at")
      .eq("organization_id", orgId)
      .not("status", "in", "(completed,rejected,cancelled,failed)");

    hasConflict = (otherChanges ?? []).some(
      (o) =>
        (o.environment === input.environment ||
          (input.affectedService && o.affected_service === input.affectedService)) &&
        detectScheduleOverlap(
          input.plannedStartAt ?? null,
          input.plannedEndAt ?? null,
          o.planned_start_at,
          o.planned_end_at
        )
    );
  }

  const { data: created, error } = await supabase
    .from("changes")
    .insert({
      organization_id: orgId,
      change_number: changeNumber,
      title,
      description,
      change_type: input.changeType,
      template_id: input.templateId || null,
      reason,
      objective: input.objective?.trim() || null,
      expected_benefits: input.expectedBenefits?.trim() || null,
      consequences_if_not_done: input.consequencesIfNotDone?.trim() || null,
      business_need: input.businessNeed?.trim() || null,
      category_id: input.categoryId || null,
      category_name: input.categoryName || "Configuração",
      affected_service: input.affectedService?.trim() || null,
      environment: input.environment,
      priority: input.priority,
      urgency: input.urgency,
      risk_level: initialRisk,
      requester_user_id: ctx.user.id,
      requester_name: ctx.user.fullName,
      assigned_user_id: input.assignedUserId || null,
      executor_group: input.executorGroup?.trim() || null,
      planned_start_at: input.plannedStartAt || null,
      planned_end_at: input.plannedEndAt || null,
      has_schedule_conflict: hasConflict,
      status: "draft",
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
      error: error?.message ?? "Erro ao registrar mudança.",
    };
  }

  if (input.ciIds.length > 0) {
    await supabase.from("change_cis").insert(
      input.ciIds.map((ciId) => ({
        organization_id: orgId,
        change_id: created.id,
        ci_id: ciId,
      }))
    );
  }
  if (input.incidentIds.length > 0) {
    await supabase.from("change_incidents").insert(
      input.incidentIds.map((incidentId) => ({
        organization_id: orgId,
        change_id: created.id,
        incident_id: incidentId,
      }))
    );
  }
  if (input.problemIds.length > 0) {
    await supabase.from("change_problems").insert(
      input.problemIds.map((problemId) => ({
        organization_id: orgId,
        change_id: created.id,
        problem_id: problemId,
      }))
    );
  }

  // Criar fila inicial de aprovadores para mudanças normais/emergenciais
  if (input.changeType !== "standard") {
    const roles: ChangeApproverRole[] =
      input.changeType === "emergency"
        ? ["change_manager", "cab"]
        : ["manager", "technical_owner"];
    await supabase.from("change_approvals").insert(
      roles.map((role) => ({
        organization_id: orgId,
        change_id: created.id,
        approver_role: role,
        decision: "pending",
      }))
    );
  }

  await supabase.from("change_activities").insert({
    organization_id: orgId,
    change_id: created.id,
    activity_type: "created",
    body: `Mudança ${changeNumber} (${input.changeType}) criada em rascunho.${
      hasConflict ? " Alerta: possível conflito de agenda detectado." : ""
    }`,
    author_id: ctx.user.id,
  });

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "CHANGE_CREATED",
    entityType: "change",
    entityId: created.id,
    description: `Mudança ${changeNumber} "${title}" criada.`,
  });

  revalidatePath("/changes");
  return { ok: true as const, id: created.id, changeNumber };
}

export async function saveChangeRiskAction(input: {
  changeId: string;
  operationalImpact: IncidentImpact;
  financialImpact: IncidentImpact;
  securityImpact: IncidentImpact;
  availabilityImpact: IncidentImpact;
  performanceImpact: IncidentImpact;
  affectedCisCount: number;
  dependentServicesCount: number;
  affectedUsersEstimate: number;
  technicalComplexity: IncidentImpact;
  downtimeExpected: boolean;
  manualRisk?: ChangeRiskLevel;
  riskJustification?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "changes:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const calc = calculateChangeRisk(input);
  let finalRisk = calc.riskLevel;
  let overridden = false;
  if (input.manualRisk && input.manualRisk !== calc.riskLevel) {
    if (!hasPermission(ctx.activeOrganization.role, "changes:override_risk")) {
      return { ok: false as const, error: "Sem permissão para ajustar risco manualmente." };
    }
    if (!input.riskJustification?.trim()) {
      return { ok: false as const, error: "Informe justificativa para ajuste de risco." };
    }
    finalRisk = input.manualRisk;
    overridden = true;
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  await supabase.from("change_risk_assessments").upsert(
    {
      organization_id: orgId,
      change_id: input.changeId,
      operational_impact: input.operationalImpact,
      financial_impact: input.financialImpact,
      security_impact: input.securityImpact,
      availability_impact: input.availabilityImpact,
      performance_impact: input.performanceImpact,
      affected_cis_count: input.affectedCisCount,
      dependent_services_count: input.dependentServicesCount,
      affected_users_estimate: input.affectedUsersEstimate,
      technical_complexity: input.technicalComplexity,
      downtime_expected: input.downtimeExpected,
      calculated_risk: calc.riskLevel,
      contributing_factors: calc.factors,
      assessed_by: ctx.user.id,
    },
    { onConflict: "change_id" }
  );

  await supabase
    .from("changes")
    .update({
      risk_level: finalRisk,
      risk_overridden: overridden,
      risk_justification: input.riskJustification?.trim() || null,
      updated_by: ctx.user.id,
    })
    .eq("id", input.changeId)
    .eq("organization_id", orgId);

  await supabase.from("change_activities").insert({
    organization_id: orgId,
    change_id: input.changeId,
    activity_type: "risk_assessment",
    body: `Avaliação de risco atualizada: ${finalRisk} (${calc.factors.join(", ")}).`,
    author_id: ctx.user.id,
  });

  revalidatePath(`/changes/${input.changeId}`);
  revalidatePath("/changes");
  return { ok: true as const, riskLevel: finalRisk };
}

export async function addChangeTaskAction(input: {
  changeId: string;
  title: string;
  description?: string;
  executorGroup?: string;
  estimatedMinutes: number;
  successCriteria?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "changes:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const supabase = await createSupabaseServerClient();
  const { count } = await supabase
    .from("change_tasks")
    .select("id", { count: "exact", head: true })
    .eq("change_id", input.changeId)
    .eq("organization_id", ctx.activeOrganization.id);

  const { error } = await supabase.from("change_tasks").insert({
    organization_id: ctx.activeOrganization.id,
    change_id: input.changeId,
    step_order: (count ?? 0) + 1,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    executor_group: input.executorGroup?.trim() || null,
    estimated_minutes: Math.max(1, input.estimatedMinutes),
    success_criteria: input.successCriteria?.trim() || null,
    status: "pending",
  });

  if (error) return { ok: false as const, error: error.message };

  revalidatePath(`/changes/${input.changeId}`);
  return { ok: true as const };
}

export async function updateChangeTaskStatusAction(
  taskId: string,
  changeId: string,
  status: ChangeTaskStatus,
  evidence?: string
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "changes:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("change_tasks")
    .update({ status, evidence: evidence?.trim() || null })
    .eq("id", taskId)
    .eq("organization_id", ctx.activeOrganization.id);

  if (error) return { ok: false as const, error: error.message };

  revalidatePath(`/changes/${changeId}`);
  return { ok: true as const };
}

export async function saveRollbackPlanAction(input: {
  changeId: string;
  description: string;
  triggerConditions: string;
  procedures: string;
  responsibleName?: string;
  estimatedMinutes?: number;
  successCriteria?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "changes:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("change_rollback_plans").upsert(
    {
      organization_id: orgId,
      change_id: input.changeId,
      description: input.description.trim(),
      trigger_conditions: input.triggerConditions.trim(),
      procedures: input.procedures.trim(),
      responsible_name: input.responsibleName?.trim() || null,
      estimated_minutes: input.estimatedMinutes ?? 30,
      success_criteria: input.successCriteria?.trim() || null,
      updated_by: ctx.user.id,
    },
    { onConflict: "change_id" }
  );

  if (error) return { ok: false as const, error: error.message };

  await supabase.from("change_activities").insert({
    organization_id: orgId,
    change_id: input.changeId,
    activity_type: "rollback_plan",
    body: "Plano de rollback atualizado.",
    author_id: ctx.user.id,
  });

  revalidatePath(`/changes/${input.changeId}`);
  return { ok: true as const };
}

export async function decideChangeApprovalAction(input: {
  approvalId: string;
  changeId: string;
  decision: Exclude<ChangeApprovalDecision, "pending">;
  comments?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "changes:approve")) {
    return { ok: false as const, error: "Sem permissão para aprovar mudanças." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: chg } = await supabase
    .from("changes")
    .select("id, requester_user_id, created_by, risk_level, change_number")
    .eq("id", input.changeId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!chg) return { ok: false as const, error: "Mudança não encontrada." };

  // Impedir autoaprovação pelo solicitante/autor
  if (
    input.decision === "approved" &&
    (chg.requester_user_id === ctx.user.id || chg.created_by === ctx.user.id)
  ) {
    return {
      ok: false as const,
      error: "O solicitante não pode aprovar a própria mudança (regra de segregação de funções).",
    };
  }

  // Exigir plano de rollback antes de aprovar mudanças de risco alto/crítico
  if (
    input.decision === "approved" &&
    ["high", "critical"].includes(chg.risk_level)
  ) {
    const { data: rb } = await supabase
      .from("change_rollback_plans")
      .select("id")
      .eq("change_id", chg.id)
      .maybeSingle();

    if (!rb) {
      return {
        ok: false as const,
        error: "Mudanças de risco Alto ou Crítico exigem plano de rollback antes da aprovação.",
      };
    }
  }

  const { error } = await supabase
    .from("change_approvals")
    .update({
      approver_user_id: ctx.user.id,
      decision: input.decision,
      comments: input.comments?.trim() || null,
      decided_at: new Date().toISOString(),
    })
    .eq("id", input.approvalId)
    .eq("organization_id", orgId);

  if (error) return { ok: false as const, error: error.message };

  await supabase.from("change_activities").insert({
    organization_id: orgId,
    change_id: chg.id,
    activity_type: "approval",
    body: `Decisão de aprovação registrada: ${input.decision}.${
      input.comments?.trim() ? ` Comentário: ${input.comments.trim()}` : ""
    }`,
    author_id: ctx.user.id,
  });

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "CHANGE_APPROVAL_DECIDED",
    entityType: "change",
    entityId: chg.id,
    description: `Mudança ${chg.change_number}: decisão ${input.decision}.`,
  });

  revalidatePath(`/changes/${chg.id}`);
  return { ok: true as const };
}

export async function recordCabMeetingAction(input: {
  changeId?: string;
  meetingDate: string;
  participants: string;
  decisions: string;
  justifications?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "changes:cab")) {
    return { ok: false as const, error: "Sem permissão para registrar ata do CAB." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("change_cab_meetings").insert({
    organization_id: ctx.activeOrganization.id,
    change_id: input.changeId || null,
    meeting_date: input.meetingDate,
    participants: input.participants.trim(),
    decisions: input.decisions.trim(),
    justifications: input.justifications?.trim() || null,
    recorded_by: ctx.user.id,
  });

  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/changes");
  if (input.changeId) revalidatePath(`/changes/${input.changeId}`);
  return { ok: true as const };
}

export async function savePirAction(input: {
  changeId: string;
  outcome: ChangePirOutcome;
  objectivesAchieved: boolean;
  planDeviations?: string;
  rollbackNeeded: boolean;
  lessonsLearned?: string;
  recommendations?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "changes:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("change_pir_records").upsert(
    {
      organization_id: orgId,
      change_id: input.changeId,
      outcome: input.outcome,
      objectives_achieved: input.objectivesAchieved,
      plan_deviations: input.planDeviations?.trim() || null,
      rollback_needed: input.rollbackNeeded,
      lessons_learned: input.lessonsLearned?.trim() || null,
      recommendations: input.recommendations?.trim() || null,
      reviewed_by: ctx.user.id,
      reviewed_at: new Date().toISOString(),
    },
    { onConflict: "change_id" }
  );

  if (error) return { ok: false as const, error: error.message };

  await supabase.from("change_activities").insert({
    organization_id: orgId,
    change_id: input.changeId,
    activity_type: "pir",
    body: `Revisão Pós-Implementação (PIR) registrada: ${input.outcome}.`,
    author_id: ctx.user.id,
  });

  revalidatePath(`/changes/${input.changeId}`);
  return { ok: true as const };
}

export async function transitionChangeStatusAction(input: {
  changeId: string;
  targetStatus: ChangeStatus;
  reason?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "changes:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: chg } = await supabase
    .from("changes")
    .select("*")
    .eq("id", input.changeId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!chg) return { ok: false as const, error: "Mudança não encontrada." };

  const allowed = CHANGE_TRANSITIONS[chg.status] ?? [];
  if (!allowed.includes(input.targetStatus)) {
    return {
      ok: false as const,
      error: `Transição inválida de "${chg.status}" para "${input.targetStatus}".`,
    };
  }

  // Regras obrigatórias de governança
  if (input.targetStatus === "approved" && chg.change_type !== "standard") {
    const { data: approvals } = await supabase
      .from("change_approvals")
      .select("decision")
      .eq("change_id", chg.id);

    const hasPendingOrRejected = (approvals ?? []).some(
      (a) => a.decision !== "approved"
    );
    if (!approvals || approvals.length === 0 || hasPendingOrRejected) {
      return {
        ok: false as const,
        error: "Todas as aprovações configuradas precisam estar aprovadas antes de avançar para Aprovada.",
      };
    }
  }

  if (input.targetStatus === "scheduled" || input.targetStatus === "in_progress") {
    const { count: taskCount } = await supabase
      .from("change_tasks")
      .select("id", { count: "exact", head: true })
      .eq("change_id", chg.id);

    if (!taskCount || taskCount === 0) {
      return {
        ok: false as const,
        error: "Crie ao menos uma etapa no Plano de Implementação antes de agendar/executar.",
      };
    }
  }

  if (input.targetStatus === "completed") {
    const { data: pir } = await supabase
      .from("change_pir_records")
      .select("id")
      .eq("change_id", chg.id)
      .maybeSingle();

    if (!pir) {
      return {
        ok: false as const,
        error: "Registre a Revisão Pós-Implementação (PIR) antes de concluir a mudança.",
      };
    }
  }

  const nowIso = new Date().toISOString();
  const payload: Database["public"]["Tables"]["changes"]["Update"] = {
    status: input.targetStatus,
    updated_by: ctx.user.id,
  };

  if (input.targetStatus === "in_progress" && !chg.actual_start_at) {
    payload.actual_start_at = nowIso;
  }
  if (input.targetStatus === "implemented") {
    payload.actual_end_at = nowIso;
  }
  if (input.targetStatus === "on_hold") {
    payload.hold_reason = input.reason?.trim() || "Pausa operacional";
  }
  if (input.targetStatus === "failed") {
    payload.failure_reason = input.reason?.trim() || "Falha na implementação";
  }

  const { error } = await supabase
    .from("changes")
    .update(payload)
    .eq("id", chg.id)
    .eq("organization_id", orgId);

  if (error) return { ok: false as const, error: error.message };

  await supabase.from("change_activities").insert({
    organization_id: orgId,
    change_id: chg.id,
    activity_type: "status_change",
    body: `Status alterado de "${chg.status}" para "${input.targetStatus}".`,
    author_id: ctx.user.id,
  });

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "CHANGE_STATUS_CHANGED",
    entityType: "change",
    entityId: chg.id,
    description: `Mudança ${chg.change_number}: ${chg.status} -> ${input.targetStatus}.`,
  });

  revalidatePath("/changes");
  revalidatePath(`/changes/${chg.id}`);
  return { ok: true as const };
}
