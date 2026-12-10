import { hasPermission } from "@/lib/permissions";
import { getReportsAnalyticsData } from "@/modules/reports/queries";
import { listIncidentsData } from "@/modules/incidents/queries";
import { listAssets } from "@/modules/assets/queries";
import { listConfigurationItems } from "@/modules/cmdb/queries";
import { listSoftwareData } from "@/modules/sam/queries";
import { listChangesData } from "@/modules/changes/queries";
import { listProblemsData } from "@/modules/problems/queries";
import { listDiscoveryData } from "@/modules/discovery/queries";
import { strArg, type AiReadToolDefinition } from "./types";

export interface ReportAnomalyItem {
  title: string;
  module: string;
  criterion: string;
  evidenceCount: number;
  impact: "alto" | "medio" | "baixo";
  recommendation: string;
  kind: "statistical_anomaly" | "confirmed_gap";
}

export interface IntelligentReportPayload {
  title: string;
  period: string;
  generatedAt: string;
  modulesIncluded: string[];
  kpis: Array<{ label: string; value: string | number; note?: string }>;
  monthlyTrend: {
    metric: string;
    months: Array<{ month: string; count: number }>;
    sampleSize: number;
    methodology: string;
    sampleWarning: string | null;
  };
  anomalies: ReportAnomalyItem[];
  tableHeaders: string[];
  tableRows: Array<Array<string | number>>;
}

function groupByYearMonth(dates: Array<string | null | undefined>): Array<{ month: string; count: number }> {
  const counts = new Map<string, number>();
  for (const d of dates) {
    if (!d) continue;
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) continue;
    const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-6)
    .map(([month, count]) => ({ month, count }));
}

export const generateIntelligentReportTool: AiReadToolDefinition = {
  name: "generate_intelligent_report",
  module: "Reports & Analytics Inteligente",
  description:
    "Gera relatório executivo ou multimódulo com KPIs reais, evolução mensal histórica, anomalias/pontos de atenção e tabela exportável em CSV.",
  requiredPermission: "reports:read",
  allowedParams: ["focus", "period"],
  async execute(ctx, args) {
    const focus = strArg(args.focus, 64) ?? "executive";
    const periodRaw = strArg(args.period, 16) ?? "30d";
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

    const modulesIncluded: string[] = ["Reports & Analytics"];
    const anomalies: ReportAnomalyItem[] = [];
    const tableHeaders = ["Módulo", "Indicador", "Valor Atual", "Observação"];
    const tableRows: Array<Array<string | number>> = [];

    const [cis, assets, sam, incidentsData, problemsData, changesData, discData] =
      await Promise.all([
        hasPermission(ctx.userRole, "cmdb:read")
          ? listConfigurationItems(ctx.organizationId)
          : Promise.resolve([]),
        hasPermission(ctx.userRole, "assets:read")
          ? listAssets(ctx.organizationId)
          : Promise.resolve([]),
        hasPermission(ctx.userRole, "sam:read")
          ? listSoftwareData(ctx.organizationId)
          : Promise.resolve(null),
        hasPermission(ctx.userRole, "incidents:read")
          ? listIncidentsData(ctx.organizationId)
          : Promise.resolve(null),
        hasPermission(ctx.userRole, "problems:read")
          ? listProblemsData(ctx.organizationId)
          : Promise.resolve(null),
        hasPermission(ctx.userRole, "changes:read")
          ? listChangesData(ctx.organizationId)
          : Promise.resolve(null),
        hasPermission(ctx.userRole, "discovery:read")
          ? listDiscoveryData(ctx.organizationId)
          : Promise.resolve(null),
      ]);

    if (hasPermission(ctx.userRole, "cmdb:read")) {
      modulesIncluded.push("CMDB");
      const incompleteCis = cis.filter((c) => !c.manufacturer || !c.location);
      tableRows.push(["CMDB", "Total de Configuration Items", cis.length, `${incompleteCis.length} sem fabricante ou localização`]);
      if (incompleteCis.length > 0) {
        anomalies.push({
          title: "CIs com dados técnicos/localização incompletos",
          module: "CMDB",
          criterion: "manufacturer IS NULL OR location IS NULL",
          evidenceCount: incompleteCis.length,
          impact: "medio",
          recommendation: "Completar fabricante e localização via atualização assistida (Etapa 17.2) ou Discovery.",
          kind: "confirmed_gap",
        });
      }
    }

    if (hasPermission(ctx.userRole, "assets:read")) {
      modulesIncluded.push("ITAM");
      const unassigned = assets.filter((a) => !a.assignedUserName);
      const now = Date.now();
      const expiringWarranty = assets.filter((a) => {
        if (!a.warrantyEndDate) return false;
        const ts = new Date(a.warrantyEndDate).getTime();
        return ts >= now && ts <= now + 30 * 86400000;
      });
      tableRows.push(["ITAM", "Total de Ativos", assets.length, `${unassigned.length} sem responsável`]);
      if (unassigned.length > 0) {
        anomalies.push({
          title: "Ativos patrimoniais sem responsável atribuído",
          module: "ITAM",
          criterion: "assigned_user_id IS NULL",
          evidenceCount: unassigned.length,
          impact: "medio",
          recommendation: "Revisar e atribuir responsáveis aos ativos.",
          kind: "confirmed_gap",
        });
      }
      if (expiringWarranty.length > 0) {
        anomalies.push({
          title: "Ativos com garantia vencendo em 30 dias",
          module: "ITAM",
          criterion: "warranty_end_date entre hoje e +30 dias",
          evidenceCount: expiringWarranty.length,
          impact: "alto",
          recommendation: "Avaliar renovação de garantia ou substituição.",
          kind: "confirmed_gap",
        });
      }
    }

    if (sam) {
      modulesIncluded.push("SAM");
      const unlicensed = sam.installations.filter((i) => !i.licenseId);
      tableRows.push(["SAM", "Instalações de Software", sam.installations.length, `${unlicensed.length} sem licença associada`]);
      if (unlicensed.length > 0) {
        anomalies.push({
          title: "Instalações de software sem licença vinculada",
          module: "SAM",
          criterion: "license_id IS NULL em software_installations",
          evidenceCount: unlicensed.length,
          impact: "medio",
          recommendation: "Revisar atribuições de licença no módulo SAM.",
          kind: "confirmed_gap",
        });
      }
    }

    let monthlyMonths: Array<{ month: string; count: number }> = [];
    let sampleSize = 0;

    if (incidentsData) {
      modulesIncluded.push("Incident Management");
      const breached = incidentsData.incidents.filter((i) => i.liveSlaStatus === "breached");
      const openInc = incidentsData.incidents.filter(
        (i) => i.status !== "closed" && i.status !== "cancelled" && i.status !== "resolved"
      );
      tableRows.push(["Incidents", "Incidentes Abertos", openInc.length, `${breached.length} com SLA violado`]);
      monthlyMonths = groupByYearMonth(incidentsData.incidents.map((i) => i.openedAt));
      sampleSize = incidentsData.incidents.length;

      if (breached.length > 0) {
        anomalies.push({
          title: "Incidentes com SLA violado",
          module: "Incident Management",
          criterion: "liveSlaStatus === 'breached'",
          evidenceCount: breached.length,
          impact: "alto",
          recommendation: "Priorizar atendimento imediato e revisar gargalos de fila.",
          kind: "confirmed_gap",
        });
      }
    }

    if (problemsData) {
      modulesIncluded.push("Problem Management");
      const openProb = problemsData.problems.filter(
        (p) => p.status !== "resolved" && p.status !== "closed"
      );
      tableRows.push(["Problems", "Problemas Abertos", openProb.length, `${problemsData.problems.filter((p) => p.hasKnownError).length} com Known Error`]);
    }

    if (changesData) {
      modulesIncluded.push("Change Management");
      const highRisk = changesData.changes.filter((c) => c.riskLevel === "high" || c.riskLevel === "critical");
      tableRows.push(["Changes", "Total de Mudanças", changesData.changes.length, `${highRisk.length} de alto risco/críticas`]);
    }

    if (discData) {
      modulesIncluded.push("Discovery");
      const pendingDisc = discData.results.filter((r) => r.approvalStatus === "pending");
      tableRows.push(["Discovery", "Resultados Coletados", discData.results.length, `${pendingDisc.length} pendentes de reconciliação`]);
    }

    const sampleWarning =
      sampleSize < 10
        ? `Amostra reduzida (${sampleSize} incidente(s) no histórico). Projeções estatísticas não são recomendadas com menos de 10 registros.`
        : null;

    const reportPayload: IntelligentReportPayload = {
      title: `Relatório Inteligente (${focus}) — Período ${period}`,
      period,
      generatedAt: new Date().toISOString(),
      modulesIncluded,
      kpis: [
        { label: "CIs na CMDB", value: report.executive.cisCount },
        { label: "Ativos ITAM", value: report.executive.assetsCount },
        { label: "Softwares (SAM)", value: report.executive.softwareCount },
        { label: "Incidentes", value: report.executive.incidentsCount },
        { label: "Problemas", value: report.executive.problemsCount },
        { label: "Mudanças", value: report.executive.changesCount },
      ],
      monthlyTrend: {
        metric: "Incidentes por mês (histórico real)",
        months: monthlyMonths,
        sampleSize,
        methodology: "Agrupamento mensal real por data de abertura (opened_at) sem extrapolação sintética.",
        sampleWarning,
      },
      anomalies,
      tableHeaders,
      tableRows,
    };

    return {
      tool: "generate_intelligent_report",
      module: "Reports & Analytics Inteligente",
      ok: true,
      totalCount: tableRows.length,
      returnedCount: tableRows.length,
      page: 1,
      limit: 25,
      filtersApplied: { focus, period },
      metrics: {
        reportPayload: reportPayload as unknown as Record<string, unknown>,
      },
      items: [
        {
          id: "report-analytics-link",
          title: `Abrir Reports & Analytics oficial (${period})`,
          href: "/reports",
        },
      ],
    };
  },
};
