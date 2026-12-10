import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  Inbox,
  Timer,
  UserX,
} from "lucide-react";
import { IncidentDashboardMetrics } from "@/modules/incidents/queries";
import {
  INCIDENT_PRIORITY_META,
  INCIDENT_STATUS_META,
} from "@/modules/incidents/constants";
import { Card } from "@/components/ui/card";

function formatMins(mins: number | null): string {
  if (mins === null) return "—";
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function IncidentDashboard({
  metrics,
}: {
  metrics: IncidentDashboardMetrics;
}) {
  const kpis = [
    {
      label: "Total de Incidentes",
      value: metrics.total,
      sub: `${metrics.openCount} abertos · ${metrics.inProgressCount} em andamento`,
      icon: <Inbox className="h-5 w-5 text-[#2196F3]" />,
      bg: "bg-[#E3F2FD]",
    },
    {
      label: "Críticos (P1) / Não Atribuídos",
      value: `${metrics.criticalCount} / ${metrics.unassignedCount}`,
      sub: `${metrics.pendingCount} pendentes ou em espera`,
      icon: <Flame className="h-5 w-5 text-rose-600" />,
      bg: "bg-rose-50",
    },
    {
      label: "SLA em Risco / Violado",
      value: `${metrics.slaAtRiskCount} / ${metrics.slaBreachedCount}`,
      sub: `${metrics.resolvedCount} resolvidos · ${metrics.closedCount} encerrados`,
      icon: <AlertOctagon className="h-5 w-5 text-amber-600" />,
      bg: "bg-amber-50",
    },
    {
      label: "Tempo Médio (1ª Resp. / Resol.)",
      value: `${formatMins(metrics.avgFirstResponseMinutes)} / ${formatMins(
        metrics.avgResolutionMinutes
      )}`,
      sub: "Média calculada sobre incidentes reais",
      icon: <Timer className="h-5 w-5 text-[#1976D2]" />,
      bg: "bg-[#E3F2FD]",
    },
  ];

  const maxPriority = Math.max(1, ...metrics.byPriority.map((b) => b.count));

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
            Por Prioridade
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
                    style={{ width: `${Math.round((p.count / maxPriority) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="border-[#E3EAF2] bg-white p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#607286]">
            Por Categoria & Status
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            {metrics.byCategory.length === 0 ? (
              <p className="text-[#7A8CA0]">Sem incidentes categorizados.</p>
            ) : (
              metrics.byCategory.slice(0, 5).map((c) => (
                <div
                  key={c.name}
                  className="flex items-center justify-between rounded-lg bg-[#F5F9FF] px-3 py-1.5"
                >
                  <span className="font-medium text-[#263445]">{c.name}</span>
                  <span className="font-bold text-[#1976D2]">{c.count}</span>
                </div>
              ))
            )}
            {metrics.byStatus.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {metrics.byStatus.map((s) => (
                  <span
                    key={s.key}
                    className="rounded-full bg-[#E3F2FD] px-2.5 py-0.5 text-[11px] font-semibold text-[#1976D2]"
                  >
                    {INCIDENT_STATUS_META[s.key].label}: {s.count}
                  </span>
                ))}
              </div>
            )}
          </div>
        </Card>

        <Card className="border-[#E3EAF2] bg-white p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#607286]">
            Por Técnico e Grupo
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            {metrics.byTechnician.length === 0 && metrics.byGroup.length === 0 ? (
              <div className="flex items-center gap-2 text-[#7A8CA0]">
                <UserX className="h-4 w-4" />
                <span>Nenhum incidente atribuído ainda.</span>
              </div>
            ) : (
              <>
                {metrics.byTechnician.slice(0, 3).map((t) => (
                  <div
                    key={t.name}
                    className="flex items-center justify-between rounded-lg bg-[#F5F9FF] px-3 py-1.5"
                  >
                    <span className="flex items-center gap-1.5 text-[#263445]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#2196F3]" />
                      {t.name}
                    </span>
                    <span className="font-bold text-[#263445]">{t.count}</span>
                  </div>
                ))}
                {metrics.byGroup.slice(0, 3).map((g) => (
                  <div
                    key={g.name}
                    className="flex items-center justify-between rounded-lg border border-[#E3EAF2] px-3 py-1.5"
                  >
                    <span className="flex items-center gap-1.5 text-[#607286]">
                      <Clock className="h-3.5 w-3.5 text-[#64B5F6]" />
                      {g.name}
                    </span>
                    <span className="font-bold text-[#1976D2]">{g.count}</span>
                  </div>
                ))}
              </>
            )}
            <div className="flex items-center gap-1.5 pt-1 text-[11px] text-[#7A8CA0]">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
              <span>Indicadores calculados em tempo real via RLS multi-tenant.</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
