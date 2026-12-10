import { AlertCircle, AlertTriangle, CheckCircle2, Server } from "lucide-react";
import { AlertSeverity, InfrastructureAlert } from "@/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const SEVERITY_CONFIG: Record<
  AlertSeverity,
  {
    label: string;
    badge: "danger" | "warning" | "info";
    border: string;
    icon: typeof AlertCircle;
    iconColor: string;
  }
> = {
  critical: {
    label: "Crítico",
    badge: "danger",
    border: "border-l-[#C62828]",
    icon: AlertCircle,
    iconColor: "text-[#C62828]",
  },
  warning: {
    label: "Atenção",
    badge: "warning",
    border: "border-l-[#EF6C00]",
    icon: AlertTriangle,
    iconColor: "text-[#EF6C00]",
  },
  info: {
    label: "Informativo",
    badge: "info",
    border: "border-l-[#2196F3]",
    icon: CheckCircle2,
    iconColor: "text-[#2196F3]",
  },
};

interface AlertsPanelProps {
  alerts: InfrastructureAlert[];
}

export function AlertsPanel({ alerts }: AlertsPanelProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>Alertas da infraestrutura</CardTitle>
          <CardDescription>
            Visão operacional de recursos e alertas
          </CardDescription>
        </div>
        <Badge variant="warning">
          {alerts.filter((a) => a.severity !== "info").length} ativos
        </Badge>
      </CardHeader>

      <CardContent className="space-y-3">
        {alerts.map((alert) => {
          const config = SEVERITY_CONFIG[alert.severity];
          const Icon = config.icon;

          return (
            <div
              key={alert.id}
              className={cn(
                "rounded-xl border border-[#E3EAF2] border-l-4 bg-[#F5F9FF]/70 p-3.5 transition-colors hover:bg-[#F5F9FF]",
                config.border
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <Icon
                    className={cn("mt-0.5 h-4 w-4 shrink-0", config.iconColor)}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#263445]">
                      {alert.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#8291A5]">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#263445]">
                        <Server className="h-3 w-3 text-[#2196F3]" />
                        {alert.resource}
                      </span>
                      <span>•</span>
                      <span>{alert.timestamp}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <Badge variant={config.badge}>{config.label}</Badge>
                  <span className="text-[11px] font-semibold text-[#263445]">
                    {alert.metric}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
