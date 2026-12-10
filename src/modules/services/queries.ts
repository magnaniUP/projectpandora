import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  CiCriticality,
  ServiceCatalogStatus,
  ServiceOfferingStatus,
  ServiceScope,
} from "@/types/database";

export interface ServiceCategoryRow {
  id: string;
  organizationId: string | null;
  slug: string;
  name: string;
  isActive: boolean;
}

export interface ServiceOfferingRow {
  id: string;
  serviceId: string;
  name: string;
  description: string | null;
  eligibleAudience: string | null;
  serviceConditions: string | null;
  supportHours: string | null;
  informedAvailability: string | null;
  criticality: CiCriticality;
  supportInfo: string | null;
  supportChannel: string | null;
  slaPolicyId: string | null;
  slaPolicyName: string | null;
  status: ServiceOfferingStatus;
}

export interface ServiceCatalogRow {
  id: string;
  serviceCode: string;
  name: string;
  shortDescription: string;
  detailedDescription: string | null;
  categoryId: string | null;
  categoryName: string;
  subcategory: string | null;
  serviceScope: ServiceScope;
  targetAudience: string;
  businessArea: string | null;
  businessValue: string | null;
  criticality: CiCriticality;
  status: ServiceCatalogStatus;
  serviceOwnerId: string | null;
  serviceOwnerName: string | null;
  technicalOwnerName: string | null;
  businessOwnerName: string | null;
  supportTeam: string | null;
  supportChannel: string | null;
  operationHours: string | null;
  supportHours: string | null;
  maintenanceWindow: string | null;
  configuredAvailability: string | null;
  proceduresNotes: string | null;
  documentationUrl: string | null;
  ciId: string | null;
  ciLabel: string | null;
  publishedAt: string | null;
  updatedAt: string;
  offeringsCount: number;
  missingEssentialInfo: boolean;
}

export interface ServiceCatalogMetrics {
  total: number;
  publishedCount: number;
  draftCount: number;
  inReviewCount: number;
  suspendedCount: number;
  discontinuedCount: number;
  withoutOwnerCount: number;
  withoutCiCount: number;
  publishedOfferingsCount: number;
  byCategory: Array<{ name: string; count: number }>;
  byCriticality: Array<{ key: CiCriticality; count: number }>;
}

export async function listServiceCatalogData(
  organizationId: string,
  canAdmin: boolean
) {
  const supabase = await createSupabaseServerClient();

  const [
    { data: srvRows },
    { data: catRows },
    { data: offRows },
    { data: slaRows },
    { data: ciRows },
    { data: profileRows },
  ] = await Promise.all([
    supabase
      .from("service_catalog_items")
      .select("*")
      .eq("organization_id", organizationId)
      .order("name", { ascending: true }),
    supabase
      .from("service_categories")
      .select("*")
      .or(`organization_id.is.null,organization_id.eq.${organizationId}`)
      .order("sort_order", { ascending: true }),
    supabase
      .from("service_offerings")
      .select("*")
      .eq("organization_id", organizationId)
      .order("name", { ascending: true }),
    supabase
      .from("incident_sla_policies")
      .select("id, name, priority")
      .eq("organization_id", organizationId),
    supabase
      .from("configuration_items")
      .select("id, code, name")
      .eq("organization_id", organizationId),
    supabase.from("profiles").select("id, full_name, email"),
  ]);

  const profileMap = new Map(
    (profileRows ?? []).map((p) => [
      p.id,
      p.full_name || p.email.split("@")[0],
    ])
  );
  const ciMap = new Map(
    (ciRows ?? []).map((c) => [c.id, `${c.code} — ${c.name}`])
  );
  const slaMap = new Map(
    (slaRows ?? []).map((s) => [s.id, `${s.priority} · ${s.name}`])
  );

  const visibleSrvRows = (srvRows ?? []).filter(
    (s) => canAdmin || s.status === "published"
  );

  const offerings: ServiceOfferingRow[] = (offRows ?? [])
    .filter((o) => canAdmin || o.status === "published")
    .map((o) => ({
      id: o.id,
      serviceId: o.service_id,
      name: o.name,
      description: o.description,
      eligibleAudience: o.eligible_audience,
      serviceConditions: o.service_conditions,
      supportHours: o.support_hours,
      informedAvailability: o.informed_availability,
      criticality: o.criticality,
      supportInfo: o.support_info,
      supportChannel: o.support_channel,
      slaPolicyId: o.sla_policy_id,
      slaPolicyName: o.sla_policy_id ? slaMap.get(o.sla_policy_id) ?? null : null,
      status: o.status,
    }));

  const offCountBySrv = new Map<string, number>();
  for (const o of offerings) {
    offCountBySrv.set(o.serviceId, (offCountBySrv.get(o.serviceId) ?? 0) + 1);
  }

  const services: ServiceCatalogRow[] = visibleSrvRows.map((s) => ({
    id: s.id,
    serviceCode: s.service_code,
    name: s.name,
    shortDescription: s.short_description,
    detailedDescription: s.detailed_description,
    categoryId: s.category_id,
    categoryName: s.category_name,
    subcategory: s.subcategory,
    serviceScope: s.service_scope,
    targetAudience: s.target_audience,
    businessArea: s.business_area,
    businessValue: s.business_value,
    criticality: s.criticality,
    status: s.status,
    serviceOwnerId: s.service_owner_id,
    serviceOwnerName: s.service_owner_id
      ? profileMap.get(s.service_owner_id) ?? "Responsável"
      : null,
    technicalOwnerName: s.technical_owner_id
      ? profileMap.get(s.technical_owner_id) ?? "Técnico"
      : null,
    businessOwnerName: s.business_owner_name,
    supportTeam: s.support_team,
    supportChannel: s.support_channel,
    operationHours: s.operation_hours,
    supportHours: s.support_hours,
    maintenanceWindow: s.maintenance_window,
    configuredAvailability: s.configured_availability,
    proceduresNotes: s.procedures_notes,
    documentationUrl: s.documentation_url,
    ciId: s.ci_id,
    ciLabel: s.ci_id ? ciMap.get(s.ci_id) ?? null : null,
    publishedAt: s.published_at,
    updatedAt: s.updated_at,
    offeringsCount: offCountBySrv.get(s.id) ?? 0,
    missingEssentialInfo:
      !s.service_owner_id || !s.support_team || !s.support_channel,
  }));

  const catMap = new Map<string, number>();
  const critMap = new Map<CiCriticality, number>([
    ["critical", 0],
    ["high", 0],
    ["medium", 0],
    ["low", 0],
  ]);

  for (const s of services) {
    catMap.set(s.categoryName, (catMap.get(s.categoryName) ?? 0) + 1);
    critMap.set(s.criticality, (critMap.get(s.criticality) ?? 0) + 1);
  }

  const metrics: ServiceCatalogMetrics = {
    total: services.length,
    publishedCount: services.filter((s) => s.status === "published").length,
    draftCount: services.filter((s) => s.status === "draft").length,
    inReviewCount: services.filter((s) => s.status === "in_review").length,
    suspendedCount: services.filter((s) => s.status === "suspended").length,
    discontinuedCount: services.filter((s) => s.status === "discontinued").length,
    withoutOwnerCount: services.filter((s) => !s.serviceOwnerId).length,
    withoutCiCount: services.filter((s) => !s.ciId).length,
    publishedOfferingsCount: offerings.filter((o) => o.status === "published")
      .length,
    byCategory: Array.from(catMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    byCriticality: Array.from(critMap.entries()).map(([key, count]) => ({
      key,
      count,
    })),
  };

  return {
    services,
    offerings,
    categories: (catRows ?? []).map((c) => ({
      id: c.id,
      organizationId: c.organization_id,
      slug: c.slug,
      name: c.name,
      isActive: c.is_active,
    })),
    slaPolicies: (slaRows ?? []).map((s) => ({
      id: s.id,
      label: `${s.priority} · ${s.name}`,
    })),
    metrics,
  };
}

export async function getServiceCatalogDetail(
  organizationId: string,
  serviceId: string,
  canAdmin: boolean
) {
  const data = await listServiceCatalogData(organizationId, canAdmin);
  const service = data.services.find((s) => s.id === serviceId);
  if (!service) return null;

  const supabase = await createSupabaseServerClient();
  const [
    { data: histRows },
    { data: incRows },
    { data: probRows },
    { data: chgRows },
    { data: kbRows },
    { data: profileRows },
    ciRelRes,
  ] = await Promise.all([
    supabase
      .from("service_catalog_history")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("service_id", serviceId)
      .order("created_at", { ascending: false }),
    supabase
      .from("incidents")
      .select("id, incident_number, title, status, priority")
      .eq("organization_id", organizationId)
      .ilike("affected_service", `%${service.name}%`)
      .limit(10),
    supabase
      .from("problems")
      .select("id, problem_number, title, status, priority")
      .eq("organization_id", organizationId)
      .ilike("affected_service", `%${service.name}%`)
      .limit(10),
    supabase
      .from("changes")
      .select("id, change_number, title, status, risk_level")
      .eq("organization_id", organizationId)
      .ilike("affected_service", `%${service.name}%`)
      .limit(10),
    supabase
      .from("knowledge_articles")
      .select("id, article_number, title, status")
      .eq("organization_id", organizationId)
      .ilike("affected_service", `%${service.name}%`)
      .limit(10),
    supabase.from("profiles").select("id, full_name, email"),
    service.ciId
      ? supabase
          .from("ci_relationships")
          .select("id, relationship_type, target_ci_id, source_ci_id")
          .eq("organization_id", organizationId)
          .or(`source_ci_id.eq.${service.ciId},target_ci_id.eq.${service.ciId}`)
      : Promise.resolve({ data: [] }),
  ]);

  const profileMap = new Map(
    (profileRows ?? []).map((p) => [
      p.id,
      p.full_name || p.email.split("@")[0],
    ])
  );

  return {
    service,
    offerings: data.offerings.filter((o) => o.serviceId === serviceId),
    slaPolicies: data.slaPolicies,
    history: (histRows ?? []).map((h) => ({
      id: h.id,
      previousStatus: h.previous_status,
      newStatus: h.new_status,
      notes: h.notes,
      actorName: h.actor_id
        ? profileMap.get(h.actor_id) ?? "Usuário"
        : "Sistema",
      createdAt: h.created_at,
    })),
    relatedIncidents: incRows ?? [],
    relatedProblems: probRows ?? [],
    relatedChanges: chgRows ?? [],
    relatedArticles: kbRows ?? [],
    ciRelationshipsCount: (ciRelRes.data ?? []).length,
  };
}
