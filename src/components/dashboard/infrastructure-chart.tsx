import { AssetDistributionItem, IncidentTrendPoint } from "@/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AssetDistributionChartProps {
  data: AssetDistributionItem[];
}

export function AssetDistributionChart({ data }: AssetDistributionChartProps) {
  const total = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>Distribuição de ativos</CardTitle>
          <CardDescription>
            Composição do inventário por categoria
          </CardDescription>
        </div>
        <Badge variant="primary">{total.toLocaleString("pt-BR")} itens</Badge>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Stacked Proportion Bar */}
        <div className="flex h-4 w-full overflow-hidden rounded-full bg-[#E3F2FD]">
          {data.map((item) => (
            <div
              key={item.category}
              style={{
                width: `${item.percentage}%`,
                backgroundColor: item.color,
              }}
              title={`${item.category}: ${item.count} (${item.percentage}%)`}
              className="h-full transition-all duration-300 first:rounded-l-full last:rounded-r-full"
            />
          ))}
        </div>

        {/* Detailed Breakdown */}
        <div className="space-y-3">
          {data.map((item) => (
            <div key={item.category} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate font-medium text-[#263445]">
                    {item.category}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-[#8291A5]">
                  <span className="font-semibold text-[#263445]">{item.count}</span>
                  <span>({item.percentage}%)</span>
                </div>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#F5F9FF]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${item.percentage}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

interface IncidentsChartProps {
  data: IncidentTrendPoint[];
}

export function IncidentsChart({ data }: IncidentsChartProps) {
  const maxVal = Math.max(
    ...data.flatMap((point) => [point.abertos, point.resolvidos]),
    1
  );

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>Incidentes nos últimos 7 dias</CardTitle>
          <CardDescription>
            Comparativo entre chamados abertos e resolvidos
          </CardDescription>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#263445]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#2196F3]" />
            Abertos
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#263445]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#90CAF9]" />
            Resolvidos
          </span>
        </div>
      </CardHeader>

      <CardContent>
        <div className="mt-2 flex h-56 items-end justify-between gap-2 sm:gap-4 border-b border-[#E3EAF2] pb-3 pt-4">
          {data.map((point) => {
            const openHeight = Math.round((point.abertos / maxVal) * 100);
            const resolvedHeight = Math.round((point.resolvidos / maxVal) * 100);

            return (
              <div
                key={point.day}
                className="flex flex-1 flex-col items-center gap-2 h-full justify-end"
              >
                <div className="flex w-full max-w-[44px] items-end justify-center gap-1.5 h-full">
                  <div
                    className="w-4 rounded-t-md bg-[#2196F3] transition-all duration-300 hover:bg-[#1976D2]"
                    style={{ height: `${Math.max(openHeight, 8)}%` }}
                    title={`Abertos (${point.day}): ${point.abertos}`}
                  />
                  <div
                    className="w-4 rounded-t-md bg-[#90CAF9] transition-all duration-300 hover:bg-[#64B5F6]"
                    style={{ height: `${Math.max(resolvedHeight, 8)}%` }}
                    title={`Resolvidos (${point.day}): ${point.resolvidos}`}
                  />
                </div>
                <div className="text-center">
                  <span className="text-xs font-medium text-[#8291A5]">
                    {point.day}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F5F9FF] p-3 border border-[#E3EAF2]">
          <div>
            <p className="text-[11px] font-medium text-[#8291A5]">
              Total abertos na semana
            </p>
            <p className="mt-0.5 text-lg font-bold text-[#263445]">
              {data.reduce((acc, d) => acc + d.abertos, 0)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#8291A5]">
              Total resolvidos na semana
            </p>
            <p className="mt-0.5 text-lg font-bold text-[#1976D2]">
              {data.reduce((acc, d) => acc + d.resolvidos, 0)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
