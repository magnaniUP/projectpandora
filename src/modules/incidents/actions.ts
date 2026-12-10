"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import {
  CiEnvironment,
  Database,
  IncidentActivityType,
  IncidentChannel,
  IncidentImpact,
  IncidentOrigin,
  IncidentPriority,
  IncidentRelationshipType,
  IncidentStatus,
  IncidentType,
  IncidentUrgency,
} from "@/types/database";
import { INCIDENT_TRANSITIONS } from "./constants";
import {
  addSlaMinutes,
  calculatePriorityFromMatrix,
  DEFAULT_SLA_BY_PRIORITY,
  SLA_PAUSED_STATUSES,
} from "./priority-sla";

async function generateIncidentNumber(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  orgId: string
): Promise<string> {
  const year = new Date().getFullYear();
  const { count } = await supabase
    .from("incidents")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", orgId);

  const seq = ((count ?? 0) + 1).toString().padStart(4, "0");
  const suffix = Math.floor(Math.random() * 90 + 10);
  return `INC-${year}-${seq}-${suffix}`;
}

async function resolveSlaDeadlines(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  orgId: string,
  priority: IncidentPriority,
  openedAt: Date
) {
  const { data: policy } = await supabase
    .from("incident_sla_policies")
    .select("*")
    .eq("organization_id", orgId)
    .eq("priority", priority)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  const defaults = DEFAULT_SLA_BY_PRIORITY[priority];
  let calendar = policy
    ? {
        calendarType: policy.calendar_type,
        businessStartHour: policy.business_start_hour,
        businessEndHour: policy.business_end_hour,
        businessDays: policy.business_days ?? [1, 2, 3, 4, 5],
      }
    : {
        calendarType: "business_hours" as const,
        businessStartHour: 8,
        businessEndHour: 18,
        businessDays: [1, 2, 3, 4, 5],
      };

  if (policy?.calendar_id && policy.calendar_type === "business_hours") {
    const { data: linkedCal } = await supabase
      .from("sla_calendars")
      .select("start_hour, end_hour, business_days, is_active")
      .eq("id", policy.calendar_id)
      .eq("organization_id", orgId)
      .eq("is_active", true)
      .maybeSingle();

    if (linkedCal) {
      calendar = {
        calendarType: "business_hours",
        businessStartHour: linkedCal.start_hour,
        businessEndHour: linkedCal.end_hour,
        businessDays: linkedCal.business_days ?? calendar.businessDays,
      };
    }
  }

  const firstResponseMinutes =
    policy?.first_response_minutes ?? defaults.firstResponseMinutes;
  const resolutionMinutes =
    policy?.resolution_minutes ?? defaults.resolutionMinutes;

  return {
    slaPolicyId: policy?.id ?? null,
    firstResponseDueAt: addSlaMinutes(
      openedAt,
      firstResponseMinutes,
      calendar
    ).toISOString(),
    resolutionDueAt: addSlaMinutes(
      openedAt,
      resolutionMinutes,
      calendar
    ).toISOString(),
  };
}

export async function createIncidentAction(input: {
  title: string;
  description: string;
  requesterUserId?: string;
  requesterName: string;
  requesterEmail?: string;
  requesterDepartment?: string;
  requesterLocation?: string;
  channel: IncidentChannel;
  origin: IncidentOrigin;
  categoryId?: string;
  categoryName: string;
  subcategory?: string;
  incidentType: IncidentType;
  affectedService?: string;
  environment: CiEnvironment;
  ciId?: string;
  assetId?: string;
  softwareProductId?: string;
  impact: IncidentImpact;
  urgency: IncidentUrgency;
  manualPriority?: IncidentPriority;
  priorityJustification?: string;
  assignedUserId?: string;
  assignedGroup?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "incidents:write")) {
    return { ok: false as const, error: "Sem permissão para criar incidentes." };
  }

  const orgId = ctx.activeOrganization.id;
  const title = input.title.trim();
  const description = input.description.trim();
  if (!title || !description) {
    return { ok: false as const, error: "Informe título e descrição detalhada." };
  }

  const supabase = await createSupabaseServerClient();

  const { data: matrixRows } = await supabase
    .from("incident_priority_matrix")
    .select("impact, urgency, priority")
    .eq("organization_id", orgId);

  const computedPriority = calculatePriorityFromMatrix(
    input.impact,
    input.urgency,
    matrixRows ?? undefined
  );

  let finalPriority = computedPriority;
  let priorityOverridden = false;
  const priorityJustification = input.priorityJustification?.trim() || null;

  if (input.manualPriority && input.manualPriority !== computedPriority) {
    if (!hasPermission(ctx.activeOrganization.role, "incidents:override_priority")) {
      return {
        ok: false as const,
        error: "Seu perfil não permite exceção manual de prioridade.",
      };
    }
    if (!priorityJustification) {
      return {
        ok: false as const,
        error: "Informe a justificativa para alterar a prioridade calculada.",
      };
    }
    finalPriority = input.manualPriority;
    priorityOverridden = true;
  }

  const openedAt = new Date();
  const sla = await resolveSlaDeadlines(supabase, orgId, finalPriority, openedAt);
  const incidentNumber = await generateIncidentNumber(supabase, orgId);

  const initialStatus: IncidentStatus =
    input.assignedUserId || input.assignedGroup ? "assigned" : "open";

  const { data: created, error } = await supabase
    .from("incidents")
    .insert({
      organization_id: orgId,
      incident_number: incidentNumber,
      title,
      description,
      opened_at: openedAt.toISOString(),
      requester_user_id: input.requesterUserId || ctx.user.id,
      requester_name: input.requesterName.trim() || ctx.user.fullName,
      requester_email: input.requesterEmail?.trim() || ctx.user.email,
      requester_department: input.requesterDepartment?.trim() || null,
      requester_location: input.requesterLocation?.trim() || null,
      channel: input.channel,
      origin: input.origin,
      category_id: input.categoryId || null,
      category_name: input.categoryName || "Outros",
      subcategory: input.subcategory?.trim() || null,
      incident_type: input.incidentType,
      affected_service: input.affectedService?.trim() || null,
      environment: input.environment,
      ci_id: input.ciId || null,
      asset_id: input.assetId || null,
      software_product_id: input.softwareProductId || null,
      impact: input.impact,
      urgency: input.urgency,
      priority: finalPriority,
      priority_overridden: priorityOverridden,
      priority_justification: priorityJustification,
      status: initialStatus,
      assigned_user_id: input.assignedUserId || null,
      assigned_group: input.assignedGroup?.trim() || null,
      sla_policy_id: sla.slaPolicyId,
      first_response_due_at: sla.firstResponseDueAt,
      resolution_due_at: sla.resolutionDueAt,
      sla_status: "within_sla",
      created_by: ctx.user.id,
      updated_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    return {
      ok: false as const,
      error: error?.message ?? "Erro ao registrar incidente.",
    };
  }

  await supabase.from("incident_activities").insert({
    organization_id: orgId,
    incident_id: created.id,
    activity_type: "status_change",
    is_internal: false,
    body: `Incidente ${incidentNumber} aberto com prioridade ${finalPriority}${
      priorityOverridden ? " (exceção manual)" : ""
    }.`,
    author_id: ctx.user.id,
  });

  if (input.assignedUserId || input.assignedGroup) {
    await supabase.from("incident_assignments").insert({
      organization_id: orgId,
      incident_id: created.id,
      new_user_id: input.assignedUserId || null,
      new_group: input.assignedGroup?.trim() || null,
      assigned_by: ctx.user.id,
      reason: "Atribuição inicial na abertura",
    });
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "INCIDENT_CREATED",
    entityType: "incident",
    entityId: created.id,
    description: `Incidente ${incidentNumber} "${title}" aberto (${finalPriority}).`,
    metadata: { incidentNumber, priority: finalPriority, priorityOverridden },
  });

  revalidatePath("/incidents");
  return { ok: true as const, id: created.id, incidentNumber };
}

export async function transitionIncidentStatusAction(input: {
  incidentId: string;
  targetStatus: IncidentStatus;
  justification?: string;
  resolutionSummary?: string;
  actionsTaken?: string;
  diagnosis?: string;
  rootCause?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "incidents:write")) {
    return { ok: false as const, error: "Sem permissão para alterar status." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: inc } = await supabase
    .from("incidents")
    .select("*")
    .eq("id", input.incidentId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!inc) {
    return { ok: false as const, error: "Incidente não encontrado." };
  }

  const allowed = INCIDENT_TRANSITIONS[inc.status] ?? [];
  if (!allowed.includes(input.targetStatus)) {
    return {
      ok: false as const,
      error: `Transição inválida de "${inc.status}" para "${input.targetStatus}".`,
    };
  }

  if (
    input.targetStatus === "closed" &&
    !hasPermission(ctx.activeOrganization.role, "incidents:close")
  ) {
    return { ok: false as const, error: "Sem permissão para encerrar incidentes." };
  }

  if (
    inc.status === "resolved" &&
    input.targetStatus === "in_progress" &&
    !hasPermission(ctx.activeOrganization.role, "incidents:reopen")
  ) {
    return { ok: false as const, error: "Sem permissão para reabrir incidentes." };
  }

  const resSummary =
    input.resolutionSummary?.trim() || inc.resolution_summary || "";
  if (
    (input.targetStatus === "resolved" || input.targetStatus === "closed") &&
    !resSummary
  ) {
    return {
      ok: false as const,
      error: "Informe o resumo da solução antes de resolver ou encerrar o incidente.",
    };
  }

  const nowIso = new Date().toISOString();
  let slaPausedAt = inc.sla_paused_at;
  let slaPausedSeconds = inc.sla_paused_seconds;

  // Controle de pausa de SLA
  if (
    !SLA_PAUSED_STATUSES.includes(inc.status) &&
    SLA_PAUSED_STATUSES.includes(input.targetStatus)
  ) {
    slaPausedAt = nowIso;
  } else if (
    SLA_PAUSED_STATUSES.includes(inc.status) &&
    !SLA_PAUSED_STATUSES.includes(input.targetStatus) &&
    inc.sla_paused_at
  ) {
    const extra = Math.max(
      0,
      Math.floor((Date.now() - new Date(inc.sla_paused_at).getTime()) / 1000)
    );
    slaPausedSeconds += extra;
    slaPausedAt = null;
  }

  const isReopen =
    inc.status === "resolved" && input.targetStatus === "in_progress";

  const updatePayload: Database["public"]["Tables"]["incidents"]["Update"] = {
    status: input.targetStatus,
    sla_paused_at: slaPausedAt,
    sla_paused_seconds: slaPausedSeconds,
    updated_by: ctx.user.id,
  };

  if (!inc.first_responded_at && input.targetStatus !== "cancelled") {
    updatePayload.first_responded_at = nowIso;
  }
  if (input.targetStatus === "resolved") {
    updatePayload.resolution_summary = resSummary;
    if (input.actionsTaken?.trim()) updatePayload.actions_taken = input.actionsTaken.trim();
    if (input.diagnosis?.trim()) updatePayload.diagnosis = input.diagnosis.trim();
    if (input.rootCause?.trim()) updatePayload.root_cause = input.rootCause.trim();
    updatePayload.resolved_by = ctx.user.id;
    updatePayload.resolved_at = nowIso;
    updatePayload.sla_status = "completed";
  }
  if (input.targetStatus === "closed") {
    updatePayload.closed_by = ctx.user.id;
    updatePayload.closed_at = nowIso;
    updatePayload.sla_status = "completed";
  }
  if (isReopen) {
    updatePayload.reopened_count = (inc.reopened_count ?? 0) + 1;
    updatePayload.sla_status = "within_sla";
  }

  const { error } = await supabase
    .from("incidents")
    .update(updatePayload)
    .eq("id", inc.id)
    .eq("organization_id", orgId);

  if (error) {
    return { ok: false as const, error: error.message };
  }

  await supabase.from("incident_activities").insert({
    organization_id: orgId,
    incident_id: inc.id,
    activity_type: input.targetStatus === "resolved" ? "resolution" : "status_change",
    is_internal: false,
    body: `Status alterado de "${inc.status}" para "${input.targetStatus}".${
      input.justification?.trim() ? ` Motivo: ${input.justification.trim()}` : ""
    }`,
    author_id: ctx.user.id,
  });

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: isReopen ? "INCIDENT_REOPENED" : "INCIDENT_STATUS_CHANGED",
    entityType: "incident",
    entityId: inc.id,
    description: `Incidente ${inc.incident_number}: ${inc.status} -> ${input.targetStatus}.`,
  });

  revalidatePath("/incidents");
  revalidatePath(`/incidents/${inc.id}`);
  return { ok: true as const };
}

export async function assignIncidentAction(input: {
  incidentId: string;
  assignedUserId?: string | null;
  assignedGroup?: string | null;
  reason?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "incidents:assign")) {
    return { ok: false as const, error: "Sem permissão para atribuir incidentes." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: inc } = await supabase
    .from("incidents")
    .select("*")
    .eq("id", input.incidentId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!inc) {
    return { ok: false as const, error: "Incidente não encontrado." };
  }

  const nextUser = input.assignedUserId || null;
  const nextGroup = input.assignedGroup?.trim() || null;
  const nextStatus: IncidentStatus =
    inc.status === "new" || inc.status === "open" ? "assigned" : inc.status;

  const { error } = await supabase
    .from("incidents")
    .update({
      assigned_user_id: nextUser,
      assigned_group: nextGroup,
      status: nextStatus,
      first_responded_at: inc.first_responded_at ?? new Date().toISOString(),
      updated_by: ctx.user.id,
    })
    .eq("id", inc.id)
    .eq("organization_id", orgId);

  if (error) {
    return { ok: false as const, error: error.message };
  }

  await supabase.from("incident_assignments").insert({
    organization_id: orgId,
    incident_id: inc.id,
    previous_user_id: inc.assigned_user_id,
    new_user_id: nextUser,
    previous_group: inc.assigned_group,
    new_group: nextGroup,
    assigned_by: ctx.user.id,
    reason: input.reason?.trim() || null,
  });

  await supabase.from("incident_activities").insert({
    organization_id: orgId,
    incident_id: inc.id,
    activity_type: "assignment_change",
    is_internal: true,
    body: `Responsável atualizado (Grupo: ${nextGroup ?? "—"}).${
      input.reason?.trim() ? ` Motivo: ${input.reason.trim()}` : ""
    }`,
    author_id: ctx.user.id,
  });

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "INCIDENT_ASSIGNED",
    entityType: "incident",
    entityId: inc.id,
    description: `Incidente ${inc.incident_number} atribuído.`,
  });

  revalidatePath("/incidents");
  revalidatePath(`/incidents/${inc.id}`);
  return { ok: true as const };
}

export async function addIncidentActivityAction(input: {
  incidentId: string;
  activityType: Extract<
    IncidentActivityType,
    "public_comment" | "internal_note" | "technical_note"
  >;
  body: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }

  const isInternal = input.activityType !== "public_comment";
  if (
    isInternal &&
    !hasPermission(ctx.activeOrganization.role, "incidents:internal_notes")
  ) {
    return {
      ok: false as const,
      error: "Sem permissão para registrar notas internas.",
    };
  }

  const body = input.body.trim();
  if (!body) {
    return { ok: false as const, error: "Informe o texto da atividade." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("incident_activities").insert({
    organization_id: orgId,
    incident_id: input.incidentId,
    activity_type: input.activityType,
    is_internal: isInternal,
    body,
    author_id: ctx.user.id,
  });

  if (error) {
    return { ok: false as const, error: error.message };
  }

  // Primeira resposta pública/técnica registra first_responded_at se ainda nulo
  await supabase
    .from("incidents")
    .update({
      first_responded_at: new Date().toISOString(),
      updated_by: ctx.user.id,
    })
    .eq("id", input.incidentId)
    .eq("organization_id", orgId)
    .is("first_responded_at", null);

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "INCIDENT_ACTIVITY_ADDED",
    entityType: "incident",
    entityId: input.incidentId,
    description: `Atividade (${input.activityType}) registrada.`,
  });

  revalidatePath(`/incidents/${input.incidentId}`);
  return { ok: true as const };
}

export async function updateIncidentInvestigationAction(input: {
  incidentId: string;
  symptoms?: string;
  observedImpact?: string;
  diagnosis?: string;
  rootCause?: string;
  actionsTaken?: string;
  resolutionSummary?: string;
  technicalNotes?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "incidents:write")) {
    return { ok: false as const, error: "Sem permissão para editar investigação." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("incidents")
    .update({
      symptoms: input.symptoms?.trim() || null,
      observed_impact: input.observedImpact?.trim() || null,
      diagnosis: input.diagnosis?.trim() || null,
      root_cause: input.rootCause?.trim() || null,
      actions_taken: input.actionsTaken?.trim() || null,
      resolution_summary: input.resolutionSummary?.trim() || null,
      technical_notes: input.technicalNotes?.trim() || null,
      updated_by: ctx.user.id,
    })
    .eq("id", input.incidentId)
    .eq("organization_id", orgId);

  if (error) {
    return { ok: false as const, error: error.message };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "INCIDENT_INVESTIGATION_UPDATED",
    entityType: "incident",
    entityId: input.incidentId,
    description: "Documentação técnica de investigação/resolução atualizada.",
  });

  revalidatePath(`/incidents/${input.incidentId}`);
  return { ok: true as const };
}

export async function linkRelatedIncidentAction(input: {
  sourceIncidentId: string;
  targetIncidentId: string;
  relationshipType: IncidentRelationshipType;
  notes?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "incidents:write")) {
    return { ok: false as const, error: "Sem permissão para vincular incidentes." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("incident_relationships").insert({
    organization_id: ctx.activeOrganization.id,
    source_incident_id: input.sourceIncidentId,
    target_incident_id: input.targetIncidentId,
    relationship_type: input.relationshipType,
    notes: input.notes?.trim() || null,
    created_by: ctx.user.id,
  });

  if (error) {
    return { ok: false as const, error: error.message };
  }

  revalidatePath(`/incidents/${input.sourceIncidentId}`);
  return { ok: true as const };
}

export async function upsertIncidentCategoryAction(input: {
  name: string;
  subcategories?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "incidents:manage_sla")) {
    return { ok: false as const, error: "Sem permissão para configurar categorias." };
  }

  const name = input.name.trim();
  if (!name) return { ok: false as const, error: "Informe o nome da categoria." };

  const slug = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

  const subcategories = (input.subcategories ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("incident_categories").insert({
    organization_id: ctx.activeOrganization.id,
    slug: `${slug}_${Date.now().toString(36).slice(-3)}`,
    name,
    subcategories,
    is_active: true,
    sort_order: 200,
  });

  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/incidents");
  return { ok: true as const };
}

export async function upsertPriorityMatrixAction(input: {
  impact: IncidentImpact;
  urgency: IncidentUrgency;
  priority: IncidentPriority;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "incidents:manage_sla")) {
    return { ok: false as const, error: "Sem permissão para configurar matriz." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("incident_priority_matrix").upsert(
    {
      organization_id: ctx.activeOrganization.id,
      impact: input.impact,
      urgency: input.urgency,
      priority: input.priority,
    },
    { onConflict: "organization_id,impact,urgency" }
  );

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: ctx.activeOrganization.id,
    userId: ctx.user.id,
    action: "INCIDENT_PRIORITY_MATRIX_UPDATED",
    entityType: "incident_priority_matrix",
    description: `Matriz atualizada: ${input.impact} x ${input.urgency} => ${input.priority}.`,
  });

  revalidatePath("/incidents");
  return { ok: true as const };
}

export async function upsertSlaPolicyAction(input: {
  name: string;
  priority: IncidentPriority;
  firstResponseMinutes: number;
  resolutionMinutes: number;
  calendarType: "24x7" | "business_hours";
  businessStartHour: number;
  businessEndHour: number;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "incidents:manage_sla")) {
    return { ok: false as const, error: "Sem permissão para configurar SLA." };
  }

  const name = input.name.trim();
  if (!name) return { ok: false as const, error: "Informe o nome da política SLA." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("incident_sla_policies").insert({
    organization_id: ctx.activeOrganization.id,
    name,
    priority: input.priority,
    first_response_minutes: Math.max(1, input.firstResponseMinutes),
    resolution_minutes: Math.max(1, input.resolutionMinutes),
    calendar_type: input.calendarType,
    business_start_hour: input.businessStartHour,
    business_end_hour: input.businessEndHour,
    business_days: [1, 2, 3, 4, 5],
    is_active: true,
    created_by: ctx.user.id,
  });

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: ctx.activeOrganization.id,
    userId: ctx.user.id,
    action: "INCIDENT_SLA_POLICY_CREATED",
    entityType: "incident_sla_policy",
    description: `Política de SLA "${name}" (${input.priority}) criada.`,
  });

  revalidatePath("/incidents");
  return { ok: true as const };
}
