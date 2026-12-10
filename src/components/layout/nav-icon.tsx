import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Bug,
  Building2,
  Database,
  Download,
  GitPullRequest,
  Layers,
  LayoutDashboard,
  PackageCheck,
  Radar,
  Server,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";
import { NavIconName } from "@/types";

const ICON_MAP = {
  LayoutDashboard,
  Database,
  Server,
  PackageCheck,
  Radar,
  Download,
  Layers,
  AlertTriangle,
  Bug,
  GitPullRequest,
  BookOpen,
  BarChart3,
  Building2,
  Users,
  Settings,
  Sparkles,
} as const;

interface NavIconProps {
  name: NavIconName;
  className?: string;
}

export function NavIcon({ name, className }: NavIconProps) {
  const Icon = ICON_MAP[name];
  return <Icon className={className} aria-hidden="true" />;
}
