import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  CopyCheck,
  Cpu,
  PlusCircle,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { DiscoveryDashboardMetrics } from "@/modules/discovery/queries";
import { Card } from "@/components/ui/card";

export function DiscoveryDashboard({
  metrics,
}: {
  metrics: DiscoveryDashboardMetrics;
}) {
  const kpis = [
    {
      label: "Execuções Realizadas",
      value: metrics.totalJobs,
      sub: `${metrics.completedJobs} concluídas · ${metrics.warningJobs} alertas · ${metrics.failedJobs} falhas`,
      icon: <Activity className="h-5 w-5 text-[#2196F3]" />,
      bg: "bg-[#E3F2FD]",
    },
    {
      label: "Dispositivos Coletados",
      value: metrics.discoveredDevices,
      sub: `${metrics.newDevices} novos · ${metrics.updatedDevices} atualizados`,
      icon: <Cpu className="h-5 w-5 text-[#1976D2]" />,
      bg: "bg-[#E3F2FD]",
    },
    {
      label: "Pendentes de Aprovação",
      value: metrics.pendingApproval,
      sub: `${metrics.possibleDuplicates} possíveis duplicidades`,
      icon: <Clock className="h-5 w-5 text-amber-600" />,
      bg: "bg-amber-50",
    },
    {
      label: "Inventários Desatualizados (>30d)",
      value: metrics.staleInventories,
      sub: "CIs ativos sem atualização recente",
      icon: <AlertTriangle className="h-5 w-5 text-rose-600" />,
      bg: "bg-rose-50",
    },
  ];

  const miniStats = [
    {
      label: "Concluídas",
      value: metrics.completedJobs,
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />,
    },
    {
      label: "Com Alertas",
      value: metrics.warningJobs,
      icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />,
    },
    {
      label: "Falhas",
      value: metrics.failedJobs,
      icon: <XCircle className="h-3.5 w-3.5 text-rose-600" />,
    },
    {
      label: "Novos Candidatos",
      value: metrics.newDevices,
      icon: <PlusCircle className="h-3.5 w-3.5 text-[#2196F3]" />,
    },
    {
      label: "Atualizados",
      value: metrics.updatedDevices,
      icon: <RefreshCw className="h-3.5 w-3.5 text-[#1976D2]" />,
    },
    {
      label: "Duplicidades",
      value: metrics.possibleDuplicates,
      icon: <CopyCheck className="h-3.5 w-3.5 text-amber-600" />,
    },
  ];

  return (
    <div className="space-y-3">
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

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E3EAF2] bg-white px-4 py-2.5">
        {miniStats.map((s) => (
          <div
            key={s.label}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F9FF] px-3 py-1 text-xs font-medium text-[#263445]"
          >
            {s.icon}
            <span className="text-[#607286]">{s.label}:</span>
            <span className="font-bold">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
