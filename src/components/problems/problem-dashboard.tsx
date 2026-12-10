import {
  AlertTriangle,
  BookMarked,
  Bug,
  CheckCircle2,
  Clock,
  Flame,
  SearchCode,
  ShieldAlert,
} from "lucide-react";
import { ProblemDashboardMetrics } from "@/modules/problems/queries";
import { INCIDENT_PRIORITY_META } from "@/modules/incidents/constants";
import { PROBLEM_STATUS_META } from "@/modules/problems/constants";
import { Card } from "@/components/ui/card";

export function ProblemDashboard({
  metrics,
}: {
  metrics: ProblemDashboardMetrics;
}) {
  const kpis = [
    {
      label: "Total / Abertos",
      value: `${metrics.total} / ${metrics.openCount}`,
      sub: `${metrics.inInvestigationCount} em investigação · ${metrics.resolutionInProgressCount} em resolução`,
      icon: <Bug className="h-5 w-5 text-[#2196F3]" />,
      bg: "bg-[#E3F2FD]",
    },
    {
      label: "Causa-Raiz / Erros Conhecidos",
      value: `${metrics.rootCauseIdentifiedCount} / ${metrics.knownErrorsCount}`,
      sub: `${metrics.workaroundAvailableCount} com workaround · ${metrics.resolvedCount} resolvidos`,
      icon: <BookMarked className="h-5 w-5 text-[#1976D2]" />,
      bg: "bg-[#E3F2FD]",
    },
    {
      label: "Críticos (P1) / Sem Resp.",
      value: `${metrics.criticalCount} / ${metrics.unassignedCount}`,
      sub: `${metrics.overdueActionsProblemsCount} com ações atrasadas`,
      icon: <Flame className="h-5 w-5 text-rose-600" />,
      bg: "bg-rose-50",
    },
    {
      label: "Incidentes Relacionados",
      value: metrics.totalRelatedIncidents,
      sub: "Vínculos ativos entre incidentes e problemas",
      icon: <SearchCode className="h-5 w-5 text-amber-600" />,
      bg: "bg-amber-50",
    },
  ];

  const maxPrio = Math.max(1, ...metrics.byPriority.map((p) => p.count));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => (
          <Card key={item.label} className="border-[#E3EAF2] bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#607286]">
                  {item.label}
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#263445]">
                  {item.value}
                </p>
                <p className="mt-1 text-xs text-[#7A8CA0]">{item.sub}</p>
              </div>
              <div className={`rounded-xl p-2.5 ${item.bg}`}>{item.icon}</div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="border-[#E3EAF2] bg-white p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#607286]">
            Problemas por Prioridade
          </h3>
          <div className="mt-3 space-y-2.5">
            {metrics.byPriority.map((p) => (
              <div key={p.key} className="space-y-1">
                <div className="flex justify-between text-xs font-medium text-[#263445]">
                  <span>{INCIDENT_PRIORITY_META[p.key].label}</span>
                  <span className="font-bold">{p.count}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF3F8]">
                  <div
                    className={`h-full rounded-full ${
                      p.key === "P1"
                        ? "bg-rose-500"
                        : p.key === "P2"
                        ? "bg-amber-500"
                        : p.key === "P3"
                        ? "bg-[#2196F3]"
                        : "bg-[#64B5F6]"
                    }`}
                    style={{ width: `${Math.round((p.count / maxPrio) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="border-[#E3EAF2] bg-white p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#607286]">
            Por Categoria e Serviço
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            {metrics.byCategory.length === 0 ? (
              <p className="text-[#7A8CA0]">Sem problemas cadastrados.</p>
            ) : (
              metrics.byCategory.slice(0, 4).map((c) => (
                <div
                  key={c.name}
                  className="flex items-center justify-between rounded-lg bg-[#F5F9FF] px-3 py-1.5"
                >
                  <span className="font-medium text-[#263445]">{c.name}</span>
                  <span className="font-bold text-[#1976D2]">{c.count}</span>
                </div>
              ))
            )}
            {metrics.byService.slice(0, 2).map((s) => (
              <div
                key={s.name}
                className="flex items-center justify-between rounded-lg border border-[#E3EAF2] px-3 py-1.5"
              >
                <span className="text-[#607286]">Serviço: {s.name}</span>
                <span className="font-bold text-[#263445]">{s.count}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="border-[#E3EAF2] bg-white p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#607286]">
            Distribuição por Status
          </h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {metrics.byStatus.length === 0 ? (
              <p className="text-xs text-[#7A8CA0]">Nenhum status registrado.</p>
            ) : (
              metrics.byStatus.map((s) => (
                <span
                  key={s.key}
                  className="inline-flex items-center gap-1 rounded-full bg-[#E3F2FD] px-2.5 py-1 text-[11px] font-semibold text-[#1976D2]"
                >
                  {s.key === "resolved" ? (
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                  ) : s.key === "known_error" ? (
                    <ShieldAlert className="h-3 w-3 text-amber-600" />
                  ) : (
                    <Clock className="h-3 w-3" />
                  )}
                  {PROBLEM_STATUS_META[s.key].label}: {s.count}
                </span>
              ))
            )}
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#7A8CA0]">
            <AlertTriangle className="h-3.5 w-3.5 text-[#2196F3]" />
            <span>Dados reais isolados por organização via RLS.</span>
          </div>
        </Card>
      </div>
    </div>
  );
}
