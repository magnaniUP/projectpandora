import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  Package,
  UserX,
} from "lucide-react";
import { ServiceCatalogMetrics } from "@/modules/services/queries";
import { Card } from "@/components/ui/card";

const CRIT_LABELS: Record<string, string> = {
  critical: "Crítica",
  high: "Alta",
  medium: "Média",
  low: "Baixa",
};

export function ServiceDashboard({
  metrics,
}: {
  metrics: ServiceCatalogMetrics;
}) {
  const kpis = [
    {
      label: "Total / Publicados",
      value: `${metrics.total} / ${metrics.publishedCount}`,
      sub: `${metrics.draftCount} em elaboração · ${metrics.inReviewCount} em revisão`,
      icon: <Layers className="h-5 w-5 text-[#2196F3]" />,
      bg: "bg-[#E3F2FD]",
    },
    {
      label: "Ofertas Publicadas",
      value: metrics.publishedOfferingsCount,
      sub: `${metrics.suspendedCount} suspensos · ${metrics.discontinuedCount} descontinuados`,
      icon: <Package className="h-5 w-5 text-[#1976D2]" />,
      bg: "bg-[#E3F2FD]",
    },
    {
      label: "Sem Responsável / Sem CI",
      value: `${metrics.withoutOwnerCount} / ${metrics.withoutCiCount}`,
      sub: "Serviços pendentes de vínculo ou dono",
      icon: <UserX className="h-5 w-5 text-amber-600" />,
      bg: "bg-amber-50",
    },
    {
      label: "Categorias Ativas",
      value: metrics.byCategory.length,
      sub: "Indicadores reais do catálogo",
      icon: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
      bg: "bg-emerald-50",
    },
  ];

  const maxCat = Math.max(1, ...metrics.byCategory.map((c) => c.count));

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

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="border-[#E3EAF2] bg-white p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#607286]">
            Serviços por Categoria
          </h3>
          <div className="mt-3 space-y-2">
            {metrics.byCategory.length === 0 ? (
              <p className="text-xs text-[#7A8CA0]">Nenhum serviço cadastrado.</p>
            ) : (
              metrics.byCategory.map((c) => (
                <div key={c.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium text-[#263445]">
                    <span>{c.name}</span>
                    <span className="font-bold">{c.count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF3F8]">
                    <div
                      className="h-full rounded-full bg-[#2196F3]"
                      style={{ width: `${Math.round((c.count / maxCat) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="border-[#E3EAF2] bg-white p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#607286]">
            Por Criticidade
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {metrics.byCriticality.map((c) => (
              <span
                key={c.key}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E3F2FD] px-3 py-1.5 text-xs font-semibold text-[#1976D2]"
              >
                {c.key === "critical" ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                ) : (
                  <Clock className="h-3.5 w-3.5" />
                )}
                {CRIT_LABELS[c.key]}: {c.count}
              </span>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
