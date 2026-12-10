export type ModuleDomainId =
  | "cmdb"
  | "assets"
  | "discovery"
  | "services"
  | "incidents"
  | "problems"
  | "changes"
  | "knowledge"
  | "reports"
  | "organizations"
  | "users"
  | "settings";

export interface ModuleDescriptor {
  id: ModuleDomainId;
  name: string;
  route: string;
  multiTenantScoped: boolean;
  status: "planned" | "foundation";
}

export const MODULE_REGISTRY: Record<ModuleDomainId, ModuleDescriptor> = {
  cmdb: { id: "cmdb", name: "CMDB", route: "/cmdb", multiTenantScoped: true, status: "foundation" },
  assets: { id: "assets", name: "Ativos", route: "/assets", multiTenantScoped: true, status: "foundation" },
  discovery: { id: "discovery", name: "Discovery", route: "/discovery", multiTenantScoped: true, status: "foundation" },
  services: { id: "services", name: "Serviços", route: "/services", multiTenantScoped: true, status: "foundation" },
  incidents: { id: "incidents", name: "Incidentes", route: "/incidents", multiTenantScoped: true, status: "foundation" },
  problems: { id: "problems", name: "Problemas", route: "/problems", multiTenantScoped: true, status: "foundation" },
  changes: { id: "changes", name: "Mudanças", route: "/changes", multiTenantScoped: true, status: "foundation" },
  knowledge: { id: "knowledge", name: "Base de conhecimento", route: "/knowledge", multiTenantScoped: true, status: "foundation" },
  reports: { id: "reports", name: "Relatórios", route: "/reports", multiTenantScoped: true, status: "foundation" },
  organizations: { id: "organizations", name: "Organizações", route: "/organizations", multiTenantScoped: false, status: "foundation" },
  users: { id: "users", name: "Usuários", route: "/users", multiTenantScoped: true, status: "foundation" },
  settings: { id: "settings", name: "Configurações", route: "/settings", multiTenantScoped: true, status: "foundation" },
};
