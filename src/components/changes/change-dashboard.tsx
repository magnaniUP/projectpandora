import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Flame,
  GitPullRequest,
  ShieldAlert,
} from "lucide-react";
import { ChangeDashboardMetrics } from "@/modules/changes/queries";
import {
  CHANGE_RISK_META,
  CHANGE_STATUS_META,
  CHANGE_TYPE_META,
} from "@/modules/changes/constants";
import { Card } from "@/components/ui/card";

export function ChangeDashboard({
  metrics,
}: {
  metrics: ChangeDashboardMetrics;
}) {
  const kpis = [
    {
      label: "Total / Aguardando Aprov.",
      value: `${metrics.total} / ${metrics.awaitingApprovalCount}`,
      sub: `${metrics.pendingCount} em rascunho/avaliação · ${metrics.approvedCount} aprovadas`,
      icon: <GitPullRequest className="h-5 w-5 text-[#2196F3]" />,
      bg: "bg-[#E3F2FD]",
    },
    {
      label: "Agendadas / Em Execução",
      value: `${metrics.scheduledCount} / ${metrics.inProgressCount}`,
      sub: `${metrics.conflictCount} com conflito de agenda`,
      icon: <CalendarClock className="h-5 w-5 text-[#1976D2]" />,
      bg: "bg-[#E3F2FD]",
    },
    {
      label: "Emergenciais / Alto Risco",
      value: `${metrics.emergencyCount} / ${metrics.highCriticalRiskCount}`,
      sub: `${metrics.rejectedCount} rejeitadas · ${metrics.failedCount} falhas`,
      icon: <Flame className="h-5 w-5 text-rose-600" />,
      bg: "bg-rose-50",
    },
    {
      label: "Taxa de Sucesso",
      value:
        metrics.successRatePct !== null ? `${metrics.successRatePct}%` : "—",
      sub: `${metrics.completedCount} concluídas · ${metrics.cancelledCount} canceladas`,
      icon: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
      bg: "bg-emerald-50",
    },
  ];

  const maxRisk = Math.max(1, ...metrics.byRisk.map((r) => r.count));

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
            Por Nível de Risco
          </h3>
          <div className="mt-3 space-y-2.5">
            {metrics.byRisk.map((r) => (
              <div key={r.key} className="space-y-1">
                <div className="flex justify-between text-xs font-medium text-[#263445]">
                  <span>{CHANGE_RISK_META[r.key].label}</span>
                  <span className="font-bold">{r.count}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF3F8]">
                  <div
                    className={`h-full rounded-full ${
                      r.key === "critical"
                        ? "bg-rose-500"
                        : r.key === "high"
                        ? "bg-amber-500"
                        : r.key === "medium"
                        ? "bg-[#2196F3]"
                        : "bg-emerald-500"
                    }`}
                    style={{ width: `${Math.round((r.count / maxRisk) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="border-[#E3EAF2] bg-white p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#607286]">
            Por Tipo e Serviço
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            {metrics.byType.map((t) => (
              <div
                key={t.key}
                className="flex items-center justify-between rounded-lg bg-[#F5F9FF] px-3 py-1.5"
              >
                <span className="font-medium text-[#263445]">
                  {CHANGE_TYPE_META[t.key].label}
                </span>
                <span className="font-bold text-[#1976D2]">{t.count}</span>
              </div>
            ))}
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
              <p className="text-xs text-[#7A8CA0]">Nenhuma mudança cadastrada.</p>
            ) : (
              metrics.byStatus.map((s) => (
                <span
                  key={s.key}
                  className="inline-flex items-center gap-1 rounded-full bg-[#E3F2FD] px-2.5 py-1 text-[11px] font-semibold text-[#1976D2]"
                >
                  {s.key === "failed" ? (
                    <ShieldAlert className="h-3 w-3 text-rose-600" />
                  ) : (
                    <AlertTriangle className="h-3 w-3 text-[#2196F3]" />
                  )}
                  {CHANGE_STATUS_META[s.key].label}: {s.count}
                </span>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
