export type NavIconName =
  | "LayoutDashboard"
  | "Sparkles"
  | "Database"
  | "Server"
  | "PackageCheck"
  | "Radar"
  | "Download"
  | "Layers"
  | "AlertTriangle"
  | "Bug"
  | "GitPullRequest"
  | "BookOpen"
  | "BarChart3"
  | "Building2"
  | "GitBranch"
  | "ShieldCheck"
  | "FileText"
  | "Users"
  | "Settings";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: NavIconName;
  badge?: string;
  permission?: string;
  scopes?: Array<"platform" | "organization" | "branch">;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export type StatTrend = "up" | "down" | "neutral";

export interface KpiStat {
  id: string;
  label: string;
  value: string;
  change: string;
  trend: StatTrend;
  subtitle: string;
  icon: "Server" | "HardDrive" | "AlertTriangle" | "Layers";
  accent: "primary" | "secondary" | "warning" | "info";
}

export interface AssetDistributionItem {
  category: string;
  count: number;
  percentage: number;
  color: string;
}

export interface IncidentTrendPoint {
  day: string;
  abertos: number;
  resolvidos: number;
}

export type ActivityType = "cmdb" | "incident" | "change" | "discovery" | "service";

export interface ActivityItem {
  id: string;
  title: string;
  description: string;
  actor: string;
  timestamp: string;
  type: ActivityType;
  targetCode: string;
}

export type AlertSeverity = "critical" | "warning" | "info";

export interface InfrastructureAlert {
  id: string;
  title: string;
  resource: string;
  severity: AlertSeverity;
  timestamp: string;
  metric: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  time: string;
  unread: boolean;
}

export interface ModulePlaceholderInfo {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  plannedCapabilities: string[];
  stageTag: string;
}
