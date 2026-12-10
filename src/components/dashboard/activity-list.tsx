import {
  AlertTriangle,
  Database,
  GitPullRequest,
  Layers,
  Radar,
} from "lucide-react";
import { ActivityItem, ActivityType } from "@/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const ACTIVITY_META: Record<
  ActivityType,
  { icon: typeof Database; label: string; badgeVariant: "primary" | "warning" | "info" | "neutral" }
> = {
  cmdb: { icon: Database, label: "CMDB", badgeVariant: "primary" },
  incident: { icon: AlertTriangle, label: "Incidente", badgeVariant: "warning" },
  change: { icon: GitPullRequest, label: "Mudança", badgeVariant: "info" },
  discovery: { icon: Radar, label: "Discovery", badgeVariant: "neutral" },
  service: { icon: Layers, label: "Serviço", badgeVariant: "primary" },
};

interface ActivityListProps {
  items: ActivityItem[];
}

export function ActivityList({ items }: ActivityListProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>Atividades recentes</CardTitle>
          <CardDescription>
            Eventos operacionais recentes da plataforma
          </CardDescription>
        </div>
        <Badge variant="neutral">Tempo real (demo)</Badge>
      </CardHeader>

      <CardContent>
        <ul className="divide-y divide-[#E3EAF2]">
          {items.map((item) => {
            const meta = ACTIVITY_META[item.type];
            const Icon = meta.icon;

            return (
              <li
                key={item.id}
                className="flex items-start gap-3 py-3.5 first:pt-1 last:pb-1"
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#263445]">
                      {item.title}
                    </p>
                    <Badge variant={meta.badgeVariant}>{item.targetCode}</Badge>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#8291A5]">
                    {item.description}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#8291A5]">
                    <span className="font-medium text-[#263445]">{item.actor}</span>
                    <span>•</span>
                    <span>{item.timestamp}</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
