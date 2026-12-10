import { createSupabaseServerClient } from "@/lib/supabase/server";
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
import { SOFTWARE_CATEGORY_LABELS } from "./constants";

export interface SoftwareProductRow {
  id: string;
  commercialName: string;
  productName: string;
  publisher: string;
  category: SoftwareCategory;
  description: string | null;
  internalCode: string | null;
  version: string | null;
  edition: string | null;
  compatibleOs: string | null;
  platform: string | null;
  deploymentType: string | null;
  department: string | null;
  criticality: CiCriticality;
  status: "active" | "inactive" | "archived";
  ciId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SoftwareLicenseRow {
  id: string;
  productId: string;
  productName: string;
  supplierId: string | null;
  supplierName: string | null;
  licenseName: string;
  publisher: string | null;
  contractReference: string | null;
  licenseType: string | null;
  modality: SoftwareLicenseModality;
  purchasedQty: number;
  contractedQty: number;
  assignedQty: number;
  availableQty: number;
  consumedQty: number | null;
  upgradeRights: boolean;
  downgradeRights: boolean;
  transferRights: boolean;
  acquisitionDate: string | null;
  startDate: string | null;
  endDate: string | null;
  autoRenew: boolean;
  status: SoftwareLicenseStatus;
  acquisitionValue: number | null;
  currency: string;
  recurringCost: number | null;
  billingCycle: "monthly" | "quarterly" | "annual" | "one_time" | "other";
  contractNumber: string | null;
  costCenter: string | null;
}

export interface SoftwareInstallationRow {
  id: string;
  productId: string;
  productName: string;
  ciId: string;
  ciCode: string;
  ciName: string;
  assignedUserId: string | null;
  assignedUserName: string | null;
  licenseId: string | null;
  licenseName: string | null;
  installedVersion: string | null;
  edition: string | null;
  environment: CiEnvironment;
  installedAt: string | null;
  source: SoftwareInstallationSource;
  status: SoftwareInstallationStatus;
  notes: string | null;
}

export interface LicenseAssignmentRow {
  id: string;
  licenseId: string;
  licenseName: string;
  productId: string;
  productName: string;
  recipientType: LicenseRecipientType;
  recipientLabel: string;
  assignedAt: string;
  status: "active" | "revoked";
  revokedAt: string | null;
  revocationReason: string | null;
}

export interface SaasSubscriptionRow {
  id: string;
  appName: string;
  url: string | null;
  category: string;
  supplierId: string | null;
  supplierName: string | null;
  businessOwner: string | null;
  department: string | null;
  contractedUsers: number;
  assignedUsers: number;
  availableUsers: number;
  recurringCost: number | null;
  currency: string;
  billingCycle: "monthly" | "quarterly" | "annual" | "other";
  renewalDate: string | null;
  endDate: string | null;
  contractNumber: string | null;
  status: SaasSubscriptionStatus;
}

export type ReconciliationFlag =
  | "within_estimate"
  | "possible_overuse"
  | "unused_rights"
  | "pending_validation";

export interface ReconciliationEntry {
  productId: string;
  productName: string;
  publisher: string;
  totalRights: number;
  assignedQty: number;
  activeInstallations: number;
  unlicensedInstallations: number;
  expiredLicenses: number;
  expiringLicenses: number;
  flag: ReconciliationFlag;
  note: string;
}

export interface SamDashboardMetrics {
  totalProducts: number;
  totalInstallations: number;
  totalLicenses: number;
  totalRights: number;
  assignedRights: number;
  availableRights: number;
  expiredLicenses: number;
  expiringLicenses: number;
  possibleOveruseCount: number;
  unlicensedInstallations: number;
  activeSaasCount: number;
  knownMonthlyCost: number;
  knownAnnualCost: number;
  byCategory: Array<{ label: string; count: number }>;
  byLicenseStatus: Array<{ status: SoftwareLicenseStatus; count: number }>;
}

export async function listSoftwareProducts(
  organizationId: string
): Promise<SoftwareProductRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("software_products")
    .select("*")
    .eq("organization_id", organizationId)
    .order("commercial_name", { ascending: true });

  return (data ?? []).map((p) => ({
    id: p.id,
    commercialName: p.commercial_name,
    productName: p.product_name,
    publisher: p.publisher,
    category: p.category,
    description: p.description,
    internalCode: p.internal_code,
    version: p.version,
    edition: p.edition,
    compatibleOs: p.compatible_os,
    platform: p.platform,
    deploymentType: p.deployment_type,
    department: p.department,
    criticality: p.criticality,
    status: p.status,
    ciId: p.ci_id,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  }));
}

export async function listSoftwareData(organizationId: string) {
  const supabase = await createSupabaseServerClient();

  const [
    products,
    { data: licRows },
    { data: instRows },
    { data: assignRows },
    { data: saasRows },
  ] = await Promise.all([
    listSoftwareProducts(organizationId),
    supabase
      .from("software_licenses")
      .select(
        "*, software_products(commercial_name), asset_suppliers(corporate_name, trade_name)"
      )
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("software_installations")
      .select(
        "*, software_products(commercial_name), configuration_items(code, name), software_licenses(license_name)"
      )
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("software_license_assignments")
      .select(
        "*, software_licenses(license_name), software_products(commercial_name)"
      )
      .eq("organization_id", organizationId)
      .order("assigned_at", { ascending: false }),
    supabase
      .from("saas_subscriptions")
      .select("*, asset_suppliers(corporate_name, trade_name)")
      .eq("organization_id", organizationId)
      .order("app_name", { ascending: true }),
  ]);

  const activeAssignCountByLic = new Map<string, number>();
  for (const a of assignRows ?? []) {
    if (a.status === "active") {
      activeAssignCountByLic.set(
        a.license_id,
        (activeAssignCountByLic.get(a.license_id) ?? 0) + 1
      );
    }
  }

  const now = Date.now();
  const in30Days = now + 30 * 24 * 60 * 60 * 1000;

  const licenses: SoftwareLicenseRow[] = (licRows ?? []).map((l) => {
    const prod = Array.isArray(l.software_products)
      ? l.software_products[0]
      : l.software_products;
    const sup = Array.isArray(l.asset_suppliers)
      ? l.asset_suppliers[0]
      : l.asset_suppliers;

    const totalRights = Math.max(l.contracted_qty, l.purchased_qty);
    const assignedQty = activeAssignCountByLic.get(l.id) ?? 0;

    let effectiveStatus: SoftwareLicenseStatus = l.status;
    if (
      l.end_date &&
      effectiveStatus !== "cancelled" &&
      effectiveStatus !== "suspended"
    ) {
      const endTs = new Date(l.end_date).getTime();
      if (endTs < now) effectiveStatus = "expired";
      else if (endTs <= in30Days) effectiveStatus = "expiring";
    }

    return {
      id: l.id,
      productId: l.product_id,
      productName: prod?.commercial_name ?? "Produto",
      supplierId: l.supplier_id,
      supplierName: sup?.trade_name || sup?.corporate_name || null,
      licenseName: l.license_name,
      publisher: l.publisher,
      contractReference: l.contract_reference,
      licenseType: l.license_type,
      modality: l.modality,
      purchasedQty: l.purchased_qty,
      contractedQty: l.contracted_qty,
      assignedQty,
      availableQty: Math.max(0, totalRights - assignedQty),
      consumedQty: l.consumed_qty,
      upgradeRights: l.upgrade_rights,
      downgradeRights: l.downgrade_rights,
      transferRights: l.transfer_rights,
      acquisitionDate: l.acquisition_date,
      startDate: l.start_date,
      endDate: l.end_date,
      autoRenew: l.auto_renew,
      status: effectiveStatus,
      acquisitionValue:
        l.acquisition_value !== null ? Number(l.acquisition_value) : null,
      currency: l.currency,
      recurringCost: l.recurring_cost !== null ? Number(l.recurring_cost) : null,
      billingCycle: l.billing_cycle,
      contractNumber: l.contract_number,
      costCenter: l.cost_center,
    };
  });

  const assignedUserIds = Array.from(
    new Set(
      (instRows ?? [])
        .map((i) => i.assigned_user_id)
        .filter((id): id is string => Boolean(id))
    )
  );
  const profileMap = new Map<string, { full_name: string | null; email: string }>();
  if (assignedUserIds.length > 0) {
    const { data: profileRows } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("id", assignedUserIds);
    for (const p of profileRows ?? []) {
      profileMap.set(p.id, { full_name: p.full_name, email: p.email });
    }
  }

  const installations: SoftwareInstallationRow[] = (instRows ?? []).map((i) => {
    const prod = Array.isArray(i.software_products)
      ? i.software_products[0]
      : i.software_products;
    const ci = Array.isArray(i.configuration_items)
      ? i.configuration_items[0]
      : i.configuration_items;
    const lic = Array.isArray(i.software_licenses)
      ? i.software_licenses[0]
      : i.software_licenses;
    const u = i.assigned_user_id ? profileMap.get(i.assigned_user_id) : undefined;

    return {
      id: i.id,
      productId: i.product_id,
      productName: prod?.commercial_name ?? "Produto",
      ciId: i.ci_id,
      ciCode: ci?.code ?? "",
      ciName: ci?.name ?? "CI",
      assignedUserId: i.assigned_user_id,
      assignedUserName:
        u?.full_name || (u?.email ? u.email.split("@")[0] : null),
      licenseId: i.license_id,
      licenseName: lic?.license_name ?? null,
      installedVersion: i.installed_version,
      edition: i.edition,
      environment: i.environment,
      installedAt: i.installed_at,
      source: i.source,
      status: i.status,
      notes: i.notes,
    };
  });

  const assignments: LicenseAssignmentRow[] = (assignRows ?? []).map((a) => {
    const lic = Array.isArray(a.software_licenses)
      ? a.software_licenses[0]
      : a.software_licenses;
    const prod = Array.isArray(a.software_products)
      ? a.software_products[0]
      : a.software_products;
    return {
      id: a.id,
      licenseId: a.license_id,
      licenseName: lic?.license_name ?? "Licença",
      productId: a.product_id,
      productName: prod?.commercial_name ?? "Produto",
      recipientType: a.recipient_type,
      recipientLabel: a.recipient_label,
      assignedAt: a.assigned_at,
      status: a.status,
      revokedAt: a.revoked_at,
      revocationReason: a.revocation_reason,
    };
  });

  const saasSubscriptions: SaasSubscriptionRow[] = (saasRows ?? []).map((s) => {
    const sup = Array.isArray(s.asset_suppliers)
      ? s.asset_suppliers[0]
      : s.asset_suppliers;
    return {
      id: s.id,
      appName: s.app_name,
      url: s.url,
      category: s.category,
      supplierId: s.supplier_id,
      supplierName: sup?.trade_name || sup?.corporate_name || null,
      businessOwner: s.business_owner,
      department: s.department,
      contractedUsers: s.contracted_users,
      assignedUsers: s.assigned_users,
      availableUsers: Math.max(0, s.contracted_users - s.assigned_users),
      recurringCost: s.recurring_cost !== null ? Number(s.recurring_cost) : null,
      currency: s.currency,
      billingCycle: s.billing_cycle,
      renewalDate: s.renewal_date,
      endDate: s.end_date,
      contractNumber: s.contract_number,
      status: s.status,
    };
  });

  // Reconciliação estimada por produto
  const reconciliation: ReconciliationEntry[] = products
    .filter((p) => p.status !== "archived")
    .map((p) => {
      const pLics = licenses.filter(
        (l) => l.productId === p.id && l.status !== "cancelled"
      );
      const pInstalls = installations.filter(
        (i) => i.productId === p.id && i.status === "active"
      );

      const totalRights = pLics.reduce(
        (sum, l) => sum + Math.max(l.contractedQty, l.purchasedQty),
        0
      );
      const assignedQty = pLics.reduce((sum, l) => sum + l.assignedQty, 0);
      const activeInstallations = pInstalls.length;
      const unlicensedInstallations = pInstalls.filter(
        (i) => !i.licenseId
      ).length;
      const expiredLicenses = pLics.filter((l) => l.status === "expired").length;
      const expiringLicenses = pLics.filter(
        (l) => l.status === "expiring"
      ).length;

      let flag: ReconciliationFlag = "within_estimate";
      let note =
        "Estimativa dentro dos direitos registrados (sujeita à validação contratual).";

      if (totalRights === 0 && activeInstallations > 0) {
        flag = "possible_overuse";
        note = "Instalações registradas sem direitos de licença cadastrados.";
      } else if (totalRights === 0 && activeInstallations === 0) {
        flag = "pending_validation";
        note = "Sem licenças ou instalações registradas para validação.";
      } else if (
        activeInstallations > totalRights ||
        assignedQty > totalRights
      ) {
        flag = "possible_overuse";
        note =
          "Possível excesso de utilização (contagem acima dos direitos registrados).";
      } else if (assignedQty === 0 && activeInstallations === 0) {
        flag = "unused_rights";
        note = "Direitos disponíveis sem utilização conhecida registrada.";
      }

      return {
        productId: p.id,
        productName: p.commercialName,
        publisher: p.publisher,
        totalRights,
        assignedQty,
        activeInstallations,
        unlicensedInstallations,
        expiredLicenses,
        expiringLicenses,
        flag,
        note,
      };
    });

  // Métricas reais do Dashboard SAM
  const totalRights = licenses.reduce(
    (sum, l) => sum + Math.max(l.contractedQty, l.purchasedQty),
    0
  );
  const assignedRights = licenses.reduce((sum, l) => sum + l.assignedQty, 0);
  const availableRights = licenses.reduce((sum, l) => sum + l.availableQty, 0);

  let knownMonthlyCost = 0;
  for (const l of licenses) {
    if (l.recurringCost && l.status === "active") {
      if (l.billingCycle === "monthly") knownMonthlyCost += l.recurringCost;
      else if (l.billingCycle === "quarterly")
        knownMonthlyCost += l.recurringCost / 3;
      else if (l.billingCycle === "annual")
        knownMonthlyCost += l.recurringCost / 12;
    }
  }
  for (const s of saasSubscriptions) {
    if (s.recurringCost && s.status === "active") {
      if (s.billingCycle === "monthly") knownMonthlyCost += s.recurringCost;
      else if (s.billingCycle === "quarterly")
        knownMonthlyCost += s.recurringCost / 3;
      else if (s.billingCycle === "annual")
        knownMonthlyCost += s.recurringCost / 12;
    }
  }

  const catCount = new Map<string, number>();
  for (const p of products) {
    const label = SOFTWARE_CATEGORY_LABELS[p.category];
    catCount.set(label, (catCount.get(label) ?? 0) + 1);
  }

  const statusCount = new Map<SoftwareLicenseStatus, number>();
  for (const l of licenses) {
    statusCount.set(l.status, (statusCount.get(l.status) ?? 0) + 1);
  }

  const metrics: SamDashboardMetrics = {
    totalProducts: products.length,
    totalInstallations: installations.length,
    totalLicenses: licenses.length,
    totalRights,
    assignedRights,
    availableRights,
    expiredLicenses: licenses.filter((l) => l.status === "expired").length,
    expiringLicenses: licenses.filter((l) => l.status === "expiring").length,
    possibleOveruseCount: reconciliation.filter(
      (r) => r.flag === "possible_overuse"
    ).length,
    unlicensedInstallations: installations.filter((i) => !i.licenseId).length,
    activeSaasCount: saasSubscriptions.filter((s) => s.status === "active")
      .length,
    knownMonthlyCost: Math.round(knownMonthlyCost * 100) / 100,
    knownAnnualCost: Math.round(knownMonthlyCost * 12 * 100) / 100,
    byCategory: Array.from(catCount.entries()).map(([label, count]) => ({
      label,
      count,
    })),
    byLicenseStatus: Array.from(statusCount.entries()).map(
      ([status, count]) => ({ status, count })
    ),
  };

  return {
    products,
    licenses,
    installations,
    assignments,
    saasSubscriptions,
    reconciliation,
    metrics,
  };
}
