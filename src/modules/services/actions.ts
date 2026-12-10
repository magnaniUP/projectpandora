"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import {
  CiCriticality,
  ServiceCatalogStatus,
  ServiceOfferingStatus,
  ServiceScope,
} from "@/types/database";
import { SERVICE_TRANSITIONS } from "./constants";

async function generateServiceCode(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  orgId: string
): Promise<string> {
  const { count } = await supabase
    .from("service_catalog_items")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", orgId);
  const seq = ((count ?? 0) + 1).toString().padStart(3, "0");
  const suffix = Math.floor(Math.random() * 90 + 10);
  return `SRV-${seq}-${suffix}`;
}

export async function createServiceCatalogItemAction(input: {
  name: string;
  shortDescription: string;
  detailedDescription?: string;
  categoryId?: string;
  categoryName: string;
  subcategory?: string;
  serviceScope: ServiceScope;
  targetAudience: string;
  businessArea?: string;
  businessValue?: string;
  criticality: CiCriticality;
  serviceOwnerId?: string;
  technicalOwnerId?: string;
  supportTeam?: string;
  supportChannel?: string;
  operationHours?: string;
  supportHours?: string;
  maintenanceWindow?: string;
  configuredAvailability?: string;
  ciId?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "services:write")) {
    return { ok: false as const, error: "Sem permissão para criar serviços." };
  }

  const name = input.name.trim();
  const shortDescription = input.shortDescription.trim();
  if (!name || !shortDescription) {
    return { ok: false as const, error: "Informe nome e descrição resumida." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const serviceCode = await generateServiceCode(supabase, orgId);

  const { data: created, error } = await supabase
    .from("service_catalog_items")
    .insert({
      organization_id: orgId,
      service_code: serviceCode,
      name,
      short_description: shortDescription,
      detailed_description: input.detailedDescription?.trim() || null,
      category_id: input.categoryId || null,
      category_name: input.categoryName || "Sistemas e Aplicações",
      subcategory: input.subcategory?.trim() || null,
      service_scope: input.serviceScope,
      target_audience: input.targetAudience.trim() || "Colaboradores",
      business_area: input.businessArea?.trim() || null,
      business_value: input.businessValue?.trim() || null,
      criticality: input.criticality,
      status: "draft",
      service_owner_id: input.serviceOwnerId || null,
      technical_owner_id: input.technicalOwnerId || null,
      support_team: input.supportTeam?.trim() || null,
      support_channel: input.supportChannel?.trim() || null,
      operation_hours: input.operationHours?.trim() || "24x7",
      support_hours: input.supportHours?.trim() || "Seg-Sex 08h-18h",
      maintenance_window: input.maintenanceWindow?.trim() || null,
      configured_availability:
        input.configuredAvailability?.trim() ||
        "99.5% (configurada — não monitorada em tempo real)",
      ci_id: input.ciId || null,
      created_by: ctx.user.id,
      updated_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    return {
      ok: false as const,
      error: error?.message ?? "Erro ao criar serviço.",
    };
  }

  await supabase.from("service_catalog_history").insert({
    organization_id: orgId,
    service_id: created.id,
    previous_status: null,
    new_status: "draft",
    notes: "Serviço cadastrado no catálogo.",
    actor_id: ctx.user.id,
  });

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "SERVICE_CATALOG_CREATED",
    entityType: "service_catalog_item",
    entityId: created.id,
    description: `Serviço ${serviceCode} "${name}" criado.`,
  });

  revalidatePath("/services");
  return { ok: true as const, id: created.id, serviceCode };
}

export async function transitionServiceStatusAction(input: {
  serviceId: string;
  targetStatus: ServiceCatalogStatus;
  notes?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  const role = ctx.activeOrganization.role;
  if (!hasPermission(role, "services:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }
  if (
    (input.targetStatus === "published" ||
      input.targetStatus === "suspended" ||
      input.targetStatus === "discontinued") &&
    !hasPermission(role, "services:publish")
  ) {
    return {
      ok: false as const,
      error: "Sem permissão para publicar, suspender ou descontinuar serviços.",
    };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: srv } = await supabase
    .from("service_catalog_items")
    .select("id, status, service_code")
    .eq("id", input.serviceId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!srv) return { ok: false as const, error: "Serviço não encontrado." };

  const allowed = SERVICE_TRANSITIONS[srv.status] ?? [];
  if (!allowed.includes(input.targetStatus)) {
    return {
      ok: false as const,
      error: `Transição inválida de "${srv.status}" para "${input.targetStatus}".`,
    };
  }

  const { error } = await supabase
    .from("service_catalog_items")
    .update({
      status: input.targetStatus,
      published_at:
        input.targetStatus === "published" ? new Date().toISOString() : undefined,
      updated_by: ctx.user.id,
    })
    .eq("id", srv.id)
    .eq("organization_id", orgId);

  if (error) return { ok: false as const, error: error.message };

  await supabase.from("service_catalog_history").insert({
    organization_id: orgId,
    service_id: srv.id,
    previous_status: srv.status,
    new_status: input.targetStatus,
    notes: input.notes?.trim() || null,
    actor_id: ctx.user.id,
  });

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "SERVICE_STATUS_CHANGED",
    entityType: "service_catalog_item",
    entityId: srv.id,
    description: `Serviço ${srv.service_code}: ${srv.status} -> ${input.targetStatus}.`,
  });

  revalidatePath("/services");
  revalidatePath(`/services/${srv.id}`);
  return { ok: true as const };
}

export async function createServiceOfferingAction(input: {
  serviceId: string;
  name: string;
  description?: string;
  eligibleAudience?: string;
  serviceConditions?: string;
  supportHours?: string;
  informedAvailability?: string;
  criticality: CiCriticality;
  supportChannel?: string;
  slaPolicyId?: string;
  publishImmediately?: boolean;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "services:write")) {
    return { ok: false as const, error: "Sem permissão para criar ofertas." };
  }

  const name = input.name.trim();
  if (!name) return { ok: false as const, error: "Informe o nome da oferta." };

  const status: ServiceOfferingStatus = input.publishImmediately
    ? "published"
    : "draft";

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("service_offerings").insert({
    organization_id: orgId,
    service_id: input.serviceId,
    name,
    description: input.description?.trim() || null,
    eligible_audience: input.eligibleAudience?.trim() || "Colaboradores",
    service_conditions: input.serviceConditions?.trim() || null,
    support_hours: input.supportHours?.trim() || "Seg-Sex 08h-18h",
    informed_availability: input.informedAvailability?.trim() || "99.5%",
    criticality: input.criticality,
    support_channel: input.supportChannel?.trim() || "Portal ITSM",
    sla_policy_id: input.slaPolicyId || null,
    status,
    created_by: ctx.user.id,
  });

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "SERVICE_OFFERING_CREATED",
    entityType: "service_offering",
    entityId: input.serviceId,
    description: `Oferta "${name}" adicionada ao serviço.`,
  });

  revalidatePath("/services");
  revalidatePath(`/services/${input.serviceId}`);
  return { ok: true as const };
}

export async function createServiceCategoryAction(input: { name: string }) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "services:manage_categories")) {
    return { ok: false as const, error: "Sem permissão para gerenciar categorias." };
  }

  const name = input.name.trim();
  if (!name) return { ok: false as const, error: "Informe o nome da categoria." };

  const slug = `${name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")}_${Date.now().toString(36).slice(-3)}`;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("service_categories").insert({
    organization_id: ctx.activeOrganization.id,
    slug,
    name,
    is_active: true,
    sort_order: 200,
  });

  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/services");
  return { ok: true as const };
}

export async function toggleServiceCategoryAction(
  categoryId: string,
  isActive: boolean
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "services:manage_categories")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("service_categories")
    .update({ is_active: isActive })
    .eq("id", categoryId)
    .eq("organization_id", ctx.activeOrganization.id);

  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/services");
  return { ok: true as const };
}
