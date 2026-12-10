import {
  AlertTriangle,
  HardDrive,
  Layers,
  Server,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { KpiStat } from "@/types";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

const ICON_MAP = {
  HardDrive,
  Server,
  AlertTriangle,
  Layers,
} as const;

const ACCENT_STYLES: Record<KpiStat["accent"], { iconBg: string; iconText: string }> = {
  primary: { iconBg: "bg-[#E3F2FD]", iconText: "text-[#2196F3]" },
  info: { iconBg: "bg-[#E1F5FE]", iconText: "text-[#1976D2]" },
  warning: { iconBg: "bg-[#FFF8E1]", iconText: "text-[#EF6C00]" },
  secondary: { iconBg: "bg-[#E3F2FD]", iconText: "text-[#1976D2]" },
};

interface StatsCardProps {
  stat: KpiStat;
}

export function StatsCard({ stat }: StatsCardProps) {
  const Icon = ICON_MAP[stat.icon];
  const accent = ACCENT_STYLES[stat.accent];

  return (
    <Card className="transition-all duration-150 hover:border-[#64B5F6]/70 hover:shadow-[0_4px_16px_rgba(33,150,243,0.1)]">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-[#8291A5]">
              {stat.label}
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#263445]">
              {stat.value}
            </p>
          </div>
          <div
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
              accent.iconBg,
              accent.iconText
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E3EAF2] pt-3 text-xs">
          <span
            className={cn(
              "inline-flex items-center gap-1 font-semibold",
              stat.trend === "up" && "text-[#1976D2]",
              stat.trend === "down" && "text-[#2E7D32]",
              stat.trend === "neutral" && "text-[#8291A5]"
            )}
          >
            {stat.trend === "up" && <TrendingUp className="h-3.5 w-3.5" />}
            {stat.trend === "down" && <TrendingDown className="h-3.5 w-3.5" />}
            {stat.change}
          </span>
          <span className="truncate text-[#8291A5]">{stat.subtitle}</span>
        </div>
      </CardContent>
    </Card>
  );
}
