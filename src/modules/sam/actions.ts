"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import {
  CiCriticality,
  CiEnvironment,
  LicenseRecipientType,
  SaasSubscriptionStatus,
  SoftwareCategory,
  SoftwareInstallationSource,
  SoftwareInstallationStatus,
  SoftwareLicenseModality,
  SoftwareLicenseStatus,
} from "@/types/database";

function toNumOrNull(raw: string | undefined): number | null {
  if (!raw || !raw.trim()) return null;
  const n = Number(raw.replace(",", "."));
  return Number.isNaN(n) ? null : n;
}

function toIntOrZero(raw: string | undefined): number {
  if (!raw || !raw.trim()) return 0;
  const n = parseInt(raw, 10);
  return Number.isNaN(n) || n < 0 ? 0 : n;
}

export async function createSoftwareProductAction(input: {
  commercialName: string;
  productName: string;
  publisher: string;
  category: SoftwareCategory;
  description?: string;
  internalCode?: string;
  version?: string;
  edition?: string;
  compatibleOs?: string;
  platform?: string;
  deploymentType?: string;
  department?: string;
  criticality: CiCriticality;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "sam:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  const commercialName = input.commercialName.trim();
  const productName = input.productName.trim();
  const publisher = input.publisher.trim();

  if (commercialName.length < 2 || productName.length < 2 || publisher.length < 2) {
    return {
      ok: false as const,
      error: "Nome comercial, nome do produto e fabricante são obrigatórios.",
    };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: created, error } = await supabase
    .from("software_products")
    .insert({
      organization_id: orgId,
      commercial_name: commercialName,
      product_name: productName,
      publisher,
      category: input.category,
      description: input.description?.trim() || null,
      internal_code: input.internalCode?.trim().toUpperCase() || null,
      version: input.version?.trim() || null,
      edition: input.edition?.trim() || null,
      compatible_os: input.compatibleOs?.trim() || null,
      platform: input.platform?.trim() || null,
      deployment_type: input.deploymentType?.trim() || null,
      department: input.department?.trim() || null,
      criticality: input.criticality,
      status: "active",
      created_by: ctx.user.id,
      updated_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    return {
      ok: false as const,
      error: error?.message.includes("unique")
        ? "Já existe um produto com este código interno."
        : "Não foi possível cadastrar o produto de software.",
    };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "CREATE_SOFTWARE_PRODUCT",
    entityType: "software_product",
    entityId: created.id,
    description: `Produto "${commercialName}" (${publisher}) cadastrado no catálogo SAM.`,
  });

  revalidatePath("/software");
  return { ok: true as const, productId: created.id };
}

export async function updateSoftwareProductAction(
  productId: string,
  input: {
    commercialName: string;
    productName: string;
    publisher: string;
    category: SoftwareCategory;
    description?: string;
    version?: string;
    criticality: CiCriticality;
  }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "sam:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  const commercialName = input.commercialName.trim();
  const productName = input.productName.trim();
  const publisher = input.publisher.trim();
  if (commercialName.length < 2 || productName.length < 2 || publisher.length < 2) {
    return {
      ok: false as const,
      error: "Nome comercial, nome do produto e fabricante são obrigatórios.",
    };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("software_products")
    .update({
      commercial_name: commercialName,
      product_name: productName,
      publisher,
      category: input.category,
      description: input.description?.trim() || null,
      version: input.version?.trim() || null,
      criticality: input.criticality,
      updated_by: ctx.user.id,
    })
    .eq("id", productId)
    .eq("organization_id", orgId);

  if (error) {
    return {
      ok: false as const,
      error: "Não foi possível atualizar o produto de software.",
    };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "UPDATE_SOFTWARE_PRODUCT",
    entityType: "software_product",
    entityId: productId,
    description: `Produto "${commercialName}" (${publisher}) atualizado no catálogo SAM.`,
  });

  revalidatePath("/software");
  return { ok: true as const, productId };
}

export async function archiveSoftwareProductAction(productId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "sam:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("software_products")
    .update({ status: "archived", updated_by: ctx.user.id })
    .eq("id", productId)
    .eq("organization_id", orgId);

  if (error) {
    return { ok: false as const, error: "Não foi possível arquivar o produto." };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "ARCHIVE_SOFTWARE_PRODUCT",
    entityType: "software_product",
    entityId: productId,
    description: "Produto de software arquivado no catálogo SAM.",
  });

  revalidatePath("/software");
  return { ok: true as const };
}

export async function createInstallationAction(input: {
  productId: string;
  ciId: string;
  assignedUserId?: string;
  licenseId?: string;
  installedVersion?: string;
  edition?: string;
  environment: CiEnvironment;
  installedAt?: string;
  source: SoftwareInstallationSource;
  status: SoftwareInstallationStatus;
  notes?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "sam:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  if (!input.productId || !input.ciId) {
    return {
      ok: false as const,
      error: "Selecione o produto de software e o Configuration Item associado.",
    };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: created, error } = await supabase
    .from("software_installations")
    .insert({
      organization_id: orgId,
      product_id: input.productId,
      ci_id: input.ciId,
      assigned_user_id: input.assignedUserId?.trim() || null,
      license_id: input.licenseId?.trim() || null,
      installed_version: input.installedVersion?.trim() || null,
      edition: input.edition?.trim() || null,
      environment: input.environment,
      installed_at: input.installedAt?.trim() || null,
      source: input.source,
      status: input.status,
      notes: input.notes?.trim() || null,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    return {
      ok: false as const,
      error: error?.message || "Não foi possível registrar a instalação.",
    };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "CREATE_SOFTWARE_INSTALLATION",
    entityType: "software_installation",
    entityId: created.id,
    description: `Instalação registrada (origem: ${input.source}).`,
    metadata: { productId: input.productId, ciId: input.ciId, source: input.source },
  });

  revalidatePath("/software");
  return { ok: true as const };
}

export async function createLicenseAction(input: {
  productId: string;
  supplierId?: string;
  licenseName: string;
  contractReference?: string;
  modality: SoftwareLicenseModality;
  purchasedQty: string;
  contractedQty: string;
  upgradeRights?: boolean;
  downgradeRights?: boolean;
  transferRights?: boolean;
  acquisitionDate?: string;
  startDate?: string;
  endDate?: string;
  autoRenew?: boolean;
  status: SoftwareLicenseStatus;
  acquisitionValue?: string;
  recurringCost?: string;
  billingCycle: "monthly" | "quarterly" | "annual" | "one_time" | "other";
  contractNumber?: string;
  costCenter?: string;
  notes?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "sam:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  const licenseName = input.licenseName.trim();
  if (!input.productId || licenseName.length < 2) {
    return {
      ok: false as const,
      error: "Informe o produto de software e o nome da licença.",
    };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: created, error } = await supabase
    .from("software_licenses")
    .insert({
      organization_id: orgId,
      product_id: input.productId,
      supplier_id: input.supplierId?.trim() || null,
      license_name: licenseName,
      contract_reference: input.contractReference?.trim() || null,
      modality: input.modality,
      purchased_qty: toIntOrZero(input.purchasedQty),
      contracted_qty: toIntOrZero(input.contractedQty),
      upgrade_rights: Boolean(input.upgradeRights),
      downgrade_rights: Boolean(input.downgradeRights),
      transfer_rights: Boolean(input.transferRights),
      acquisition_date: input.acquisitionDate?.trim() || null,
      start_date: input.startDate?.trim() || null,
      end_date: input.endDate?.trim() || null,
      auto_renew: Boolean(input.autoRenew),
      status: input.status,
      acquisition_value: toNumOrNull(input.acquisitionValue),
      recurring_cost: toNumOrNull(input.recurringCost),
      billing_cycle: input.billingCycle,
      contract_number: input.contractNumber?.trim() || null,
      cost_center: input.costCenter?.trim() || null,
      notes: input.notes?.trim() || null,
      created_by: ctx.user.id,
      updated_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    return {
      ok: false as const,
      error: error?.message || "Não foi possível cadastrar a licença.",
    };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "CREATE_SOFTWARE_LICENSE",
    entityType: "software_license",
    entityId: created.id,
    description: `Licença "${licenseName}" cadastrada (${input.modality}).`,
  });

  revalidatePath("/software");
  return { ok: true as const };
}

export async function assignLicenseAction(input: {
  licenseId: string;
  recipientType: LicenseRecipientType;
  recipientUserId?: string;
  recipientCiId?: string;
  recipientLabel: string;
  notes?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "sam:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  const label = input.recipientLabel.trim();
  if (!input.licenseId || label.length < 2) {
    return {
      ok: false as const,
      error: "Selecione a licença e informe o destinatário.",
    };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: license } = await supabase
    .from("software_licenses")
    .select("id, product_id, license_name, purchased_qty, contracted_qty, status")
    .eq("id", input.licenseId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!license) {
    return { ok: false as const, error: "Licença não encontrada." };
  }

  if (license.status === "expired" || license.status === "cancelled") {
    return {
      ok: false as const,
      error: "Não é possível atribuir uma licença vencida ou cancelada.",
    };
  }

  const limit = Math.max(license.contracted_qty, license.purchased_qty);
  const { count: activeCount } = await supabase
    .from("software_license_assignments")
    .select("id", { count: "exact", head: true })
    .eq("license_id", license.id)
    .eq("status", "active");

  if (limit > 0 && (activeCount ?? 0) >= limit) {
    return {
      ok: false as const,
      error: `Limite de direitos de uso atingido (${activeCount}/${limit}). Revogue uma atribuição antes de criar outra.`,
    };
  }

  const { data: created, error } = await supabase
    .from("software_license_assignments")
    .insert({
      organization_id: orgId,
      license_id: license.id,
      product_id: license.product_id,
      recipient_type: input.recipientType,
      recipient_user_id: input.recipientUserId?.trim() || null,
      recipient_ci_id: input.recipientCiId?.trim() || null,
      recipient_label: label,
      assigned_by: ctx.user.id,
      status: "active",
      notes: input.notes?.trim() || null,
    })
    .select("id")
    .single();

  if (error || !created) {
    return {
      ok: false as const,
      error: error?.message || "Não foi possível atribuir a licença.",
    };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "ASSIGN_SOFTWARE_LICENSE",
    entityType: "software_license",
    entityId: license.id,
    description: `Licença "${license.license_name}" atribuída a ${label}.`,
  });

  revalidatePath("/software");
  return { ok: true as const };
}

export async function revokeLicenseAssignmentAction(
  assignmentId: string,
  reason: string
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "sam:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: updated, error } = await supabase
    .from("software_license_assignments")
    .update({
      status: "revoked",
      revoked_at: new Date().toISOString(),
      revocation_reason: reason.trim() || "Revogação administrativa",
    })
    .eq("id", assignmentId)
    .eq("organization_id", orgId)
    .eq("status", "active")
    .select("id, license_id, recipient_label")
    .maybeSingle();

  if (error || !updated) {
    return {
      ok: false as const,
      error: "Não foi possível revogar esta atribuição.",
    };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "REVOKE_SOFTWARE_LICENSE",
    entityType: "software_license",
    entityId: updated.license_id,
    description: `Atribuição de "${updated.recipient_label}" revogada (${reason || "sem motivo"}).`,
  });

  revalidatePath("/software");
  return { ok: true as const };
}

export async function createSaasSubscriptionAction(input: {
  appName: string;
  url?: string;
  category?: string;
  supplierId?: string;
  businessOwner?: string;
  department?: string;
  contractedUsers: string;
  assignedUsers: string;
  recurringCost?: string;
  billingCycle: "monthly" | "quarterly" | "annual" | "other";
  renewalDate?: string;
  endDate?: string;
  contractNumber?: string;
  status: SaasSubscriptionStatus;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "sam:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  const appName = input.appName.trim();
  if (appName.length < 2) {
    return { ok: false as const, error: "Informe o nome da aplicação SaaS." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: created, error } = await supabase
    .from("saas_subscriptions")
    .insert({
      organization_id: orgId,
      supplier_id: input.supplierId?.trim() || null,
      app_name: appName,
      url: input.url?.trim() || null,
      category: input.category?.trim() || "saas",
      business_owner: input.businessOwner?.trim() || null,
      department: input.department?.trim() || null,
      contracted_users: toIntOrZero(input.contractedUsers),
      assigned_users: toIntOrZero(input.assignedUsers),
      recurring_cost: toNumOrNull(input.recurringCost),
      billing_cycle: input.billingCycle,
      renewal_date: input.renewalDate?.trim() || null,
      end_date: input.endDate?.trim() || null,
      contract_number: input.contractNumber?.trim() || null,
      status: input.status,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    return {
      ok: false as const,
      error: "Não foi possível cadastrar a assinatura SaaS.",
    };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "CREATE_SAAS_SUBSCRIPTION",
    entityType: "saas_subscription",
    entityId: created.id,
    description: `Assinatura SaaS "${appName}" cadastrada.`,
  });

  revalidatePath("/software");
  return { ok: true as const };
}

export async function importSamProductsCsvAction(
  rows: Array<{
    commercialName: string;
    productName: string;
    publisher: string;
    category: SoftwareCategory;
    version?: string;
    internalCode?: string;
  }>
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "sam:write")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: existing } = await supabase
    .from("software_products")
    .select("commercial_name, internal_code")
    .eq("organization_id", orgId);

  const existingNames = new Set(
    (existing ?? []).map((e) => e.commercial_name.toLowerCase())
  );
  const existingCodes = new Set(
    (existing ?? [])
      .map((e) => e.internal_code?.toUpperCase())
      .filter((c): c is string => Boolean(c))
  );

  const toInsert = rows
    .filter((r) => {
      const nameOk = !existingNames.has(r.commercialName.toLowerCase());
      const codeOk =
        !r.internalCode || !existingCodes.has(r.internalCode.toUpperCase());
      return nameOk && codeOk;
    })
    .map((r) => ({
      organization_id: orgId,
      commercial_name: r.commercialName.trim(),
      product_name: r.productName.trim(),
      publisher: r.publisher.trim(),
      category: r.category,
      version: r.version?.trim() || null,
      internal_code: r.internalCode?.trim().toUpperCase() || null,
      status: "active" as const,
      created_by: ctx.user.id,
      updated_by: ctx.user.id,
    }));

  if (toInsert.length > 0) {
    const { error } = await supabase.from("software_products").insert(toInsert);
    if (error) {
      return { ok: false as const, error: "Erro ao importar catálogo." };
    }

    await recordAuditLog({
      organizationId: orgId,
      userId: ctx.user.id,
      action: "IMPORT_SAM_CATALOG",
      entityType: "software_product",
      description: `Importação CSV SAM: ${toInsert.length} produto(s) importado(s).`,
    });
  }

  revalidatePath("/software");
  return { ok: true as const, importedCount: toInsert.length };
}
