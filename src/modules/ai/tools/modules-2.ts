import { listProblemsData } from "@/modules/problems/queries";
import { listChangesData } from "@/modules/changes/queries";
import { listKnowledgeData } from "@/modules/knowledge/queries";
import { getReportsAnalyticsData } from "@/modules/reports/queries";
import { listServiceCatalogData } from "@/modules/services/queries";
import {
  clampLimit,
  clampPage,
  matchesText,
  paginateItems,
  strArg,
  type AiReadToolDefinition,
} from "./types";

export const queryProblemsTool: AiReadToolDefinition = {
  name: "query_problems",
  module: "Problem Management",
  description:
    "Consulta problemas registrados, causa-raiz, Known Errors (KEDB), workarounds, incidentes vinculados e status.",
  requiredPermission: "problems:read",
  allowedParams: ["search", "status", "knownErrorOnly", "openOnly", "page", "limit"],
  async execute(ctx, args) {
    const search = strArg(args.search);
    const status = strArg(args.status);
    const knownErrorOnly = Boolean(args.knownErrorOnly);
    const openOnly = Boolean(args.openOnly);
    const page = clampPage(args.page);
    const limit = clampLimit(args.limit);

    const data = await listProblemsData(ctx.organizationId);
    const filtered = data.problems.filter((p) => {
      if (openOnly && (p.status === "resolved" || p.status === "closed")) return false;
      if (status && p.status !== status) return false;
      if (knownErrorOnly && !p.hasKnownError) return false;
      return matchesText([p.problemNumber, p.title, p.affectedService, p.categoryName], search);
    });

    const pageItems = paginateItems(filtered, page, limit);
    return {
      tool: "query_problems",
      module: "Problem Management",
      ok: true,
      totalCount: filtered.length,
      returnedCount: pageItems.length,
      page,
      limit,
      filtersApplied: { search, status, knownErrorOnly, openOnly },
      metrics: { totalProblems: data.problems.length },
      items: pageItems.map((p) => ({
        id: p.id,
        code: p.problemNumber,
        title: `${p.problemNumber} — ${p.title}`,
        subtitle: `Prioridade: ${p.priority} • KEDB: ${p.hasKnownError ? "Sim" : "Não"}`,
        status: p.status,
        href: `/problems/${p.id}`,
      })),
    };
  },
};

export const queryChangesTool: AiReadToolDefinition = {
  name: "query_changes",
  module: "Change Management",
  description:
    "Consulta mudanças planejadas, aguardando aprovação/CAB, em execução, alto risco, emergenciais e janelas programadas.",
  requiredPermission: "changes:read",
  allowedParams: ["search", "status", "riskLevel", "changeType", "page", "limit"],
  async execute(ctx, args) {
    const search = strArg(args.search);
    const status = strArg(args.status);
    const riskLevel = strArg(args.riskLevel);
    const changeType = strArg(args.changeType);
    const page = clampPage(args.page);
    const limit = clampLimit(args.limit);

    const data = await listChangesData(ctx.organizationId);
    const filtered = data.changes.filter((c) => {
      if (status && c.status !== status) return false;
      if (riskLevel && c.riskLevel !== riskLevel) return false;
      if (changeType && c.changeType !== changeType) return false;
      return matchesText([c.changeNumber, c.title, c.categoryName, c.assignedUserName], search);
    });

    const pageItems = paginateItems(filtered, page, limit);
    return {
      tool: "query_changes",
      module: "Change Management",
      ok: true,
      totalCount: filtered.length,
      returnedCount: pageItems.length,
      page,
      limit,
      filtersApplied: { search, status, riskLevel, changeType },
      metrics: { totalChanges: data.changes.length },
      items: pageItems.map((c) => ({
        id: c.id,
        code: c.changeNumber,
        title: `${c.changeNumber} — ${c.title}`,
        subtitle: `Tipo: ${c.changeType} • Risco: ${c.riskLevel} • Resp.: ${c.assignedUserName ?? "—"}`,
        status: c.status,
        href: `/changes/${c.id}`,
      })),
    };
  },
};

export const queryKnowledgeTool: AiReadToolDefinition = {
  name: "query_knowledge",
  module: "Knowledge Management",
  description:
    "Pesquisa artigos, procedimentos e soluções na Base de Conhecimento respeitando status de publicação e visibilidade.",
  requiredPermission: "knowledge:read",
  allowedParams: ["search", "category", "page", "limit"],
  async execute(ctx, args) {
    const search = strArg(args.search);
    const category = strArg(args.category);
    const page = clampPage(args.page);
    const limit = clampLimit(args.limit);

    const data = await listKnowledgeData(
      ctx.organizationId,
      ctx.userId,
      ctx.userRole
    );

    // Respeitar regras de publicação: somente artigos publicados para leitura do assistente
    const filtered = data.articles.filter((a) => {
      if (a.status !== "published") return false;
      if (category && !matchesText([a.categoryName], category)) return false;
      return matchesText([a.articleNumber, a.title, a.summary, a.categoryName, ...(a.tags ?? [])], search);
    });

    const pageItems = paginateItems(filtered, page, limit);
    return {
      tool: "query_knowledge",
      module: "Knowledge Management",
      ok: true,
      totalCount: filtered.length,
      returnedCount: pageItems.length,
      page,
      limit,
      filtersApplied: { search, category },
      metrics: { publishedCount: data.articles.filter((a) => a.status === "published").length },
      items: pageItems.map((a) => ({
        id: a.id,
        code: a.articleNumber,
        title: `${a.articleNumber} — ${a.title}`,
        subtitle: `${a.categoryName ?? "Geral"} • Tipo: ${a.articleType}`,
        status: a.status,
        href: `/knowledge/${a.id}`,
      })),
    };
  },
};

export const queryReportsTool: AiReadToolDefinition = {
  name: "query_reports",
  module: "Reports & Analytics",
  description:
    "Consulta indicadores executivos consolidados dos módulos (CMDB, Ativos, SAM, Incidentes, SLA, Problemas, Mudanças e Discovery).",
  requiredPermission: "reports:read",
  allowedParams: ["period"],
  async execute(ctx, args) {
    const periodRaw = strArg(args.period) ?? "30d";
    const period =
      periodRaw === "7d" || periodRaw === "30d" || periodRaw === "90d" || periodRaw === "all"
        ? periodRaw
        : "30d";

    const report = await getReportsAnalyticsData({
      organizationId: ctx.organizationId,
      userId: ctx.userId,
      userRole: ctx.userRole,
      organizationsCount: ctx.organizationsCount,
      period,
    });

    return {
      tool: "query_reports",
      module: "Reports & Analytics",
      ok: true,
      totalCount: 1,
      returnedCount: 1,
      page: 1,
      limit: 1,
      filtersApplied: { period },
      metrics: {
        executive: report.executive,
      },
      items: [
        {
          id: "reports-overview",
          title: `Painel Reports & Analytics (${period})`,
          subtitle: "Indicadores consolidados em tempo real da organização ativa.",
          href: "/reports",
        },
      ],
    };
  },
};

export const queryServicesTool: AiReadToolDefinition = {
  name: "query_services",
  module: "Service Catalog",
  description:
    "Consulta serviços publicados no Catálogo de Serviços de TI, categorias, ofertas de serviço e status.",
  requiredPermission: "services:read",
  allowedParams: ["search", "status", "page", "limit"],
  async execute(ctx, args) {
    const search = strArg(args.search);
    const status = strArg(args.status);
    const page = clampPage(args.page);
    const limit = clampLimit(args.limit);

    const data = await listServiceCatalogData(ctx.organizationId, false);
    const filtered = data.services.filter((s) => {
      if (status && s.status !== status) return false;
      return matchesText([s.serviceCode, s.name, s.categoryName, s.shortDescription], search);
    });

    const pageItems = paginateItems(filtered, page, limit);
    return {
      tool: "query_services",
      module: "Service Catalog",
      ok: true,
      totalCount: filtered.length,
      returnedCount: pageItems.length,
      page,
      limit,
      filtersApplied: { search, status },
      metrics: {
        totalServices: data.services.length,
        offeringsCount: data.offerings.length,
      },
      items: pageItems.map((s) => ({
        id: s.id,
        code: s.serviceCode,
        title: `${s.serviceCode} — ${s.name}`,
        subtitle: `${s.categoryName ?? "Sem categoria"} • Ofertas: ${
          data.offerings.filter((o) => o.serviceId === s.id).length
        }`,
        status: s.status,
        href: `/services/${s.id}`,
      })),
    };
  },
};
