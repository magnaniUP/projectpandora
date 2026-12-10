import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  CiCriticality,
  CiDataClassification,
  CiEnvironment,
  CiLifecycleStatus,
  CiOperationalStatus,
  CiRelationshipType,
} from "@/types/database";

export interface CiTypeOption {
  id: string;
  slug: string;
  name: string;
  category: string;
  requiresSerial: boolean;
  requiresHardwareSpecs: boolean;
}

export interface CiOwnerOption {
  userId: string;
  fullName: string;
  email: string;
}

export interface ConfigurationItemListRow {
  id: string;
  code: string;
  name: string;
  alternativeName: string | null;
  ciTypeId: string;
  ciTypeName: string;
  ciTypeSlug: string;
  ciCategory: string;
  subcategory: string | null;
  tags: string[];
  externalId: string | null;
  description: string | null;
  manufacturer: string | null;
  model: string | null;
  serialNumber: string | null;
  operationalStatus: CiOperationalStatus;
  lifecycleStatus: CiLifecycleStatus;
  environment: CiEnvironment;
  criticality: CiCriticality;
  operationalPriority: string | null;
  expectedAvailability: string | null;
  department: string | null;
  businessUnit: string | null;
  costCenter: string | null;
  teamName: string | null;
  location: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  siteUnit: string | null;
  building: string | null;
  floor: string | null;
  room: string | null;
  rackPosition: string | null;
  ownerUserId: string | null;
  ownerName: string | null;
  technicalOwnerId: string | null;
  securityOwnerId: string | null;
  dataClassification: CiDataClassification | null;
  securityCriticality: CiCriticality | null;
  externalNetworkExposed: boolean;
  securityNotes: string | null;
  registrationSource: string;
  generalNotes: string | null;
  specifications: Record<string, string | number | boolean>;
  createdAt: string;
  updatedAt: string;
}

export interface CiRelationshipEntry {
  id: string;
  direction: "outgoing" | "incoming";
  relationshipType: CiRelationshipType;
  relatedCiId: string;
  relatedCiCode: string;
  relatedCiName: string;
  relatedCiTypeName: string;
  relatedCiCategory: string;
  relatedCiOperationalStatus: CiOperationalStatus;
  description: string | null;
  notes: string | null;
  status: "active" | "inactive";
  createdAt: string;
}

export interface CiAuditEntry {
  id: string;
  action: string;
  description: string;
  actorName: string;
  createdAt: string;
}

export interface ConfigurationItemDetails extends ConfigurationItemListRow {
  relationships: CiRelationshipEntry[];
  history: CiAuditEntry[];
  linkedAsset: {
    id: string;
    name: string;
    assetTag: string;
    lifecycleStatus: string;
  } | null;
}

function parseSpecifications(
  raw: unknown
): Record<string, string | number | boolean> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (
      typeof v === "string" ||
      typeof v === "number" ||
      typeof v === "boolean"
    ) {
      clean[k] = v;
    }
  }
  return clean;
}

export async function listCiTypes(): Promise<CiTypeOption[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("ci_types")
    .select("id, slug, name, category, requires_serial, requires_hardware_specs")
    .order("sort_order", { ascending: true });

  if (error || !data) {
    return [];
  }

  return data.map((t) => ({
    id: t.id,
    slug: t.slug,
    name: t.name,
    category: t.category,
    requiresSerial: t.requires_serial,
    requiresHardwareSpecs: t.requires_hardware_specs,
  }));
}

export async function listOrganizationOwnerOptions(
  organizationId: string
): Promise<CiOwnerOption[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("organization_members")
    .select("user_id, profiles (id, full_name, email)")
    .eq("organization_id", organizationId)
    .eq("status", "active");

  if (error || !data) {
    return [];
  }

  return data.map((row) => {
    const profile = Array.isArray(row.profiles)
      ? row.profiles[0]
      : row.profiles;
    return {
      userId: row.user_id,
      fullName: profile?.full_name || profile?.email?.split("@")[0] || "Usuário",
      email: profile?.email || "",
    };
  });
}

const CI_SELECT_FIELDS = `
  id, code, name, alternative_name, ci_type_id, subcategory, tags, external_id,
  description, manufacturer, model, serial_number, operational_status, lifecycle_status,
  environment, criticality, operational_priority, expected_availability,
  department, business_unit, cost_center, team_name,
  location, country, state, city, site_unit, building, floor, room, rack_position,
  owner_user_id, technical_owner_id, security_owner_id,
  data_classification, security_criticality, external_network_exposed, security_notes,
  registration_source, general_notes, specifications, created_at, updated_at,
  ci_types (id, slug, name, category),
  profiles!configuration_items_owner_user_id_fkey (full_name, email)
`;

function mapCiRow(row: Record<string, unknown>): ConfigurationItemListRow {
  const rawType = row.ci_types;
  const ciType = Array.isArray(rawType) ? rawType[0] : rawType;
  const rawOwner = row.profiles;
  const owner = Array.isArray(rawOwner) ? rawOwner[0] : rawOwner;

  return {
    id: String(row.id),
    code: String(row.code),
    name: String(row.name),
    alternativeName: (row.alternative_name as string | null) ?? null,
    ciTypeId: String(row.ci_type_id),
    ciTypeName: (ciType as { name?: string } | null)?.name ?? "Outro",
    ciTypeSlug: (ciType as { slug?: string } | null)?.slug ?? "hardware",
    ciCategory:
      (ciType as { category?: string } | null)?.category ?? "Infraestrutura",
    subcategory: (row.subcategory as string | null) ?? null,
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    externalId: (row.external_id as string | null) ?? null,
    description: (row.description as string | null) ?? null,
    manufacturer: (row.manufacturer as string | null) ?? null,
    model: (row.model as string | null) ?? null,
    serialNumber: (row.serial_number as string | null) ?? null,
    operationalStatus: row.operational_status as CiOperationalStatus,
    lifecycleStatus: row.lifecycle_status as CiLifecycleStatus,
    environment: (row.environment as CiEnvironment) ?? "production",
    criticality: (row.criticality as CiCriticality) ?? "medium",
    operationalPriority: (row.operational_priority as string | null) ?? null,
    expectedAvailability: (row.expected_availability as string | null) ?? null,
    department: (row.department as string | null) ?? null,
    businessUnit: (row.business_unit as string | null) ?? null,
    costCenter: (row.cost_center as string | null) ?? null,
    teamName: (row.team_name as string | null) ?? null,
    location: (row.location as string | null) ?? null,
    country: (row.country as string | null) ?? null,
    state: (row.state as string | null) ?? null,
    city: (row.city as string | null) ?? null,
    siteUnit: (row.site_unit as string | null) ?? null,
    building: (row.building as string | null) ?? null,
    floor: (row.floor as string | null) ?? null,
    room: (row.room as string | null) ?? null,
    rackPosition: (row.rack_position as string | null) ?? null,
    ownerUserId: (row.owner_user_id as string | null) ?? null,
    ownerName:
      (owner as { full_name?: string | null; email?: string } | null)
        ?.full_name ||
      ((owner as { email?: string } | null)?.email
        ? (owner as { email: string }).email.split("@")[0]
        : null),
    technicalOwnerId: (row.technical_owner_id as string | null) ?? null,
    securityOwnerId: (row.security_owner_id as string | null) ?? null,
    dataClassification:
      (row.data_classification as CiDataClassification | null) ?? "internal",
    securityCriticality:
      (row.security_criticality as CiCriticality | null) ?? "medium",
    externalNetworkExposed: Boolean(row.external_network_exposed),
    securityNotes: (row.security_notes as string | null) ?? null,
    registrationSource: (row.registration_source as string) ?? "manual",
    generalNotes: (row.general_notes as string | null) ?? null,
    specifications: parseSpecifications(row.specifications),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function listConfigurationItems(
  organizationId: string
): Promise<ConfigurationItemListRow[]> {
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("configuration_items")
    .select(CI_SELECT_FIELDS)
    .eq("organization_id", organizationId)
    .order("updated_at", { ascending: false });

  if (error || !data) {
    return [];
  }

  return data.map((row) => mapCiRow(row as unknown as Record<string, unknown>));
}

export async function getConfigurationItemDetails(
  ciId: string,
  organizationId: string
): Promise<ConfigurationItemDetails | null> {
  const supabase = await createSupabaseServerClient();

  const [
    { data: row, error },
    { data: outgoing },
    { data: incoming },
    { data: auditRows },
    { data: linkedAssetRow },
  ] = await Promise.all([
    supabase
      .from("configuration_items")
      .select(CI_SELECT_FIELDS)
      .eq("id", ciId)
      .eq("organization_id", organizationId)
      .maybeSingle(),
    supabase
      .from("ci_relationships")
      .select(
        "id, relationship_type, description, notes, status, created_at, target_ci:configuration_items!ci_relationships_target_ci_id_fkey (id, code, name, operational_status, ci_types (name, category))"
      )
      .eq("organization_id", organizationId)
      .eq("source_ci_id", ciId),
    supabase
      .from("ci_relationships")
      .select(
        "id, relationship_type, description, notes, status, created_at, source_ci:configuration_items!ci_relationships_source_ci_id_fkey (id, code, name, operational_status, ci_types (name, category))"
      )
      .eq("organization_id", organizationId)
      .eq("target_ci_id", ciId),
    supabase
      .from("audit_logs")
      .select(
        "id, action, description, created_at, profiles (full_name, email)"
      )
      .eq("organization_id", organizationId)
      .eq("entity_id", ciId)
      .order("created_at", { ascending: false })
      .limit(15),
    supabase
      .from("assets")
      .select("id, name, asset_tag, lifecycle_status")
      .eq("organization_id", organizationId)
      .eq("ci_id", ciId)
      .maybeSingle(),
  ]);

  if (error || !row) {
    return null;
  }

  const base = mapCiRow(row as unknown as Record<string, unknown>);
  const relationships: CiRelationshipEntry[] = [];

  for (const rel of outgoing ?? []) {
    const target = Array.isArray(rel.target_ci)
      ? rel.target_ci[0]
      : rel.target_ci;
    if (target) {
      const tType = Array.isArray(target.ci_types)
        ? target.ci_types[0]
        : target.ci_types;
      relationships.push({
        id: rel.id,
        direction: "outgoing",
        relationshipType: rel.relationship_type,
        relatedCiId: target.id,
        relatedCiCode: target.code,
        relatedCiName: target.name,
        relatedCiTypeName: tType?.name ?? "Outro",
        relatedCiCategory: tType?.category ?? "Infraestrutura",
        relatedCiOperationalStatus: target.operational_status,
        description: rel.description ?? null,
        notes: rel.notes,
        status: rel.status ?? "active",
        createdAt: rel.created_at,
      });
    }
  }

  for (const rel of incoming ?? []) {
    const source = Array.isArray(rel.source_ci)
      ? rel.source_ci[0]
      : rel.source_ci;
    if (source) {
      const sType = Array.isArray(source.ci_types)
        ? source.ci_types[0]
        : source.ci_types;
      relationships.push({
        id: rel.id,
        direction: "incoming",
        relationshipType: rel.relationship_type,
        relatedCiId: source.id,
        relatedCiCode: source.code,
        relatedCiName: source.name,
        relatedCiTypeName: sType?.name ?? "Outro",
        relatedCiCategory: sType?.category ?? "Infraestrutura",
        relatedCiOperationalStatus: source.operational_status,
        description: rel.description ?? null,
        notes: rel.notes,
        status: rel.status ?? "active",
        createdAt: rel.created_at,
      });
    }
  }

  const history: CiAuditEntry[] = (auditRows ?? []).map((a) => {
    const actor = Array.isArray(a.profiles) ? a.profiles[0] : a.profiles;
    return {
      id: a.id,
      action: a.action,
      description: a.description || a.action,
      actorName:
        actor?.full_name || actor?.email?.split("@")[0] || "Sistema",
      createdAt: a.created_at,
    };
  });

  return {
    ...base,
    relationships,
    history,
    linkedAsset: linkedAssetRow
      ? {
          id: linkedAssetRow.id,
          name: linkedAssetRow.name,
          assetTag: linkedAssetRow.asset_tag,
          lifecycleStatus: linkedAssetRow.lifecycle_status,
        }
      : null,
  };
}
