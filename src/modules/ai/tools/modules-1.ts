import { listConfigurationItems } from "@/modules/cmdb/queries";
import { listAssets } from "@/modules/assets/queries";
import { listSoftwareData } from "@/modules/sam/queries";
import { listDiscoveryData } from "@/modules/discovery/queries";
import { listEndpointAgentsData } from "@/modules/agents/queries";
import { listIncidentsData } from "@/modules/incidents/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  clampLimit,
  clampPage,
  matchesText,
  paginateItems,
  strArg,
  type AiReadToolDefinition,
} from "./types";

export const queryCmdbTool: AiReadToolDefinition = {
  name: "query_cmdb",
  module: "CMDB",
  description:
    "Consulta Configuration Items (CIs): servidores, equipamentos de rede, desktops, aplicações, bancos de dados, status operacional, ambiente, localização e relacionamentos.",
  requiredPermission: "cmdb:read",
  allowedParams: ["search", "category", "operationalStatus", "environment", "withoutRelationships", "page", "limit"],
  async execute(ctx, args) {
    const search = strArg(args.search);
    const category = strArg(args.category);
    const operationalStatus = strArg(args.operationalStatus);
    const environment = strArg(args.environment);
    const withoutRelationships = Boolean(args.withoutRelationships);
    const page = clampPage(args.page);
    const limit = clampLimit(args.limit);

    const cis = await listConfigurationItems(ctx.organizationId);
    let orphanSet: Set<string> | null = null;
    if (withoutRelationships) {
      const supabase = await createSupabaseServerClient();
      const { data: rels } = await supabase
        .from("ci_relationships")
        .select("source_ci_id, target_ci_id")
        .eq("organization_id", ctx.organizationId);
      const connected = new Set<string>();
      for (const r of rels ?? []) {
        connected.add(r.source_ci_id);
        connected.add(r.target_ci_id);
      }
      orphanSet = new Set(cis.filter((c) => !connected.has(c.id)).map((c) => c.id));
    }

    const filtered = cis.filter((c) => {
      if (category && !matchesText([c.ciCategory, c.ciTypeName, c.ciTypeSlug], category)) {
        return false;
      }
      if (operationalStatus && c.operationalStatus !== operationalStatus) return false;
      if (environment && c.environment !== environment) return false;
      if (orphanSet && !orphanSet.has(c.id)) return false;
      return matchesText(
        [c.code, c.name, c.ciTypeName, c.ciCategory, c.manufacturer, c.model, c.location],
        search
      );
    });

    const pageItems = paginateItems(filtered, page, limit);
    return {
      tool: "query_cmdb",
      module: "CMDB",
      ok: true,
      totalCount: filtered.length,
      returnedCount: pageItems.length,
      page,
      limit,
      filtersApplied: { search, category, operationalStatus, environment, withoutRelationships },
      metrics: { totalInOrg: cis.length },
      items: pageItems.map((c) => ({
        id: c.id,
        code: c.code,
        title: `${c.code} — ${c.name}`,
        subtitle: `${c.ciTypeName} (${c.ciCategory}) • ${c.environment}${c.location ? ` • ${c.location}` : ""}`,
        status: c.operationalStatus,
        href: `/cmdb/${c.id}`,
      })),
    };
  },
};

export const queryAssetsTool: AiReadToolDefinition = {
  name: "query_assets",
  module: "IT Asset Management",
  description:
    "Consulta ativos patrimoniais, responsáveis, departamentos, localização, garantias próximas do vencimento, valores e status de ciclo de vida.",
  requiredPermission: "assets:read",
  allowedParams: ["search", "lifecycleStatus", "unassignedOnly", "warrantyExpiringDays", "page", "limit"],
  async execute(ctx, args) {
    const search = strArg(args.search);
    const lifecycleStatus = strArg(args.lifecycleStatus);
    const unassignedOnly = Boolean(args.unassignedOnly);
    const warrantyExpiringDays =
      typeof args.warrantyExpiringDays === "number" ? args.warrantyExpiringDays : null;
    const page = clampPage(args.page);
    const limit = clampLimit(args.limit);

    const assets = await listAssets(ctx.organizationId);
    const now = Date.now();
    const cutoff =
      warrantyExpiringDays && warrantyExpiringDays > 0
        ? now + warrantyExpiringDays * 86400000
        : null;

    const filtered = assets.filter((a) => {
      if (lifecycleStatus && a.lifecycleStatus !== lifecycleStatus) return false;
      if (unassignedOnly && a.assignedUserName) return false;
      if (cutoff) {
        if (!a.warrantyEndDate) return false;
        const wTs = new Date(a.warrantyEndDate).getTime();
        if (Number.isNaN(wTs) || wTs < now || wTs > cutoff) return false;
      }
      return matchesText(
        [a.assetTag, a.name, a.categoryName, a.department, a.assignedUserName, a.manufacturer, a.model],
        search
      );
    });

    const pageItems = paginateItems(filtered, page, limit);
    return {
      tool: "query_assets",
      module: "IT Asset Management",
      ok: true,
      totalCount: filtered.length,
      returnedCount: pageItems.length,
      page,
      limit,
      filtersApplied: { search, lifecycleStatus, unassignedOnly, warrantyExpiringDays },
      metrics: { totalAssetsInOrg: assets.length },
      items: pageItems.map((a) => ({
        id: a.id,
        code: a.assetTag,
        title: `${a.assetTag} — ${a.name}`,
        subtitle: `${a.categoryName} • Resp.: ${a.assignedUserName ?? "Sem responsável"}${
          a.warrantyEndDate ? ` • Garantia até ${a.warrantyEndDate}` : ""
        }`,
        status: a.lifecycleStatus,
        href: `/assets/${a.id}`,
      })),
    };
  },
};

export const querySamTool: AiReadToolDefinition = {
  name: "query_sam",
  module: "Software Asset Management",
  description:
    "Consulta catálogo de softwares, instalações detectadas, licenças, vencimentos e instalações sem licença associada.",
  requiredPermission: "sam:read",
  allowedParams: ["search", "unlicensedOnly", "expiringDays", "page", "limit"],
  async execute(ctx, args) {
    const search = strArg(args.search);
    const unlicensedOnly = Boolean(args.unlicensedOnly);
    const expiringDays = typeof args.expiringDays === "number" ? args.expiringDays : null;
    const page = clampPage(args.page);
    const limit = clampLimit(args.limit);

    const sam = await listSoftwareData(ctx.organizationId);
    const filteredInstalls = sam.installations.filter((inst) => {
      if (unlicensedOnly && inst.licenseId) return false;
      return matchesText([inst.productName, inst.ciName, inst.installedVersion], search);
    });

    const now = Date.now();
    const expiringLicenses = expiringDays
      ? sam.licenses.filter((l) => {
          if (!l.endDate) return false;
          const ts = new Date(l.endDate).getTime();
          return ts >= now && ts <= now + expiringDays * 86400000;
        })
      : [];

    const pageItems = paginateItems(filteredInstalls, page, limit);
    return {
      tool: "query_sam",
      module: "Software Asset Management",
      ok: true,
      totalCount: filteredInstalls.length,
      returnedCount: pageItems.length,
      page,
      limit,
      filtersApplied: { search, unlicensedOnly, expiringDays },
      metrics: {
        productsCount: sam.products.length,
        licensesCount: sam.licenses.length,
        installationsCount: sam.installations.length,
        expiringLicensesCount: expiringLicenses.length,
      },
      items: pageItems.map((i) => ({
        id: i.id,
        title: `${i.productName} ${i.installedVersion ?? ""}`.trim(),
        subtitle: `CI: ${i.ciName} • Licença: ${i.licenseId ? "Associada" : "Sem licença associada"}`,
        status: i.status,
        href: "/software",
      })),
    };
  },
};

export const queryDiscoveryTool: AiReadToolDefinition = {
  name: "query_discovery",
  module: "Discovery & Endpoint Agents",
  description:
    "Consulta dispositivos descobertos, execuções de Discovery, resultados pendentes de aprovação/reconciliação e status dos agentes endpoint.",
  requiredPermission: "discovery:read",
  allowedParams: ["search", "pendingOnly", "offlineAgentsOnly", "page", "limit"],
  async execute(ctx, args) {
    const search = strArg(args.search);
    const pendingOnly = Boolean(args.pendingOnly);
    const offlineAgentsOnly = Boolean(args.offlineAgentsOnly);
    const page = clampPage(args.page);
    const limit = clampLimit(args.limit);

    const [disc, agentsData] = await Promise.all([
      listDiscoveryData(ctx.organizationId),
      listEndpointAgentsData(ctx.organizationId),
    ]);

    if (offlineAgentsOnly) {
      const offline = agentsData.agents.filter(
        (a) =>
          (a.effectiveStatus === "offline" || a.effectiveStatus === "pending_activation") &&
          matchesText([a.hostname, a.agentIdentifier, a.osName], search)
      );
      const pageItems = paginateItems(offline, page, limit);
      return {
        tool: "query_discovery",
        module: "Discovery & Endpoint Agents",
        ok: true,
        totalCount: offline.length,
        returnedCount: pageItems.length,
        page,
        limit,
        filtersApplied: { search, offlineAgentsOnly },
        metrics: { totalAgents: agentsData.agents.length },
        items: pageItems.map((a) => ({
          id: a.id,
          code: a.agentIdentifier,
          title: `${a.hostname} (${a.osName})`,
          subtitle: `Último contato: ${a.lastSeenAt ?? "Nunca"}`,
          status: a.effectiveStatus,
          href: "/agents",
        })),
      };
    }

    const filteredResults = disc.results.filter((r) => {
      if (pendingOnly && r.approvalStatus !== "pending") return false;
      return matchesText([r.hostname, r.ipAddress, r.deviceType, r.matchStatus], search);
    });

    const pageItems = paginateItems(filteredResults, page, limit);
    return {
      tool: "query_discovery",
      module: "Discovery & Endpoint Agents",
      ok: true,
      totalCount: filteredResults.length,
      returnedCount: pageItems.length,
      page,
      limit,
      filtersApplied: { search, pendingOnly },
      metrics: {
        jobsCount: disc.jobs.length,
        agentsCount: agentsData.agents.length,
        openFindings: disc.findings.filter((f) => f.status === "open").length,
      },
      items: pageItems.map((r) => ({
        id: r.id,
        title: r.hostname ?? r.ipAddress ?? "Dispositivo",
        subtitle: `Match: ${r.matchStatus} • Aprovação: ${r.approvalStatus} • IP: ${r.ipAddress ?? "—"}`,
        status: r.approvalStatus,
        href: "/discovery",
      })),
    };
  },
};

export const queryIncidentsTool: AiReadToolDefinition = {
  name: "query_incidents",
  module: "Incident Management",
  description:
    "Consulta incidentes abertos, em andamento, prioridades (P1-P4), SLAs vencidos ou em risco, responsáveis e CIs afetados.",
  requiredPermission: "incidents:read",
  allowedParams: ["search", "priority", "status", "slaStatus", "openOnly", "page", "limit"],
  async execute(ctx, args) {
    const search = strArg(args.search);
    const priority = strArg(args.priority);
    const status = strArg(args.status);
    const slaStatus = strArg(args.slaStatus);
    const openOnly = Boolean(args.openOnly);
    const page = clampPage(args.page);
    const limit = clampLimit(args.limit);

    const data = await listIncidentsData(ctx.organizationId);
    const filtered = data.incidents.filter((inc) => {
      if (openOnly && (inc.status === "closed" || inc.status === "cancelled" || inc.status === "resolved")) {
        return false;
      }
      if (priority && inc.priority !== priority) return false;
      if (status && inc.status !== status) return false;
      if (slaStatus && inc.liveSlaStatus !== slaStatus) return false;
      return matchesText(
        [inc.incidentNumber, inc.title, inc.categoryName, inc.assignedUserName, inc.ciLabel],
        search
      );
    });

    const pageItems = paginateItems(filtered, page, limit);
    return {
      tool: "query_incidents",
      module: "Incident Management",
      ok: true,
      totalCount: filtered.length,
      returnedCount: pageItems.length,
      page,
      limit,
      filtersApplied: { search, priority, status, slaStatus, openOnly },
      metrics: {
        totalIncidents: data.incidents.length,
        breachedCount: data.incidents.filter((i) => i.liveSlaStatus === "breached").length,
        atRiskCount: data.incidents.filter((i) => i.liveSlaStatus === "at_risk").length,
      },
      items: pageItems.map((i) => ({
        id: i.id,
        code: i.incidentNumber,
        title: `${i.incidentNumber} — ${i.title}`,
        subtitle: `${i.priority} • SLA: ${i.liveSlaStatus} • Resp.: ${i.assignedUserName ?? "Não atribuído"}`,
        status: i.status,
        href: `/incidents/${i.id}`,
      })),
    };
  },
};
