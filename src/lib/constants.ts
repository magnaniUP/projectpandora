import { NavSection } from "@/types";

export const PLATFORM_NAME = "Enterprise CMDB";
export const PLATFORM_TAGLINE = "ITSM & CMDB Multi-Tenant";

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Menu Principal",
    items: [
      { id: "dashboard", label: "Visão geral", href: "/dashboard", icon: "LayoutDashboard" },
      { id: "ai", label: "Assistente de IA", href: "/ai", icon: "Sparkles" },
      { id: "cmdb", label: "CMDB", href: "/cmdb", icon: "Database" },
      { id: "assets", label: "Ativos", href: "/assets", icon: "Server" },
      { id: "software", label: "Softwares (SAM)", href: "/software", icon: "PackageCheck" },
      { id: "discovery", label: "Discovery", href: "/discovery", icon: "Radar" },
      { id: "agents", label: "Agente de Inventário", href: "/agents", icon: "Download" },
      { id: "services", label: "Serviços", href: "/services", icon: "Layers" },
      { id: "incidents", label: "Incidentes", href: "/incidents", icon: "AlertTriangle" },
      { id: "problems", label: "Problemas", href: "/problems", icon: "Bug" },
      { id: "changes", label: "Mudanças", href: "/changes", icon: "GitPullRequest" },
      { id: "knowledge", label: "Base de conhecimento", href: "/knowledge", icon: "BookOpen" },
      { id: "reports", label: "Relatórios", href: "/reports", icon: "BarChart3" },
    ],
  },
  {
    title: "Administração",
    items: [
      { id: "organizations", label: "Organizações", href: "/organizations", icon: "Building2" },
      { id: "users", label: "Usuários", href: "/users", icon: "Users" },
      { id: "settings", label: "Configurações", href: "/settings", icon: "Settings" },
    ],
  },
];

export const ROUTE_TITLES: Record<string, string> = {
  "/": "Visão geral",
  "/dashboard": "Visão geral",
  "/ai": "Assistente de IA",
  "/cmdb": "CMDB — Itens de Configuração",
  "/assets": "Inventário de Ativos",
  "/software": "Software Asset Management (SAM)",
  "/discovery": "Discovery & Inventory Automation",
  "/agents": "Agente de Inventário",
  "/services": "Catálogo de Serviços de TI",
  "/incidents": "Gerenciamento de Incidentes",
  "/problems": "Gerenciamento de Problemas",
  "/changes": "Gerenciamento de Mudanças",
  "/knowledge": "Base de Conhecimento",
  "/help": "Central de Ajuda",
  "/reports": "Relatórios e Auditoria",
  "/organizations": "Organizações (Multi-Tenant)",
  "/users": "Usuários e Permissões",
  "/settings": "Configurações da Plataforma",
};

export function getPageTitle(pathname: string): string {
  if (ROUTE_TITLES[pathname]) {
    return ROUTE_TITLES[pathname];
  }
  const matched = Object.keys(ROUTE_TITLES).find(
    (route) => route !== "/" && pathname.startsWith(route)
  );
  return matched ? ROUTE_TITLES[matched] : PLATFORM_NAME;
}
