import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  AssetLifecycleStatus,
  AssetMaintenanceStatus,
  AssetMaintenanceType,
  AssetMovementType,
  AssetPatrimonialStatus,
  AssetUsageStatus,
} from "@/types/database";

export interface AssetCategoryOption {
  id: string;
  slug: string;
  name: string;
  defaultCiTypeId: string | null;
}

export interface AssetSupplierRow {
  id: string;
  corporateName: string;
  tradeName: string | null;
  taxId: string | null;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
  status: "active" | "inactive";
  createdAt: string;
}

export interface AssetListRow {
  id: string;
  name: string;
  assetTag: string;
  internalCode: string | null;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  subcategory: string | null;
  description: string | null;
  manufacturer: string | null;
  model: string | null;
  serialNumber: string | null;
  externalId: string | null;
  ciId: string | null;
  ciCode: string | null;
  ciName: string | null;
  supplierId: string | null;
  supplierName: string | null;
  acquisitionDate: string | null;
  receiptDate: string | null;
  purchaseOrder: string | null;
  invoiceNumber: string | null;
  acquisitionValue: number | null;
  currency: string;
  acquisitionDepartment: string | null;
  originalValue: number | null;
  currentValue: number | null;
  depreciationMethod: string | null;
  usefulLifeMonths: number | null;
  depreciationStartDate: string | null;
  residualValue: number | null;
  accountingStatus: string | null;
  hasWarranty: boolean;
  warrantyStartDate: string | null;
  warrantyEndDate: string | null;
  warrantyProvider: string | null;
  contractName: string | null;
  contractNumber: string | null;
  contractStartDate: string | null;
  contractEndDate: string | null;
  contractValue: number | null;
  coverageType: string | null;
  supportType: string | null;
  sla: string | null;
  warrantyNotes: string | null;
  department: string | null;
  costCenter: string | null;
  assignedUserId: string | null;
  assignedUserName: string | null;
  teamName: string | null;
  managerUserId: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  siteUnit: string | null;
  building: string | null;
  floor: string | null;
  room: string | null;
  rackPosition: string | null;
  patrimonialStatus: AssetPatrimonialStatus;
  usageStatus: AssetUsageStatus;
  lifecycleStatus: AssetLifecycleStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AssetMovementEntry {
  id: string;
  movementType: AssetMovementType;
  previousUserName: string | null;
  newUserName: string | null;
  previousDepartment: string | null;
  newDepartment: string | null;
  previousLocation: string | null;
  newLocation: string | null;
  previousLifecycleStatus: string | null;
  newLifecycleStatus: string | null;
  reason: string | null;
  notes: string | null;
  performedByName: string;
  performedAt: string;
}

export interface AssetMaintenanceEntry {
  id: string;
  maintenanceType: AssetMaintenanceType;
  openedAt: string;
  startedAt: string | null;
  completedAt: string | null;
  supplierId: string | null;
  supplierName: string | null;
  technicianName: string | null;
  problemDescription: string;
  servicePerformed: string | null;
  partsReplaced: string | null;
  cost: number | null;
  status: AssetMaintenanceStatus;
  notes: string | null;
}

export interface AssetAuditEntry {
  id: string;
  action: string;
  description: string;
  actorName: string;
  createdAt: string;
}

export interface AssetDetails extends AssetListRow {
  movements: AssetMovementEntry[];
  maintenances: AssetMaintenanceEntry[];
  history: AssetAuditEntry[];
}

export interface UnlinkedCiOption {
  id: string;
  code: string;
  name: string;
  ciTypeName: string;
}

export interface AssetsDashboardMetrics {
  total: number;
  inUse: number;
  available: number;
  inMaintenance: number;
  inStock: number;
  expiringWarranties: number;
  expiringContracts: number;
  withoutCi: number;
  byCategory: Array<{ label: string; count: number }>;
  byDepartment: Array<{ label: string; count: number }>;
  byLocation: Array<{ label: string; count: number }>;
  byLifecycle: Array<{ status: AssetLifecycleStatus; count: number }>;
}

const ASSET_SELECT_FIELDS = `
  *,
  asset_categories (id, slug, name),
  configuration_items (id, code, name),
  asset_suppliers (id, corporate_name, trade_name),
  assigned_user:profiles!assets_assigned_user_id_fkey (full_name, email)
`;

function mapAssetRow(row: Record<string, unknown>): AssetListRow {
  const cat = Array.isArray(row.asset_categories)
    ? row.asset_categories[0]
    : row.asset_categories;
  const ci = Array.isArray(row.configuration_items)
    ? row.configuration_items[0]
    : row.configuration_items;
  const sup = Array.isArray(row.asset_suppliers)
    ? row.asset_suppliers[0]
    : row.asset_suppliers;
  const assigned = Array.isArray(row.assigned_user)
    ? row.assigned_user[0]
    : row.assigned_user;

  return {
    id: String(row.id),
    name: String(row.name),
    assetTag: String(row.asset_tag),
    internalCode: (row.internal_code as string | null) ?? null,
    categoryId: String(row.category_id),
    categoryName: (cat as { name?: string } | null)?.name ?? "Outros",
    categorySlug: (cat as { slug?: string } | null)?.slug ?? "other_it_equipment",
    subcategory: (row.subcategory as string | null) ?? null,
    description: (row.description as string | null) ?? null,
    manufacturer: (row.manufacturer as string | null) ?? null,
    model: (row.model as string | null) ?? null,
    serialNumber: (row.serial_number as string | null) ?? null,
    externalId: (row.external_id as string | null) ?? null,
    ciId: (row.ci_id as string | null) ?? null,
    ciCode: (ci as { code?: string } | null)?.code ?? null,
    ciName: (ci as { name?: string } | null)?.name ?? null,
    supplierId: (row.supplier_id as string | null) ?? null,
    supplierName:
      (sup as { trade_name?: string | null; corporate_name?: string } | null)
        ?.trade_name ||
      (sup as { corporate_name?: string } | null)?.corporate_name ||
      null,
    acquisitionDate: (row.acquisition_date as string | null) ?? null,
    receiptDate: (row.receipt_date as string | null) ?? null,
    purchaseOrder: (row.purchase_order as string | null) ?? null,
    invoiceNumber: (row.invoice_number as string | null) ?? null,
    acquisitionValue:
      row.acquisition_value !== null && row.acquisition_value !== undefined
        ? Number(row.acquisition_value)
        : null,
    currency: (row.currency as string) ?? "BRL",
    acquisitionDepartment: (row.acquisition_department as string | null) ?? null,
    originalValue:
      row.original_value !== null && row.original_value !== undefined
        ? Number(row.original_value)
        : null,
    currentValue:
      row.current_value !== null && row.current_value !== undefined
        ? Number(row.current_value)
        : null,
    depreciationMethod: (row.depreciation_method as string | null) ?? null,
    usefulLifeMonths:
      row.useful_life_months !== null && row.useful_life_months !== undefined
        ? Number(row.useful_life_months)
        : null,
    depreciationStartDate: (row.depreciation_start_date as string | null) ?? null,
    residualValue:
      row.residual_value !== null && row.residual_value !== undefined
        ? Number(row.residual_value)
        : null,
    accountingStatus: (row.accounting_status as string | null) ?? null,
    hasWarranty: Boolean(row.has_warranty),
    warrantyStartDate: (row.warranty_start_date as string | null) ?? null,
    warrantyEndDate: (row.warranty_end_date as string | null) ?? null,
    warrantyProvider: (row.warranty_provider as string | null) ?? null,
    contractName: (row.contract_name as string | null) ?? null,
    contractNumber: (row.contract_number as string | null) ?? null,
    contractStartDate: (row.contract_start_date as string | null) ?? null,
    contractEndDate: (row.contract_end_date as string | null) ?? null,
    contractValue:
      row.contract_value !== null && row.contract_value !== undefined
        ? Number(row.contract_value)
        : null,
    coverageType: (row.coverage_type as string | null) ?? null,
    supportType: (row.support_type as string | null) ?? null,
    sla: (row.sla as string | null) ?? null,
    warrantyNotes: (row.warranty_notes as string | null) ?? null,
    department: (row.department as string | null) ?? null,
    costCenter: (row.cost_center as string | null) ?? null,
    assignedUserId: (row.assigned_user_id as string | null) ?? null,
    assignedUserName:
      (assigned as { full_name?: string | null; email?: string } | null)
        ?.full_name ||
      ((assigned as { email?: string } | null)?.email
        ? (assigned as { email: string }).email.split("@")[0]
        : null),
    teamName: (row.team_name as string | null) ?? null,
    managerUserId: (row.manager_user_id as string | null) ?? null,
    country: (row.country as string | null) ?? null,
    state: (row.state as string | null) ?? null,
    city: (row.city as string | null) ?? null,
    siteUnit: (row.site_unit as string | null) ?? null,
    building: (row.building as string | null) ?? null,
    floor: (row.floor as string | null) ?? null,
    room: (row.room as string | null) ?? null,
    rackPosition: (row.rack_position as string | null) ?? null,
    patrimonialStatus: row.patrimonial_status as AssetPatrimonialStatus,
    usageStatus: row.usage_status as AssetUsageStatus,
    lifecycleStatus: row.lifecycle_status as AssetLifecycleStatus,
    notes: (row.notes as string | null) ?? null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function listAssetCategories(): Promise<AssetCategoryOption[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("asset_categories")
    .select("id, slug, name, default_ci_type_id")
    .order("sort_order", { ascending: true });

  return (data ?? []).map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    defaultCiTypeId: c.default_ci_type_id,
  }));
}

export async function listAssetSuppliers(
  organizationId: string
): Promise<AssetSupplierRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("asset_suppliers")
    .select("*")
    .eq("organization_id", organizationId)
    .order("corporate_name", { ascending: true });

  return (data ?? []).map((s) => ({
    id: s.id,
    corporateName: s.corporate_name,
    tradeName: s.trade_name,
    taxId: s.tax_id,
    contactName: s.contact_name,
    email: s.email,
    phone: s.phone,
    address: s.address,
    notes: s.notes,
    status: s.status,
    createdAt: s.created_at,
  }));
}

export async function listAssets(
  organizationId: string
): Promise<AssetListRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("assets")
    .select(ASSET_SELECT_FIELDS)
    .eq("organization_id", organizationId)
    .order("updated_at", { ascending: false });

  if (error || !data) {
    return [];
  }

  return data.map((row) => mapAssetRow(row as unknown as Record<string, unknown>));
}

export async function listUnlinkedConfigurationItems(
  organizationId: string,
  includeCiId?: string | null
): Promise<UnlinkedCiOption[]> {
  const supabase = await createSupabaseServerClient();

  const [{ data: cis }, { data: linkedAssets }] = await Promise.all([
    supabase
      .from("configuration_items")
      .select("id, code, name, ci_types (name)")
      .eq("organization_id", organizationId)
      .neq("lifecycle_status", "archived")
      .order("name", { ascending: true }),
    supabase
      .from("assets")
      .select("ci_id")
      .eq("organization_id", organizationId)
      .not("ci_id", "is", null),
  ]);

  const usedCiIds = new Set(
    (linkedAssets ?? [])
      .map((a) => a.ci_id)
      .filter((id): id is string => Boolean(id) && id !== includeCiId)
  );

  return (cis ?? [])
    .filter((ci) => !usedCiIds.has(ci.id))
    .map((ci) => {
      const t = Array.isArray(ci.ci_types) ? ci.ci_types[0] : ci.ci_types;
      return {
        id: ci.id,
        code: ci.code,
        name: ci.name,
        ciTypeName: t?.name ?? "CI",
      };
    });
}

export function computeAssetsDashboardMetrics(
  assets: AssetListRow[]
): AssetsDashboardMetrics {
  const now = Date.now();
  const in30Days = now + 30 * 24 * 60 * 60 * 1000;

  let inUse = 0;
  let available = 0;
  let inMaintenance = 0;
  let inStock = 0;
  let expiringWarranties = 0;
  let expiringContracts = 0;
  let withoutCi = 0;

  const catMap = new Map<string, number>();
  const deptMap = new Map<string, number>();
  const locMap = new Map<string, number>();
  const lcMap = new Map<AssetLifecycleStatus, number>();

  for (const asset of assets) {
    if (asset.lifecycleStatus === "in_use") inUse += 1;
    if (asset.lifecycleStatus === "available") available += 1;
    if (asset.lifecycleStatus === "in_maintenance") inMaintenance += 1;
    if (asset.lifecycleStatus === "in_stock") inStock += 1;
    if (!asset.ciId) withoutCi += 1;

    if (asset.hasWarranty && asset.warrantyEndDate) {
      const end = new Date(asset.warrantyEndDate).getTime();
      if (end >= now && end <= in30Days) expiringWarranties += 1;
    }
    if (asset.contractEndDate) {
      const end = new Date(asset.contractEndDate).getTime();
      if (end >= now && end <= in30Days) expiringContracts += 1;
    }

    catMap.set(asset.categoryName, (catMap.get(asset.categoryName) ?? 0) + 1);

    const deptLabel = asset.department || "Sem departamento";
    deptMap.set(deptLabel, (deptMap.get(deptLabel) ?? 0) + 1);

    const locLabel = asset.siteUnit || asset.city || "Sem localização";
    locMap.set(locLabel, (locMap.get(locLabel) ?? 0) + 1);

    lcMap.set(
      asset.lifecycleStatus,
      (lcMap.get(asset.lifecycleStatus) ?? 0) + 1
    );
  }

  const toSorted = (m: Map<string, number>) =>
    Array.from(m.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);

  return {
    total: assets.length,
    inUse,
    available,
    inMaintenance,
    inStock,
    expiringWarranties,
    expiringContracts,
    withoutCi,
    byCategory: toSorted(catMap),
    byDepartment: toSorted(deptMap),
    byLocation: toSorted(locMap),
    byLifecycle: Array.from(lcMap.entries()).map(([status, count]) => ({
      status,
      count,
    })),
  };
}

export async function getAssetDetails(
  assetId: string,
  organizationId: string
): Promise<AssetDetails | null> {
  const supabase = await createSupabaseServerClient();

  const [
    { data: row, error },
    { data: movementsRows },
    { data: maintRows },
    { data: auditRows },
  ] = await Promise.all([
    supabase
      .from("assets")
      .select(ASSET_SELECT_FIELDS)
      .eq("id", assetId)
      .eq("organization_id", organizationId)
      .maybeSingle(),
    supabase
      .from("asset_movements")
      .select(
        "*, prev_u:profiles!asset_movements_previous_user_id_fkey(full_name, email), new_u:profiles!asset_movements_new_user_id_fkey(full_name, email), perf_u:profiles!asset_movements_performed_by_fkey(full_name, email)"
      )
      .eq("organization_id", organizationId)
      .eq("asset_id", assetId)
      .order("performed_at", { ascending: false }),
    supabase
      .from("asset_maintenances")
      .select("*, asset_suppliers(corporate_name, trade_name)")
      .eq("organization_id", organizationId)
      .eq("asset_id", assetId)
      .order("opened_at", { ascending: false }),
    supabase
      .from("audit_logs")
      .select("id, action, description, created_at, profiles(full_name, email)")
      .eq("organization_id", organizationId)
      .eq("entity_id", assetId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  if (error || !row) {
    return null;
  }

  const base = mapAssetRow(row as unknown as Record<string, unknown>);

  const extractName = (p: unknown): string | null => {
    const obj = Array.isArray(p) ? p[0] : p;
    if (!obj || typeof obj !== "object") return null;
    const rec = obj as { full_name?: string | null; email?: string };
    return rec.full_name || (rec.email ? rec.email.split("@")[0] : null);
  };

  const movements: AssetMovementEntry[] = (movementsRows ?? []).map((m) => ({
    id: m.id,
    movementType: m.movement_type,
    previousUserName: extractName(m.prev_u),
    newUserName: extractName(m.new_u),
    previousDepartment: m.previous_department,
    newDepartment: m.new_department,
    previousLocation: m.previous_location,
    newLocation: m.new_location,
    previousLifecycleStatus: m.previous_lifecycle_status,
    newLifecycleStatus: m.new_lifecycle_status,
    reason: m.reason,
    notes: m.notes,
    performedByName: extractName(m.perf_u) || "Sistema",
    performedAt: m.performed_at,
  }));

  const maintenances: AssetMaintenanceEntry[] = (maintRows ?? []).map((mt) => {
    const sup = Array.isArray(mt.asset_suppliers)
      ? mt.asset_suppliers[0]
      : mt.asset_suppliers;
    return {
      id: mt.id,
      maintenanceType: mt.maintenance_type,
      openedAt: mt.opened_at,
      startedAt: mt.started_at,
      completedAt: mt.completed_at,
      supplierId: mt.supplier_id,
      supplierName: sup?.trade_name || sup?.corporate_name || null,
      technicianName: mt.technician_name,
      problemDescription: mt.problem_description,
      servicePerformed: mt.service_performed,
      partsReplaced: mt.parts_replaced,
      cost: mt.cost !== null && mt.cost !== undefined ? Number(mt.cost) : null,
      status: mt.status,
      notes: mt.notes,
    };
  });

  const history: AssetAuditEntry[] = (auditRows ?? []).map((a) => ({
    id: a.id,
    action: a.action,
    description: a.description || a.action,
    actorName: extractName(a.profiles) || "Sistema",
    createdAt: a.created_at,
  }));

  return {
    ...base,
    movements,
    maintenances,
    history,
  };
}
