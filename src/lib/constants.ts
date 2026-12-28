import { NavSection } from "@/types";

export const PLATFORM_NAME = "Enterprise CMDB";
export const PLATFORM_TAGLINE = "ITSM & CMDB Multi-Tenant";

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Super Admin",
    items: [
      { id: "super-admin", label: "Painel Super Admin", href: "/super-admin", icon: "ShieldCheck", scopes: ["platform"] },
      { id: "organizations", label: "Organizações", href: "/organizations", icon: "Building2", scopes: ["platform", "organization"], permission: "organizations.view" },
      { id: "branches", label: "Filiais", href: "/branches", icon: "GitBranch", scopes: ["platform", "organization"], permission: "branches.view" },
    ],
  },
  {
    title: "Menu Principal",
    items: [
      { id: "dashboard", label: "Visão geral", href: "/dashboard", icon: "LayoutDashboard", permission: "dashboard.view" },
      { id: "ai", label: "Assistente de IA", href: "/ai", icon: "Sparkles", permission: "ai.view" },
      { id: "cmdb", label: "CMDB", href: "/cmdb", icon: "Database", permission: "cmdb.view" },
      { id: "assets", label: "Ativos", href: "/assets", icon: "Server", permission: "assets.view" },
      { id: "software", label: "Softwares (SAM)", href: "/software", icon: "PackageCheck", permission: "software.view" },
      { id: "discovery", label: "Discovery", href: "/discovery", icon: "Radar", permission: "discovery.view" },
      { id: "agents", label: "Agente de Inventário", href: "/agents", icon: "Download", permission: "discovery.view" },
      { id: "services", label: "Serviços", href: "/services", icon: "Layers", permission: "services.view" },
      { id: "incidents", label: "Incidentes", href: "/incidents", icon: "AlertTriangle", permission: "incidents.view" },
      { id: "problems", label: "Problemas", href: "/problems", icon: "Bug", permission: "problems.view" },
      { id: "changes", label: "Mudanças", href: "/changes", icon: "GitPullRequest", permission: "changes.view" },
      { id: "knowledge", label: "Base de conhecimento", href: "/knowledge", icon: "BookOpen", permission: "knowledge.view" },
      { id: "reports", label: "Relatórios", href: "/reports", icon: "BarChart3", permission: "reports.view" },
    ],
  },
  {
    title: "Administração & Segurança",
    items: [
      { id: "users", label: "Usuários e Permissões", href: "/users", icon: "Users", permission: "users.view" },
      { id: "audit", label: "Auditoria", href: "/audit", icon: "FileText", permission: "audit.view" },
      { id: "settings", label: "Configurações", href: "/settings", icon: "Settings", permission: "settings.view" },
    ],
  },
];

export const ROUTE_TITLES: Record<string, string> = {
  "/": "Visão geral",
  "/super-admin": "Super Admin — Controle Global da Plataforma",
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
  "/reports": "Relatórios",
  "/audit": "Auditoria e Logs de Segurança",
  "/organizations": "Organizações (Multi-Tenant)",
  "/branches": "Filiais e Departamentos",
  "/users": "Usuários e Permissões (RBAC)",
  "/settings": "Configurações",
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
