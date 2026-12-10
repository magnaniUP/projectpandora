import { RoleDistributionEntry } from "@/modules/dashboard/queries";
import { ROLE_LABELS } from "@/lib/permissions";
import { OrganizationRole } from "@/types/database";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";

const ROLE_COLORS: Record<OrganizationRole, string> = {
  owner: "#1976D2",
  admin: "#2196F3",
  manager: "#42A5F5",
  technician: "#64B5F6",
  analyst: "#90CAF9",
  viewer: "#BBDEFB",
};

interface RoleDistributionChartProps {
  data: RoleDistributionEntry[];
  activeMembers: number;
}

export function RoleDistributionChart({
  data,
  activeMembers,
}: RoleDistributionChartProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>Distribuição de usuários por papel</CardTitle>
          <CardDescription>
            Membros ativos da organização por nível de acesso
          </CardDescription>
        </div>
        <Badge variant="primary">{activeMembers} ativos</Badge>
      </CardHeader>

      <CardContent>
        {data.length === 0 ? (
          <EmptyState
            title="Sem membros ativos"
            description="Ainda não há usuários ativos vinculados a esta organização."
            className="min-h-[190px]"
          />
        ) : (
          <div className="space-y-4">
            {/* Stacked proportion bar */}
            <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-[#E3F2FD]">
              {data.map((item) => (
                <div
                  key={item.role}
                  style={{
                    width: `${item.percentage}%`,
                    backgroundColor: ROLE_COLORS[item.role],
                  }}
                  title={`${ROLE_LABELS[item.role]}: ${item.count} (${item.percentage}%)`}
                  className="h-full transition-all duration-300"
                />
              ))}
            </div>

            <div className="space-y-3">
              {data.map((item) => (
                <div key={item.role} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: ROLE_COLORS[item.role] }}
                      />
                      <span className="truncate font-medium text-[#263445]">
                        {ROLE_LABELS[item.role]}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-[#8291A5]">
                      <span className="font-semibold text-[#263445]">
                        {item.count}
                      </span>
                      <span>({item.percentage}%)</span>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#F5F9FF]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${item.percentage}%`,
                        backgroundColor: ROLE_COLORS[item.role],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
