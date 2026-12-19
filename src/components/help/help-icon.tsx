"use client";

import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Bug,
  Compass,
  Database,
  Download,
  GitPullRequest,
  HelpCircle,
  Layers,
  LayoutDashboard,
  Mic,
  PackageCheck,
  Radar,
  Server,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

const ICON_MAP = {
  Compass,
  Users,
  LayoutDashboard,
  Database,
  Server,
  PackageCheck,
  Radar,
  Download,
  AlertTriangle,
  Bug,
  GitPullRequest,
  BookOpen,
  Layers,
  BarChart3,
  Sparkles,
  Mic,
  ShieldCheck,
  Settings,
  HelpCircle,
};

export function HelpCategoryIcon({
  name,
  className = "h-5 w-5",
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICON_MAP[name as keyof typeof ICON_MAP] ?? HelpCircle;
  return <Icon className={className} aria-hidden="true" />;
}
