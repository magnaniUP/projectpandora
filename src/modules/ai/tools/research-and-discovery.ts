import { runExternalResearch, type ExternalResearchSource } from "@/lib/ai/research";
import { listConfigurationItems } from "@/modules/cmdb/queries";
import { listDiscoveryData } from "@/modules/discovery/queries";
import { listEndpointAgentsData } from "@/modules/agents/queries";
import { runDiscoveryJobAction } from "@/modules/discovery/actions";
import { DISCOVERY_METHOD_META } from "@/modules/discovery/constants";
import type { CiEnvironment, DiscoveryMethod } from "@/types/database";
import { strArg, type AiReadToolDefinition } from "./types";
import { readStr, type AiWriteToolDefinition } from "./write-types";

export const externalResearchTool: AiReadToolDefinition = {
  name: "external_research",
  module: "Pesquisa Externa",
  description:
    "Pesquisa documentação oficial, ciclo de vida/suporte de software (endoflife.date), vulnerabilidades oficiais (OSV.dev), URLs HTTPS públicas ou referências técnicas.",
  requiredPermission: "ai:use",
  allowedParams: [
    "query",
    "productLifecycleSlug",
    "vulnerabilityPackage",
    "vulnerabilityEcosystem",
    "officialUrl",
  ],
  async execute(_ctx, args) {
    const query = strArg(args.query, 200);
    if (!query) {
      return {
        tool: "external_research",
        module: "Pesquisa Externa",
        ok: false,
        error: "Parâmetro 'query' é obrigatório para pesquisa externa.",
        totalCount: 0,
        returnedCount: 0,
        page: 1,
        limit: 8,
        filtersApplied: {},
        items: [],
      };
    }

    const res = await runExternalResearch({
      query,
      productLifecycleSlug: strArg(args.productLifecycleSlug, 60),
      vulnerabilityPackage: strArg(args.vulnerabilityPackage, 80),
      vulnerabilityEcosystem: strArg(args.vulnerabilityEcosystem, 40),
      officialUrl: strArg(args.officialUrl, 300),
    });

    return {
      tool: "external_research",
      module: "Pesquisa Externa",
      ok: true,
      totalCount: res.sources.length,
      returnedCount: res.sources.length,
      page: 1,
      limit: 8,
      filtersApplied: {
        query,
        productLifecycleSlug: strArg(args.productLifecycleSlug, 60),
        vulnerabilityPackage: strArg(args.vulnerabilityPackage, 80),
        officialUrl: strArg(args.officialUrl, 300),
      },
      metrics: {
        queriedAt: res.queriedAt,
        warnings: res.warnings,
        externalSources: res.sources as unknown as Array<Record<string, unknown>>,
      },
      items: res.sources.map((s: ExternalResearchSource, idx: number) => ({
        id: `ext-${idx}`,
        title: s.title,
        subtitle: `${s.domain} • Confiabilidade: ${s.reliability}${
          s.publishedAt ? ` • Pub.: ${s.publishedAt}` : ""
        }`,
        status: s.reliability,
        href: s.url,
      })),
    };
  },
};

export const analyzeDiscoveryReconciliationTool: AiReadToolDefinition = {
  name: "analyze_discovery_reconciliation",
  module: "Discovery & Reconciliação",
  description:
    "Analisa divergências reais entre Discovery, Agentes Endpoint e CMDB: dispositivos sem CI, duplicidades, conflitos, achados abertos e agentes sem comunicação.",
  requiredPermission: "discovery:read",
  allowedParams: ["focus"],
  async execute(ctx, args) {
    const focus = strArg(args.focus, 64) ?? "all";
    const [disc, agentsData, cis] = await Promise.all([
      listDiscoveryData(ctx.organizationId),
      listEndpointAgentsData(ctx.organizationId),
      listConfigurationItems(ctx.organizationId),
    ]);

    const unmatchedResults = disc.results.filter(
      (r) => r.matchStatus === "new_device" || r.approvalStatus === "pending"
    );
    const possibleDuplicates = disc.results.filter(
      (r) => r.matchStatus === "possible_duplicate"
    );
    const conflictResults = disc.results.filter(
      (r) => r.matchStatus === "conflict"
    );
    const openFindings = disc.findings.filter((f) => f.status === "open");
    const offlineAgents = agentsData.agents.filter(
      (a) => a.effectiveStatus === "offline" || a.effectiveStatus === "pending_activation"
    );

    const linkedCiIds = new Set(
      agentsData.agents.map((a) => a.matchedCiId).filter(Boolean) as string[]
    );
    const cisWithoutAgent = cis.filter(
      (c) =>
        (c.ciCategory === "infrastructure" || c.ciCategory === "hardware") &&
        !linkedCiIds.has(c.id)
    );

    const summaryItems = [
      ...unmatchedResults.slice(0, 5).map((r) => ({
        id: r.id,
        title: `Sem CI: ${r.hostname ?? r.ipAddress ?? "Dispositivo"}`,
        subtitle: `Match: ${r.matchStatus} • Aprovação: ${r.approvalStatus} • Coletado: ${r.collectedAt}`,
        status: "pending_reconciliation",
        href: "/discovery",
      })),
      ...offlineAgents.slice(0, 5).map((a) => ({
        id: a.id,
        code: a.agentIdentifier,
        title: `Agente sem comunicação: ${a.hostname}`,
        subtitle: `SO: ${a.osName} • Último contato: ${a.lastSeenAt ?? "Nunca"}`,
        status: a.effectiveStatus,
        href: "/agents",
      })),
      ...openFindings.slice(0, 5).map((f) => ({
        id: f.id,
        title: f.title,
        subtitle: `Tipo: ${f.findingType} • Severidade: ${f.severity}`,
        status: f.status,
        href: "/discovery",
      })),
    ];

    return {
      tool: "analyze_discovery_reconciliation",
      module: "Discovery & Reconciliação",
      ok: true,
      totalCount:
        unmatchedResults.length +
        possibleDuplicates.length +
        conflictResults.length +
        offlineAgents.length +
        openFindings.length,
      returnedCount: summaryItems.length,
      page: 1,
      limit: 15,
      filtersApplied: { focus },
      metrics: {
        totalCis: cis.length,
        totalDiscoveryResults: disc.results.length,
        unmatchedNewDevicesCount: unmatchedResults.length,
        possibleDuplicatesCount: possibleDuplicates.length,
        conflictsCount: conflictResults.length,
        openFindingsCount: openFindings.length,
        offlineAgentsCount: offlineAgents.length,
        infrastructureCisWithoutAgentCount: cisWithoutAgent.length,
      },
      items: summaryItems,
    };
  },
};

export const discoveryRunScanTool: AiWriteToolDefinition = {
  name: "discovery.run_scan",
  module: "discovery",
  label: "Executar Discovery Autorizado",
  description:
    "Prepara solicitação de execução de Discovery (somente métodos suportados e configurações autorizadas da organização, exigindo confirmação explícita).",
  requiredPermission: "discovery:manage",
  allowedParams: ["title", "method", "environment", "scopeSummary"],
  async prepare(_ctx, args) {
    const rawMethod = (readStr(args.method, 64) ?? "local_runtime_inspection") as DiscoveryMethod;
    const meta = DISCOVERY_METHOD_META[rawMethod];

    if (!meta || !meta.supportedInCurrentEnv) {
      return {
        ok: false,
        needsClarification: false,
        error: `Método de Discovery "${rawMethod}" não é executável diretamente neste ambiente (use Agente Endpoint ou Inspeção Local).`,
      };
    }

    const title =
      readStr(args.title, 160) ?? `Discovery Assistido (${meta.label})`;
    const proposedPayload = {
      title,
      method: rawMethod,
      environment: (readStr(args.environment, 32) ?? "production") as CiEnvironment,
      scopeSummary: readStr(args.scopeSummary, 200) ?? "Runtime local autorizado",
    };

    return {
      ok: true,
      module: "discovery",
      operationType: "discovery.run_scan",
      operationLabel: `Executar Discovery: ${title}`,
      targetRecordId: null,
      targetRecordLabel: title,
      currentValues: null,
      proposedPayload,
      changedFields: Object.keys(proposedPayload),
      warnings: [
        "Varreduras externas arbitrárias são bloqueadas; apenas conectores suportados na organização serão executados.",
      ],
      consequences: [`Será criada uma tarefa real em discovery_jobs (${meta.label}).`],
    };
  },
  async execute(_ctx, _targetId, payload) {
    const res = await runDiscoveryJobAction({
      title: String(payload.title),
      method: payload.method as DiscoveryMethod,
      environment: payload.environment as CiEnvironment,
      scopeSummary: payload.scopeSummary ? String(payload.scopeSummary) : undefined,
      requireApproval: true,
    });
    if (!res.ok) return { ok: false, message: res.error, error: res.error };
    return {
      ok: true,
      resultRecordId: res.jobId,
      resultHref: "/discovery",
      message: `Discovery executado (${res.totalFound} dispositivo(s) encontrado(s)).`,
    };
  },
};
