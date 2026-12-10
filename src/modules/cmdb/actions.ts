"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import { sanitizeAndValidateSpecifications } from "@/modules/cmdb/schemas";
import {
  CiCriticality,
  CiDataClassification,
  CiEnvironment,
  CiLifecycleStatus,
  CiOperationalStatus,
  CiRelationshipType,
} from "@/types/database";

export interface CiFormPayload {
  name: string;
  code: string;
  alternativeName?: string;
  ciTypeId: string;
  subcategory?: string;
  tags?: string[];
  externalId?: string;
  description?: string;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  operationalStatus: CiOperationalStatus;
  lifecycleStatus: CiLifecycleStatus;
  environment: CiEnvironment;
  criticality: CiCriticality;
  operationalPriority?: string;
  expectedAvailability?: string;
  department?: string;
  businessUnit?: string;
  costCenter?: string;
  teamName?: string;
  location?: string;
  country?: string;
  state?: string;
  city?: string;
  siteUnit?: string;
  building?: string;
  floor?: string;
  room?: string;
  rackPosition?: string;
  ownerUserId?: string;
  technicalOwnerId?: string;
  securityOwnerId?: string;
  dataClassification?: CiDataClassification;
  securityCriticality?: CiCriticality;
  externalNetworkExposed?: boolean;
  securityNotes?: string;
  registrationSource?: string;
  generalNotes?: string;
  specifications?: Record<string, string | number | boolean>;
}

const CODE_REGEX = /^[A-Z0-9][A-Z0-9_-]{1,49}$/;

async function validateMemberInOrg(
  organizationId: string,
  userId: string | undefined
): Promise<string | null> {
  const cleanId = userId?.trim();
  if (!cleanId) return null;

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("organization_members")
    .select("user_id")
    .eq("organization_id", organizationId)
    .eq("user_id", cleanId)
    .eq("status", "active")
    .maybeSingle();

  return data ? cleanId : null;
}

export async function createConfigurationItemAction(payload: CiFormPayload) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida ou sem organização ativa." };
  }

  if (!hasPermission(ctx.activeOrganization.role, "cmdb:write")) {
    return {
      ok: false as const,
      error: "Você não possui permissão para cadastrar Configuration Items.",
    };
  }

  const orgId = ctx.activeOrganization.id;
  const name = payload.name.trim();
  const code = payload.code.trim().toUpperCase();

  if (name.length < 2) {
    return { ok: false as const, error: "Informe um nome válido para o item." };
  }
  if (!CODE_REGEX.test(code)) {
    return {
      ok: false as const,
      error:
        "Código inválido. Utilize 2 a 50 caracteres alfanuméricos maiúsculos, '-' ou '_'.",
    };
  }
  if (!payload.ciTypeId) {
    return { ok: false as const, error: "Selecione o tipo do item de configuração." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: ciType } = await supabase
    .from("ci_types")
    .select("id, slug")
    .eq("id", payload.ciTypeId)
    .maybeSingle();

  if (!ciType) {
    return { ok: false as const, error: "Tipo de Configuration Item inválido." };
  }

  const specCheck = sanitizeAndValidateSpecifications(
    ciType.slug,
    payload.specifications
  );
  if (!specCheck.ok) {
    return { ok: false as const, error: specCheck.error };
  }

  const [validOwnerId, validTechOwnerId, validSecOwnerId] = await Promise.all([
    validateMemberInOrg(orgId, payload.ownerUserId),
    validateMemberInOrg(orgId, payload.technicalOwnerId),
    validateMemberInOrg(orgId, payload.securityOwnerId),
  ]);

  const { data: created, error } = await supabase
    .from("configuration_items")
    .insert({
      organization_id: orgId,
      ci_type_id: ciType.id,
      code,
      name,
      alternative_name: payload.alternativeName?.trim() || null,
      subcategory: payload.subcategory?.trim() || null,
      tags: (payload.tags ?? []).map((t) => t.trim()).filter(Boolean),
      external_id: payload.externalId?.trim() || null,
      description: payload.description?.trim() || null,
      manufacturer: payload.manufacturer?.trim() || null,
      model: payload.model?.trim() || null,
      serial_number: payload.serialNumber?.trim() || null,
      operational_status: payload.operationalStatus,
      lifecycle_status: payload.lifecycleStatus,
      environment: payload.environment,
      criticality: payload.criticality,
      operational_priority: payload.operationalPriority?.trim() || null,
      expected_availability: payload.expectedAvailability?.trim() || null,
      department: payload.department?.trim() || null,
      business_unit: payload.businessUnit?.trim() || null,
      cost_center: payload.costCenter?.trim() || null,
      team_name: payload.teamName?.trim() || null,
      location: payload.location?.trim() || null,
      country: payload.country?.trim() || null,
      state: payload.state?.trim() || null,
      city: payload.city?.trim() || null,
      site_unit: payload.siteUnit?.trim() || null,
      building: payload.building?.trim() || null,
      floor: payload.floor?.trim() || null,
      room: payload.room?.trim() || null,
      rack_position: payload.rackPosition?.trim() || null,
      owner_user_id: validOwnerId,
      technical_owner_id: validTechOwnerId,
      security_owner_id: validSecOwnerId,
      data_classification: payload.dataClassification ?? "internal",
      security_criticality: payload.securityCriticality ?? "medium",
      external_network_exposed: Boolean(payload.externalNetworkExposed),
      security_notes: payload.securityNotes?.trim() || null,
      registration_source: payload.registrationSource?.trim() || "manual",
      general_notes: payload.generalNotes?.trim() || null,
      specifications: specCheck.data,
      created_by: ctx.user.id,
      updated_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    const msg = error?.message?.toLowerCase() ?? "";
    if (msg.includes("duplicate") || msg.includes("unique")) {
      return {
        ok: false as const,
        error: `Já existe um Configuration Item com o código "${code}" nesta organização.`,
      };
    }
    return {
      ok: false as const,
      error: error?.message || "Não foi possível cadastrar o Configuration Item.",
    };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "CREATE_CI",
    entityType: "configuration_item",
    entityId: created.id,
    description: `CI "${name}" (${code}) cadastrado (${ciType.slug}).`,
    metadata: {
      code,
      name,
      ciTypeSlug: ciType.slug,
      environment: payload.environment,
    },
  });

  revalidatePath("/cmdb");
  return { ok: true as const, ciId: created.id };
}

export async function updateConfigurationItemAction(
  ciId: string,
  payload: CiFormPayload
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida ou sem organização ativa." };
  }

  if (!hasPermission(ctx.activeOrganization.role, "cmdb:write")) {
    return {
      ok: false as const,
      error: "Você não possui permissão para editar Configuration Items.",
    };
  }

  const orgId = ctx.activeOrganization.id;
  const name = payload.name.trim();
  const code = payload.code.trim().toUpperCase();

  if (name.length < 2) {
    return { ok: false as const, error: "Informe um nome válido para o item." };
  }
  if (!CODE_REGEX.test(code)) {
    return {
      ok: false as const,
      error:
        "Código inválido. Utilize 2 a 50 caracteres alfanuméricos maiúsculos, '-' ou '_'.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: ciType } = await supabase
    .from("ci_types")
    .select("id, slug")
    .eq("id", payload.ciTypeId)
    .maybeSingle();

  if (!ciType) {
    return { ok: false as const, error: "Tipo de Configuration Item inválido." };
  }

  const specCheck = sanitizeAndValidateSpecifications(
    ciType.slug,
    payload.specifications
  );
  if (!specCheck.ok) {
    return { ok: false as const, error: specCheck.error };
  }

  const [validOwnerId, validTechOwnerId, validSecOwnerId] = await Promise.all([
    validateMemberInOrg(orgId, payload.ownerUserId),
    validateMemberInOrg(orgId, payload.technicalOwnerId),
    validateMemberInOrg(orgId, payload.securityOwnerId),
  ]);

  const { data: updated, error } = await supabase
    .from("configuration_items")
    .update({
      ci_type_id: ciType.id,
      code,
      name,
      alternative_name: payload.alternativeName?.trim() || null,
      subcategory: payload.subcategory?.trim() || null,
      tags: (payload.tags ?? []).map((t) => t.trim()).filter(Boolean),
      external_id: payload.externalId?.trim() || null,
      description: payload.description?.trim() || null,
      manufacturer: payload.manufacturer?.trim() || null,
      model: payload.model?.trim() || null,
      serial_number: payload.serialNumber?.trim() || null,
      operational_status: payload.operationalStatus,
      lifecycle_status: payload.lifecycleStatus,
      environment: payload.environment,
      criticality: payload.criticality,
      operational_priority: payload.operationalPriority?.trim() || null,
      expected_availability: payload.expectedAvailability?.trim() || null,
      department: payload.department?.trim() || null,
      business_unit: payload.businessUnit?.trim() || null,
      cost_center: payload.costCenter?.trim() || null,
      team_name: payload.teamName?.trim() || null,
      location: payload.location?.trim() || null,
      country: payload.country?.trim() || null,
      state: payload.state?.trim() || null,
      city: payload.city?.trim() || null,
      site_unit: payload.siteUnit?.trim() || null,
      building: payload.building?.trim() || null,
      floor: payload.floor?.trim() || null,
      room: payload.room?.trim() || null,
      rack_position: payload.rackPosition?.trim() || null,
      owner_user_id: validOwnerId,
      technical_owner_id: validTechOwnerId,
      security_owner_id: validSecOwnerId,
      data_classification: payload.dataClassification ?? "internal",
      security_criticality: payload.securityCriticality ?? "medium",
      external_network_exposed: Boolean(payload.externalNetworkExposed),
      security_notes: payload.securityNotes?.trim() || null,
      general_notes: payload.generalNotes?.trim() || null,
      specifications: specCheck.data,
      updated_by: ctx.user.id,
    })
    .eq("id", ciId)
    .eq("organization_id", orgId)
    .select("id")
    .maybeSingle();

  if (error || !updated) {
    const msg = error?.message?.toLowerCase() ?? "";
    if (msg.includes("duplicate") || msg.includes("unique")) {
      return {
        ok: false as const,
        error: `Já existe outro CI com o código "${code}" nesta organização.`,
      };
    }
    return {
      ok: false as const,
      error: "Não foi possível atualizar o Configuration Item.",
    };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "UPDATE_CI",
    entityType: "configuration_item",
    entityId: ciId,
    description: `CI "${name}" (${code}) atualizado.`,
    metadata: { code, name, ciTypeSlug: ciType.slug },
  });

  revalidatePath("/cmdb");
  revalidatePath(`/cmdb/${ciId}`);
  return { ok: true as const };
}

export async function updateCiStatusAction(
  ciId: string,
  status: {
    operationalStatus?: CiOperationalStatus;
    lifecycleStatus?: CiLifecycleStatus;
  }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }

  if (!hasPermission(ctx.activeOrganization.role, "cmdb:write")) {
    return {
      ok: false as const,
      error: "Permissão insuficiente para alterar o status do CI.",
    };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const patch: {
    operational_status?: CiOperationalStatus;
    lifecycle_status?: CiLifecycleStatus;
    updated_by: string;
  } = { updated_by: ctx.user.id };
  if (status.operationalStatus) patch.operational_status = status.operationalStatus;
  if (status.lifecycleStatus) patch.lifecycle_status = status.lifecycleStatus;

  const { data: updated, error } = await supabase
    .from("configuration_items")
    .update(patch)
    .eq("id", ciId)
    .eq("organization_id", orgId)
    .select("id, code, name")
    .maybeSingle();

  if (error || !updated) {
    return { ok: false as const, error: "Não foi possível atualizar o status." };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action:
      status.lifecycleStatus === "archived"
        ? "ARCHIVE_CI"
        : "UPDATE_CI_STATUS",
    entityType: "configuration_item",
    entityId: ciId,
    description: `Status do CI ${updated.code} alterado.`,
    metadata: patch,
  });

  revalidatePath("/cmdb");
  revalidatePath(`/cmdb/${ciId}`);
  return { ok: true as const };
}

export async function deleteConfigurationItemAction(ciId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }

  if (!hasPermission(ctx.activeOrganization.role, "org:update")) {
    return {
      ok: false as const,
      error: "Apenas Proprietários e Administradores podem excluir CIs.",
    };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { count: relCount } = await supabase
    .from("ci_relationships")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", orgId)
    .or(`source_ci_id.eq.${ciId},target_ci_id.eq.${ciId}`);

  if ((relCount ?? 0) > 0) {
    return {
      ok: false as const,
      error:
        "Este CI possui relacionamentos registrados. Remova os vínculos ou utilize o arquivamento.",
    };
  }

  const { data: deleted, error } = await supabase
    .from("configuration_items")
    .delete()
    .eq("id", ciId)
    .eq("organization_id", orgId)
    .select("id, code, name")
    .maybeSingle();

  if (error || !deleted) {
    return {
      ok: false as const,
      error: "Não foi possível excluir o Configuration Item.",
    };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "DELETE_CI",
    entityType: "configuration_item",
    entityId: ciId,
    description: `CI "${deleted.name}" (${deleted.code}) excluído.`,
    metadata: { code: deleted.code, name: deleted.name },
  });

  revalidatePath("/cmdb");
  return { ok: true as const };
}

export interface CiSearchResultItem {
  id: string;
  code: string;
  name: string;
  ciTypeName: string;
  ciCategory: string;
  operationalStatus: CiOperationalStatus;
}

export async function searchConfigurationItemsAction(input: {
  query?: string;
  ciTypeId?: string;
  excludeId?: string;
  page?: number;
  pageSize?: number;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, items: [] as CiSearchResultItem[], total: 0 };
  }

  const orgId = ctx.activeOrganization.id;
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(20, Math.max(5, input.pageSize ?? 8));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("configuration_items")
    .select(
      "id, code, name, operational_status, ci_types (name, category)",
      { count: "exact" }
    )
    .eq("organization_id", orgId)
    .neq("lifecycle_status", "archived")
    .order("name", { ascending: true })
    .range(from, to);

  if (input.excludeId) {
    query = query.neq("id", input.excludeId);
  }
  if (input.ciTypeId && input.ciTypeId !== "all") {
    query = query.eq("ci_type_id", input.ciTypeId);
  }
  const cleanSearch = input.query?.trim();
  if (cleanSearch) {
    query = query.or(
      `name.ilike.%${cleanSearch}%,code.ilike.%${cleanSearch}%`
    );
  }

  const { data, count, error } = await query;
  if (error || !data) {
    return { ok: false as const, items: [] as CiSearchResultItem[], total: 0 };
  }

  const items: CiSearchResultItem[] = data.map((row) => {
    const ciType = Array.isArray(row.ci_types) ? row.ci_types[0] : row.ci_types;
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      ciTypeName: ciType?.name ?? "Outro",
      ciCategory: ciType?.category ?? "Infraestrutura",
      operationalStatus: row.operational_status,
    };
  });

  return { ok: true as const, items, total: count ?? items.length };
}

export async function createCiRelationshipsBatchAction(input: {
  sourceCiId: string;
  targetCiIds: string[];
  relationshipType: CiRelationshipType;
  description?: string;
  notes?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }

  if (!hasPermission(ctx.activeOrganization.role, "cmdb:write")) {
    return {
      ok: false as const,
      error: "Você não possui permissão para registrar relacionamentos.",
    };
  }

  const uniqueTargets = Array.from(new Set(input.targetCiIds)).filter(
    (id) => id && id !== input.sourceCiId
  );

  if (uniqueTargets.length === 0) {
    return {
      ok: false as const,
      error:
        "Selecione pelo menos um item de destino válido (diferente do item atual).",
    };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const expectedIds = [input.sourceCiId, ...uniqueTargets];
  const { data: cis } = await supabase
    .from("configuration_items")
    .select("id")
    .eq("organization_id", orgId)
    .in("id", expectedIds);

  if (!cis || cis.length !== expectedIds.length) {
    return {
      ok: false as const,
      error: "Um ou mais itens selecionados não pertencem à organização ativa.",
    };
  }

  const rows = uniqueTargets.map((targetId) => ({
    organization_id: orgId,
    source_ci_id: input.sourceCiId,
    target_ci_id: targetId,
    relationship_type: input.relationshipType,
    description: input.description?.trim() || null,
    notes: input.notes?.trim() || null,
    status: "active" as const,
    created_by: ctx.user.id,
  }));

  const { error } = await supabase.from("ci_relationships").insert(rows);

  if (error) {
    return {
      ok: false as const,
      error: error.message.includes("unique")
        ? "Um ou mais relacionamentos selecionados já estão registrados."
        : "Não foi possível registrar os relacionamentos.",
    };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "CREATE_CI_RELATIONSHIP",
    entityType: "configuration_item",
    entityId: input.sourceCiId,
    description: `${uniqueTargets.length} relacionamento(s) "${input.relationshipType}" criado(s).`,
    metadata: {
      sourceCiId: input.sourceCiId,
      targetCiIds: uniqueTargets,
      relationshipType: input.relationshipType,
    },
  });

  revalidatePath(`/cmdb/${input.sourceCiId}`);
  for (const tid of uniqueTargets) {
    revalidatePath(`/cmdb/${tid}`);
  }
  return { ok: true as const };
}

export async function deleteCiRelationshipAction(
  relationshipId: string,
  currentCiId: string
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }

  if (!hasPermission(ctx.activeOrganization.role, "cmdb:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: deleted, error } = await supabase
    .from("ci_relationships")
    .delete()
    .eq("id", relationshipId)
    .eq("organization_id", orgId)
    .select("id, relationship_type, source_ci_id, target_ci_id")
    .maybeSingle();

  if (error || !deleted) {
    return { ok: false as const, error: "Não foi possível remover o relacionamento." };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "DELETE_CI_RELATIONSHIP",
    entityType: "configuration_item",
    entityId: currentCiId,
    description: `Relacionamento "${deleted.relationship_type}" removido.`,
    metadata: {
      relationshipId,
      sourceCiId: deleted.source_ci_id,
      targetCiId: deleted.target_ci_id,
    },
  });

  revalidatePath(`/cmdb/${currentCiId}`);
  return { ok: true as const };
}
