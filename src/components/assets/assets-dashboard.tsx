import {
  HardDrive,
  Laptop,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import { AssetsDashboardMetrics } from "@/modules/assets/queries";
import { ASSET_LIFECYCLE_META } from "@/modules/assets/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AssetsDashboardProps {
  metrics: AssetsDashboardMetrics;
}

export function AssetsDashboard({ metrics }: AssetsDashboardProps) {
  const kpis = [
    {
      label: "Total de ativos",
      value: metrics.total,
      sub: `${metrics.withoutCi} sem CI vinculado`,
      icon: HardDrive,
      bg: "bg-[#E3F2FD]",
      fg: "text-[#2196F3]",
    },
    {
      label: "Em utilização",
      value: metrics.inUse,
      sub: `${metrics.available} disponíveis`,
      icon: Laptop,
      bg: "bg-[#E8F5E9]",
      fg: "text-[#2E7D32]",
    },
    {
      label: "Em manutenção / estoque",
      value: metrics.inMaintenance,
      sub: `${metrics.inStock} em estoque`,
      icon: Wrench,
      bg: "bg-[#FFF8E1]",
      fg: "text-[#EF6C00]",
    },
    {
      label: "Vencimentos (30 dias)",
      value: metrics.expiringWarranties + metrics.expiringContracts,
      sub: `${metrics.expiringWarranties} garantias • ${metrics.expiringContracts} contratos`,
      icon: ShieldAlert,
      bg: "bg-[#FFEBEE]",
      fg: "text-[#C62828]",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8291A5]">
                      {k.label}
                    </p>
                    <p className="mt-1.5 text-2xl font-bold text-[#263445]">
                      {k.value}
                    </p>
                  </div>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${k.bg} ${k.fg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <p className="mt-3 border-t border-[#E3EAF2] pt-2.5 text-xs text-[#8291A5]">
                  {k.sub}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {metrics.total > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Por Categoria</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {metrics.byCategory.slice(0, 5).map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between"
                >
                  <span className="truncate text-[#263445]">{item.label}</span>
                  <Badge variant="primary">{item.count}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">
                Por Departamento / Localização
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {metrics.byDepartment.slice(0, 3).map((item) => (
                <div
                  key={`dept-${item.label}`}
                  className="flex items-center justify-between"
                >
                  <span className="truncate text-[#263445]">
                    Dept.: {item.label}
                  </span>
                  <Badge variant="neutral">{item.count}</Badge>
                </div>
              ))}
              {metrics.byLocation.slice(0, 2).map((item) => (
                <div
                  key={`loc-${item.label}`}
                  className="flex items-center justify-between"
                >
                  <span className="truncate text-[#8291A5]">
                    Local: {item.label}
                  </span>
                  <Badge variant="info">{item.count}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Ciclo de Vida</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {metrics.byLifecycle.map((item) => {
                const meta = ASSET_LIFECYCLE_META[item.status];
                return (
                  <Badge key={item.status} variant={meta.variant}>
                    {meta.label}: {item.count}
                  </Badge>
                );
              })}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
