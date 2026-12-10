"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import { isValidLifecycleTransition } from "@/modules/assets/constants";
import {
  AssetLifecycleStatus,
  AssetMaintenanceStatus,
  AssetMaintenanceType,
  AssetMovementType,
  AssetPatrimonialStatus,
  AssetUsageStatus,
} from "@/types/database";

export interface AssetFormPayload {
  name: string;
  assetTag: string;
  internalCode?: string;
  categoryId: string;
  subcategory?: string;
  description?: string;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  externalId?: string;
  ciId?: string;
  createLinkedCi?: boolean;
  supplierId?: string;
  acquisitionDate?: string;
  receiptDate?: string;
  purchaseOrder?: string;
  invoiceNumber?: string;
  acquisitionValue?: string;
  currency?: string;
  acquisitionDepartment?: string;
  originalValue?: string;
  currentValue?: string;
  depreciationMethod?: string;
  usefulLifeMonths?: string;
  depreciationStartDate?: string;
  residualValue?: string;
  accountingStatus?: string;
  hasWarranty?: boolean;
  warrantyStartDate?: string;
  warrantyEndDate?: string;
  warrantyProvider?: string;
  contractName?: string;
  contractNumber?: string;
  contractStartDate?: string;
  contractEndDate?: string;
  contractValue?: string;
  coverageType?: string;
  supportType?: string;
  sla?: string;
  warrantyNotes?: string;
  department?: string;
  costCenter?: string;
  assignedUserId?: string;
  teamName?: string;
  managerUserId?: string;
  country?: string;
  state?: string;
  city?: string;
  siteUnit?: string;
  building?: string;
  floor?: string;
  room?: string;
  rackPosition?: string;
  patrimonialStatus: AssetPatrimonialStatus;
  usageStatus: AssetUsageStatus;
  lifecycleStatus: AssetLifecycleStatus;
  notes?: string;
}

function toNumberOrNull(raw: string | undefined): number | null {
  if (!raw || !raw.trim()) return null;
  const n = Number(raw.replace(",", "."));
  return Number.isNaN(n) ? null : n;
}

function toIntOrNull(raw: string | undefined): number | null {
  if (!raw || !raw.trim()) return null;
  const n = parseInt(raw, 10);
  return Number.isNaN(n) ? null : n;
}

function toDateOrNull(raw: string | undefined): string | null {
  const clean = raw?.trim();
  return clean ? clean : null;
}

async function validateMemberInOrg(
  organizationId: string,
  userId: string | undefined
): Promise<string | null> {
  const clean = userId?.trim();
  if (!clean) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("organization_members")
    .select("user_id")
    .eq("organization_id", organizationId)
    .eq("user_id", clean)
    .eq("status", "active")
    .maybeSingle();
  return data ? clean : null;
}

export async function createAssetAction(payload: AssetFormPayload) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida ou sem organização ativa." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "assets:write")) {
    return { ok: false as const, error: "Permissão insuficiente para cadastrar ativos." };
  }

  const orgId = ctx.activeOrganization.id;
  const name = payload.name.trim();
  const assetTag = payload.assetTag.trim().toUpperCase();

  if (name.length < 2) {
    return { ok: false as const, error: "Informe um nome válido para o ativo." };
  }
  if (assetTag.length < 2) {
    return { ok: false as const, error: "Informe o número patrimonial." };
  }
  if (!payload.categoryId) {
    return { ok: false as const, error: "Selecione a categoria do ativo." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: category } = await supabase
    .from("asset_categories")
    .select("id, name, default_ci_type_id")
    .eq("id", payload.categoryId)
    .maybeSingle();

  if (!category) {
    return { ok: false as const, error: "Categoria de ativo inválida." };
  }

  let linkedCiId: string | null = payload.ciId?.trim() || null;

  if (linkedCiId) {
    const { data: ciCheck } = await supabase
      .from("configuration_items")
      .select("id")
      .eq("id", linkedCiId)
      .eq("organization_id", orgId)
      .maybeSingle();

    if (!ciCheck) {
      return {
        ok: false as const,
        error: "O Configuration Item selecionado não pertence à organização ativa.",
      };
    }
  } else if (
    payload.createLinkedCi &&
    category.default_ci_type_id &&
    hasPermission(ctx.activeOrganization.role, "cmdb:write")
  ) {
    const ciCode = `CI-${assetTag.replace(/[^A-Z0-9_-]/g, "-")}`.slice(0, 48);
    const { data: createdCi, error: ciErr } = await supabase
      .from("configuration_items")
      .insert({
        organization_id: orgId,
        ci_type_id: category.default_ci_type_id,
        code: ciCode,
        name,
        manufacturer: payload.manufacturer?.trim() || null,
        model: payload.model?.trim() || null,
        serial_number: payload.serialNumber?.trim() || null,
        department: payload.department?.trim() || null,
        city: payload.city?.trim() || null,
        site_unit: payload.siteUnit?.trim() || null,
        created_by: ctx.user.id,
        updated_by: ctx.user.id,
      })
      .select("id")
      .single();

    if (!ciErr && createdCi) {
      linkedCiId = createdCi.id;
    }
  }

  const [validAssigned, validManager] = await Promise.all([
    validateMemberInOrg(orgId, payload.assignedUserId),
    validateMemberInOrg(orgId, payload.managerUserId),
  ]);

  const { data: created, error } = await supabase
    .from("assets")
    .insert({
      organization_id: orgId,
      category_id: category.id,
      ci_id: linkedCiId,
      supplier_id: payload.supplierId?.trim() || null,
      name,
      asset_tag: assetTag,
      internal_code: payload.internalCode?.trim() || null,
      subcategory: payload.subcategory?.trim() || null,
      description: payload.description?.trim() || null,
      manufacturer: payload.manufacturer?.trim() || null,
      model: payload.model?.trim() || null,
      serial_number: payload.serialNumber?.trim() || null,
      external_id: payload.externalId?.trim() || null,
      acquisition_date: toDateOrNull(payload.acquisitionDate),
      receipt_date: toDateOrNull(payload.receiptDate),
      purchase_order: payload.purchaseOrder?.trim() || null,
      invoice_number: payload.invoiceNumber?.trim() || null,
      acquisition_value: toNumberOrNull(payload.acquisitionValue),
      currency: payload.currency?.trim() || "BRL",
      acquisition_department: payload.acquisitionDepartment?.trim() || null,
      original_value: toNumberOrNull(payload.originalValue),
      current_value: toNumberOrNull(payload.currentValue),
      depreciation_method: payload.depreciationMethod?.trim() || null,
      useful_life_months: toIntOrNull(payload.usefulLifeMonths),
      depreciation_start_date: toDateOrNull(payload.depreciationStartDate),
      residual_value: toNumberOrNull(payload.residualValue),
      accounting_status: payload.accountingStatus?.trim() || null,
      has_warranty: Boolean(payload.hasWarranty),
      warranty_start_date: toDateOrNull(payload.warrantyStartDate),
      warranty_end_date: toDateOrNull(payload.warrantyEndDate),
      warranty_provider: payload.warrantyProvider?.trim() || null,
      contract_name: payload.contractName?.trim() || null,
      contract_number: payload.contractNumber?.trim() || null,
      contract_start_date: toDateOrNull(payload.contractStartDate),
      contract_end_date: toDateOrNull(payload.contractEndDate),
      contract_value: toNumberOrNull(payload.contractValue),
      coverage_type: payload.coverageType?.trim() || null,
      support_type: payload.supportType?.trim() || null,
      sla: payload.sla?.trim() || null,
      warranty_notes: payload.warrantyNotes?.trim() || null,
      department: payload.department?.trim() || null,
      cost_center: payload.costCenter?.trim() || null,
      assigned_user_id: validAssigned,
      team_name: payload.teamName?.trim() || null,
      manager_user_id: validManager,
      country: payload.country?.trim() || "Brasil",
      state: payload.state?.trim() || null,
      city: payload.city?.trim() || null,
      site_unit: payload.siteUnit?.trim() || null,
      building: payload.building?.trim() || null,
      floor: payload.floor?.trim() || null,
      room: payload.room?.trim() || null,
      rack_position: payload.rackPosition?.trim() || null,
      patrimonial_status: payload.patrimonialStatus,
      usage_status: payload.usageStatus,
      lifecycle_status: payload.lifecycleStatus,
      notes: payload.notes?.trim() || null,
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
        error: `Já existe um ativo com o número patrimonial "${assetTag}" nesta organização.`,
      };
    }
    return {
      ok: false as const,
      error: error?.message || "Não foi possível cadastrar o ativo.",
    };
  }

  await supabase.from("asset_movements").insert({
    organization_id: orgId,
    asset_id: created.id,
    movement_type: validAssigned ? "assignment" : "lifecycle_change",
    new_user_id: validAssigned,
    new_department: payload.department?.trim() || null,
    new_location:
      [payload.siteUnit, payload.building, payload.city]
        .filter(Boolean)
        .join(", ") || null,
    new_lifecycle_status: payload.lifecycleStatus,
    reason: "Cadastro inicial do ativo",
    performed_by: ctx.user.id,
  });

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "CREATE_ASSET",
    entityType: "asset",
    entityId: created.id,
    description: `Ativo "${name}" (${assetTag}) cadastrado.`,
    metadata: { assetTag, category: category.name, linkedCiId },
  });

  revalidatePath("/assets");
  revalidatePath("/cmdb");
  return { ok: true as const, assetId: created.id };
}

export async function updateAssetAction(
  assetId: string,
  payload: AssetFormPayload
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "assets:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: current } = await supabase
    .from("assets")
    .select("id, lifecycle_status")
    .eq("id", assetId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!current) {
    return { ok: false as const, error: "Ativo não encontrado." };
  }

  if (
    !isValidLifecycleTransition(
      current.lifecycle_status,
      payload.lifecycleStatus
    )
  ) {
    return {
      ok: false as const,
      error: `Transição de ciclo de vida não permitida (${current.lifecycle_status} → ${payload.lifecycleStatus}).`,
    };
  }

  const name = payload.name.trim();
  const assetTag = payload.assetTag.trim().toUpperCase();

  const [validAssigned, validManager] = await Promise.all([
    validateMemberInOrg(orgId, payload.assignedUserId),
    validateMemberInOrg(orgId, payload.managerUserId),
  ]);

  const { error } = await supabase
    .from("assets")
    .update({
      category_id: payload.categoryId,
      ci_id: payload.ciId?.trim() || null,
      supplier_id: payload.supplierId?.trim() || null,
      name,
      asset_tag: assetTag,
      internal_code: payload.internalCode?.trim() || null,
      subcategory: payload.subcategory?.trim() || null,
      description: payload.description?.trim() || null,
      manufacturer: payload.manufacturer?.trim() || null,
      model: payload.model?.trim() || null,
      serial_number: payload.serialNumber?.trim() || null,
      external_id: payload.externalId?.trim() || null,
      acquisition_date: toDateOrNull(payload.acquisitionDate),
      receipt_date: toDateOrNull(payload.receiptDate),
      purchase_order: payload.purchaseOrder?.trim() || null,
      invoice_number: payload.invoiceNumber?.trim() || null,
      acquisition_value: toNumberOrNull(payload.acquisitionValue),
      currency: payload.currency?.trim() || "BRL",
      acquisition_department: payload.acquisitionDepartment?.trim() || null,
      original_value: toNumberOrNull(payload.originalValue),
      current_value: toNumberOrNull(payload.currentValue),
      depreciation_method: payload.depreciationMethod?.trim() || null,
      useful_life_months: toIntOrNull(payload.usefulLifeMonths),
      depreciation_start_date: toDateOrNull(payload.depreciationStartDate),
      residual_value: toNumberOrNull(payload.residualValue),
      accounting_status: payload.accountingStatus?.trim() || null,
      has_warranty: Boolean(payload.hasWarranty),
      warranty_start_date: toDateOrNull(payload.warrantyStartDate),
      warranty_end_date: toDateOrNull(payload.warrantyEndDate),
      warranty_provider: payload.warrantyProvider?.trim() || null,
      contract_name: payload.contractName?.trim() || null,
      contract_number: payload.contractNumber?.trim() || null,
      contract_start_date: toDateOrNull(payload.contractStartDate),
      contract_end_date: toDateOrNull(payload.contractEndDate),
      contract_value: toNumberOrNull(payload.contractValue),
      coverage_type: payload.coverageType?.trim() || null,
      support_type: payload.supportType?.trim() || null,
      sla: payload.sla?.trim() || null,
      warranty_notes: payload.warrantyNotes?.trim() || null,
      department: payload.department?.trim() || null,
      cost_center: payload.costCenter?.trim() || null,
      assigned_user_id: validAssigned,
      team_name: payload.teamName?.trim() || null,
      manager_user_id: validManager,
      country: payload.country?.trim() || "Brasil",
      state: payload.state?.trim() || null,
      city: payload.city?.trim() || null,
      site_unit: payload.siteUnit?.trim() || null,
      building: payload.building?.trim() || null,
      floor: payload.floor?.trim() || null,
      room: payload.room?.trim() || null,
      rack_position: payload.rackPosition?.trim() || null,
      patrimonial_status: payload.patrimonialStatus,
      usage_status: payload.usageStatus,
      lifecycle_status: payload.lifecycleStatus,
      notes: payload.notes?.trim() || null,
      updated_by: ctx.user.id,
    })
    .eq("id", assetId)
    .eq("organization_id", orgId);

  if (error) {
    return {
      ok: false as const,
      error: error.message || "Não foi possível atualizar o ativo.",
    };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "UPDATE_ASSET",
    entityType: "asset",
    entityId: assetId,
    description: `Ativo "${name}" (${assetTag}) atualizado.`,
    metadata: { assetTag, lifecycleStatus: payload.lifecycleStatus },
  });

  revalidatePath("/assets");
  revalidatePath(`/assets/${assetId}`);
  return { ok: true as const };
}

export async function linkAssetToCiAction(assetId: string, ciId: string | null) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "assets:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("assets")
    .update({ ci_id: ciId, updated_by: ctx.user.id })
    .eq("id", assetId)
    .eq("organization_id", orgId);

  if (error) {
    return {
      ok: false as const,
      error:
        "Não foi possível vincular o CI. Verifique se ele já está associado a outro ativo ou se pertence à organização.",
    };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: ciId ? "LINK_ASSET_CI" : "UNLINK_ASSET_CI",
    entityType: "asset",
    entityId: assetId,
    description: ciId
      ? "Ativo vinculado a um Configuration Item."
      : "Vínculo com Configuration Item removido.",
    metadata: { ciId },
  });

  revalidatePath("/assets");
  revalidatePath(`/assets/${assetId}`);
  revalidatePath("/cmdb");
  return { ok: true as const };
}

export async function registerAssetMovementAction(input: {
  assetId: string;
  movementType: AssetMovementType;
  newUserId?: string;
  newDepartment?: string;
  newSiteUnit?: string;
  newCity?: string;
  newBuilding?: string;
  newLifecycleStatus?: AssetLifecycleStatus;
  reason: string;
  notes?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "assets:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: asset } = await supabase
    .from("assets")
    .select(
      "id, asset_tag, assigned_user_id, department, site_unit, building, city, lifecycle_status"
    )
    .eq("id", input.assetId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!asset) {
    return { ok: false as const, error: "Ativo não encontrado." };
  }

  const targetLifecycle = input.newLifecycleStatus ?? asset.lifecycle_status;
  if (!isValidLifecycleTransition(asset.lifecycle_status, targetLifecycle)) {
    return {
      ok: false as const,
      error: `Transição inválida: ${asset.lifecycle_status} → ${targetLifecycle}.`,
    };
  }

  const nextUserId =
    input.movementType === "return"
      ? null
      : input.newUserId !== undefined
        ? await validateMemberInOrg(orgId, input.newUserId)
        : asset.assigned_user_id;

  const nextDept =
    input.newDepartment !== undefined
      ? input.newDepartment.trim() || null
      : asset.department;
  const nextSite =
    input.newSiteUnit !== undefined
      ? input.newSiteUnit.trim() || null
      : asset.site_unit;
  const nextBuilding =
    input.newBuilding !== undefined
      ? input.newBuilding.trim() || null
      : asset.building;
  const nextCity =
    input.newCity !== undefined ? input.newCity.trim() || null : asset.city;

  const prevLocationStr =
    [asset.site_unit, asset.building, asset.city].filter(Boolean).join(", ") ||
    null;
  const nextLocationStr =
    [nextSite, nextBuilding, nextCity].filter(Boolean).join(", ") || null;

  const { error: movErr } = await supabase.from("asset_movements").insert({
    organization_id: orgId,
    asset_id: asset.id,
    movement_type: input.movementType,
    previous_user_id: asset.assigned_user_id,
    new_user_id: nextUserId,
    previous_department: asset.department,
    new_department: nextDept,
    previous_location: prevLocationStr,
    new_location: nextLocationStr,
    previous_lifecycle_status: asset.lifecycle_status,
    new_lifecycle_status: targetLifecycle,
    reason: input.reason.trim(),
    notes: input.notes?.trim() || null,
    performed_by: ctx.user.id,
  });

  if (movErr) {
    return { ok: false as const, error: "Não foi possível registrar a movimentação." };
  }

  await supabase
    .from("assets")
    .update({
      assigned_user_id: nextUserId,
      department: nextDept,
      site_unit: nextSite,
      building: nextBuilding,
      city: nextCity,
      lifecycle_status: targetLifecycle,
      patrimonial_status:
        targetLifecycle === "disposed"
          ? "disposed"
          : targetLifecycle === "written_off"
            ? "written_off"
            : "active",
      usage_status:
        targetLifecycle === "in_use"
          ? "in_use"
          : targetLifecycle === "in_maintenance"
            ? "maintenance"
            : targetLifecycle === "returned"
              ? "returned"
              : targetLifecycle === "disposed"
                ? "disposed"
                : "available",
      updated_by: ctx.user.id,
    })
    .eq("id", asset.id)
    .eq("organization_id", orgId);

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "ASSET_MOVEMENT",
    entityType: "asset",
    entityId: asset.id,
    description: `Movimentação (${input.movementType}) no ativo ${asset.asset_tag}: ${input.reason}`,
    metadata: {
      movementType: input.movementType,
      previousLifecycle: asset.lifecycle_status,
      newLifecycle: targetLifecycle,
    },
  });

  revalidatePath("/assets");
  revalidatePath(`/assets/${asset.id}`);
  return { ok: true as const };
}

export async function createMaintenanceAction(input: {
  assetId: string;
  maintenanceType: AssetMaintenanceType;
  openedAt?: string;
  supplierId?: string;
  technicianName?: string;
  problemDescription: string;
  cost?: string;
  notes?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "assets:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: created, error } = await supabase
    .from("asset_maintenances")
    .insert({
      organization_id: orgId,
      asset_id: input.assetId,
      maintenance_type: input.maintenanceType,
      opened_at: input.openedAt || new Date().toISOString().slice(0, 10),
      supplier_id: input.supplierId?.trim() || null,
      technician_name: input.technicianName?.trim() || null,
      problem_description: input.problemDescription.trim(),
      cost: toNumberOrNull(input.cost),
      status: "open",
      notes: input.notes?.trim() || null,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    return { ok: false as const, error: "Não foi possível registrar a manutenção." };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "CREATE_ASSET_MAINTENANCE",
    entityType: "asset",
    entityId: input.assetId,
    description: `Manutenção ${input.maintenanceType} aberta: ${input.problemDescription}`,
  });

  revalidatePath(`/assets/${input.assetId}`);
  return { ok: true as const };
}

export async function updateMaintenanceStatusAction(input: {
  maintenanceId: string;
  assetId: string;
  status: AssetMaintenanceStatus;
  servicePerformed?: string;
  partsReplaced?: string;
  cost?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "assets:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const today = new Date().toISOString().slice(0, 10);
  const { error } = await supabase
    .from("asset_maintenances")
    .update({
      status: input.status,
      started_at: input.status === "in_progress" ? today : undefined,
      completed_at: input.status === "completed" ? today : undefined,
      service_performed: input.servicePerformed?.trim() || null,
      parts_replaced: input.partsReplaced?.trim() || null,
      cost: toNumberOrNull(input.cost),
    })
    .eq("id", input.maintenanceId)
    .eq("organization_id", orgId);

  if (error) {
    return { ok: false as const, error: "Não foi possível atualizar a manutenção." };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "UPDATE_ASSET_MAINTENANCE",
    entityType: "asset",
    entityId: input.assetId,
    description: `Manutenção atualizada para status "${input.status}".`,
  });

  revalidatePath(`/assets/${input.assetId}`);
  return { ok: true as const };
}

export async function createSupplierAction(input: {
  corporateName: string;
  tradeName?: string;
  taxId?: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "assets:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  const orgId = ctx.activeOrganization.id;
  const corporateName = input.corporateName.trim();
  if (corporateName.length < 2) {
    return { ok: false as const, error: "Informe o nome empresarial do fornecedor." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("asset_suppliers")
    .insert({
      organization_id: orgId,
      corporate_name: corporateName,
      trade_name: input.tradeName?.trim() || null,
      tax_id: input.taxId?.trim() || null,
      contact_name: input.contactName?.trim() || null,
      email: input.email?.trim() || null,
      phone: input.phone?.trim() || null,
      address: input.address?.trim() || null,
      notes: input.notes?.trim() || null,
      status: "active",
    })
    .select("id")
    .single();

  if (error || !created) {
    const msg = error?.message?.toLowerCase() ?? "";
    if (msg.includes("duplicate") || msg.includes("unique")) {
      return { ok: false as const, error: "Este fornecedor já está cadastrado." };
    }
    return { ok: false as const, error: "Não foi possível cadastrar o fornecedor." };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "CREATE_ASSET_SUPPLIER",
    entityType: "asset_supplier",
    entityId: created.id,
    description: `Fornecedor "${corporateName}" cadastrado.`,
  });

  revalidatePath("/assets");
  return { ok: true as const, supplierId: created.id };
}

export async function importAssetsCsvAction(
  rows: Array<{
    assetTag: string;
    name: string;
    categorySlug: string;
    manufacturer?: string;
    model?: string;
    serialNumber?: string;
    department?: string;
    city?: string;
    acquisitionValue?: number;
  }>
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "assets:write")) {
    return { ok: false as const, error: "Permissão insuficiente para importar ativos." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const [{ data: categories }, { data: existingTags }] = await Promise.all([
    supabase.from("asset_categories").select("id, slug"),
    supabase.from("assets").select("asset_tag").eq("organization_id", orgId),
  ]);

  const catBySlug = new Map((categories ?? []).map((c) => [c.slug, c.id]));
  const fallbackCatId =
    catBySlug.get("other_it_equipment") ?? categories?.[0]?.id;
  const existingSet = new Set(
    (existingTags ?? []).map((t) => t.asset_tag.toUpperCase())
  );

  if (!fallbackCatId) {
    return { ok: false as const, error: "Nenhuma categoria de ativo disponível." };
  }

  const toInsert: Array<{
    organization_id: string;
    category_id: string;
    asset_tag: string;
    name: string;
    manufacturer: string | null;
    model: string | null;
    serial_number: string | null;
    department: string | null;
    city: string | null;
    acquisition_value: number | null;
    lifecycle_status: AssetLifecycleStatus;
    created_by: string;
    updated_by: string;
  }> = [];

  const skippedDuplicates: string[] = [];

  for (const r of rows) {
    const tag = r.assetTag.trim().toUpperCase();
    if (!tag || !r.name.trim()) continue;
    if (existingSet.has(tag)) {
      skippedDuplicates.push(tag);
      continue;
    }
    existingSet.add(tag);
    toInsert.push({
      organization_id: orgId,
      category_id: catBySlug.get(r.categorySlug) ?? fallbackCatId,
      asset_tag: tag,
      name: r.name.trim(),
      manufacturer: r.manufacturer?.trim() || null,
      model: r.model?.trim() || null,
      serial_number: r.serialNumber?.trim() || null,
      department: r.department?.trim() || null,
      city: r.city?.trim() || null,
      acquisition_value: r.acquisitionValue ?? null,
      lifecycle_status: "available",
      created_by: ctx.user.id,
      updated_by: ctx.user.id,
    });
  }

  if (toInsert.length > 0) {
    const { error } = await supabase.from("assets").insert(toInsert);
    if (error) {
      return { ok: false as const, error: "Erro ao gravar ativos importados." };
    }

    await recordAuditLog({
      organizationId: orgId,
      userId: ctx.user.id,
      action: "IMPORT_ASSETS_CSV",
      entityType: "asset",
      description: `Importação CSV: ${toInsert.length} ativo(s) cadastrado(s), ${skippedDuplicates.length} duplicado(s) ignorado(s).`,
      metadata: { imported: toInsert.length, skipped: skippedDuplicates.length },
    });
  }

  revalidatePath("/assets");
  return {
    ok: true as const,
    importedCount: toInsert.length,
    skippedDuplicates,
  };
}
