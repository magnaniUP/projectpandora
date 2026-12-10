import {
  AlertTriangle,
  Cloud,
  DollarSign,
  KeyRound,
  Layers,
  PackageCheck,
} from "lucide-react";
import { SamDashboardMetrics } from "@/modules/sam/queries";
import { LICENSE_STATUS_META } from "@/modules/sam/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface SamDashboardProps {
  metrics: SamDashboardMetrics;
}

export function SamDashboard({ metrics }: SamDashboardProps) {
  const kpis = [
    {
      label: "Produtos & Instalações",
      value: metrics.totalProducts,
      sub: `${metrics.totalInstallations} instalações (${metrics.unlicensedInstallations} sem licença)`,
      icon: PackageCheck,
      bg: "bg-[#E3F2FD]",
      fg: "text-[#2196F3]",
    },
    {
      label: "Direitos de Licença",
      value: metrics.totalRights,
      sub: `${metrics.assignedRights} atribuídos • ${metrics.availableRights} disponíveis`,
      icon: KeyRound,
      bg: "bg-[#E1F5FE]",
      fg: "text-[#1976D2]",
    },
    {
      label: "Alertas & Excesso",
      value:
        metrics.expiredLicenses +
        metrics.expiringLicenses +
        metrics.possibleOveruseCount,
      sub: `${metrics.expiredLicenses} vencidas • ${metrics.expiringLicenses} vencendo • ${metrics.possibleOveruseCount} possível excesso`,
      icon: AlertTriangle,
      bg: "bg-[#FFF8E1]",
      fg: "text-[#EF6C00]",
    },
    {
      label: "SaaS & Custo Conhecido",
      value: metrics.activeSaasCount,
      sub:
        metrics.knownMonthlyCost > 0
          ? `R$ ${metrics.knownMonthlyCost.toLocaleString("pt-BR")}/mês (est. R$ ${metrics.knownAnnualCost.toLocaleString("pt-BR")}/ano)`
          : "Sem custos recorrentes informados",
      icon: metrics.knownMonthlyCost > 0 ? DollarSign : Cloud,
      bg: "bg-[#E8F5E9]",
      fg: "text-[#2E7D32]",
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

      {(metrics.byCategory.length > 0 || metrics.byLicenseStatus.length > 0) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Layers className="h-4 w-4 text-[#2196F3]" />
                Softwares por Categoria
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {metrics.byCategory.length === 0 ? (
                <span className="text-xs text-[#8291A5]">
                  Nenhum produto cadastrado.
                </span>
              ) : (
                metrics.byCategory.map((c) => (
                  <Badge key={c.label} variant="primary">
                    {c.label}: {c.count}
                  </Badge>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <KeyRound className="h-4 w-4 text-[#2196F3]" />
                Licenças por Status
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {metrics.byLicenseStatus.length === 0 ? (
                <span className="text-xs text-[#8291A5]">
                  Nenhuma licença cadastrada.
                </span>
              ) : (
                metrics.byLicenseStatus.map((s) => {
                  const meta = LICENSE_STATUS_META[s.status];
                  return (
                    <Badge key={s.status} variant={meta.variant}>
                      {meta.label}: {s.count}
                    </Badge>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
