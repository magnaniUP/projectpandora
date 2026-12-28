import { OrganizationRole } from "@/types/database";

export type RbacModule =
  | "dashboard"
  | "organizations"
  | "branches"
  | "users"
  | "departments"
  | "assets"
  | "equipment"
  | "software"
  | "hardware"
  | "cmdb"
  | "discovery"
  | "incidents"
  | "problems"
  | "changes"
  | "services"
  | "knowledge"
  | "suppliers"
  | "contracts"
  | "reports"
  | "audit"
  | "settings"
  | "ai";

export type RbacAction = "view" | "create" | "edit" | "delete" | "export" | "manage";

export type GranularPermission = `${RbacModule}.${RbacAction}`;

export type LegacyPermission =
  | "org:manage"
  | "org:update"
  | "members:read"
  | "members:manage"
  | "invitations:manage"
  | "settings:read"
  | "settings:manage"
  | "audit:read"
  | "cmdb:read"
  | "cmdb:write"
  | "assets:read"
  | "assets:write"
  | "sam:read"
  | "sam:write"
  | "discovery:read"
  | "discovery:manage"
  | "services:read"
  | "services:write"
  | "services:publish"
  | "services:manage_categories"
  | "incidents:read"
  | "incidents:write"
  | "incidents:assign"
  | "incidents:override_priority"
  | "incidents:close"
  | "incidents:reopen"
  | "incidents:manage_sla"
  | "incidents:internal_notes"
  | "problems:read"
  | "problems:write"
  | "problems:close"
  | "problems:override_priority"
  | "problems:approve_kedb"
  | "changes:read"
  | "changes:write"
  | "changes:approve"
  | "changes:cab"
  | "changes:override_risk"
  | "knowledge:read"
  | "knowledge:write"
  | "knowledge:review"
  | "knowledge:publish"
  | "knowledge:manage_categories"
  | "reports:read"
  | "reports:build"
  | "reports:export"
  | "reports:schedule"
  | "ai:use"
  | "ai:manage";

export type Permission = GranularPermission | LegacyPermission;

const LEGACY_TO_GRANULAR: Record<LegacyPermission, GranularPermission> = {
  "org:manage": "organizations.manage",
  "org:update": "organizations.edit",
  "members:read": "users.view",
  "members:manage": "users.manage",
  "invitations:manage": "users.create",
  "settings:read": "settings.view",
  "settings:manage": "settings.manage",
  "audit:read": "audit.view",
  "cmdb:read": "cmdb.view",
  "cmdb:write": "cmdb.edit",
  "assets:read": "assets.view",
  "assets:write": "assets.edit",
  "sam:read": "software.view",
  "sam:write": "software.edit",
  "discovery:read": "discovery.view",
  "discovery:manage": "discovery.manage",
  "services:read": "services.view",
  "services:write": "services.edit",
  "services:publish": "services.manage",
  "services:manage_categories": "services.manage",
  "incidents:read": "incidents.view",
  "incidents:write": "incidents.edit",
  "incidents:assign": "incidents.edit",
  "incidents:override_priority": "incidents.manage",
  "incidents:close": "incidents.edit",
  "incidents:reopen": "incidents.edit",
  "incidents:manage_sla": "incidents.manage",
  "incidents:internal_notes": "incidents.edit",
  "problems:read": "problems.view",
  "problems:write": "problems.edit",
  "problems:close": "problems.edit",
  "problems:override_priority": "problems.manage",
  "problems:approve_kedb": "problems.manage",
  "changes:read": "changes.view",
  "changes:write": "changes.edit",
  "changes:approve": "changes.manage",
  "changes:cab": "changes.manage",
  "changes:override_risk": "changes.manage",
  "knowledge:read": "knowledge.view",
  "knowledge:write": "knowledge.edit",
  "knowledge:review": "knowledge.manage",
  "knowledge:publish": "knowledge.manage",
  "knowledge:manage_categories": "knowledge.manage",
  "reports:read": "reports.view",
  "reports:build": "reports.create",
  "reports:export": "reports.export",
  "reports:schedule": "reports.manage",
  "ai:use": "ai.view",
  "ai:manage": "ai.manage",
};

export function normalizePermission(permission: Permission): GranularPermission {
  if (permission in LEGACY_TO_GRANULAR) {
    return LEGACY_TO_GRANULAR[permission as LegacyPermission];
  }
  return permission as GranularPermission;
}

export function hasGranularPermission(
  effectivePermissions: readonly string[] | Set<string> | null | undefined,
  permission: Permission,
  isPlatformOwner = false
): boolean {
  if (isPlatformOwner) return true;
  if (!effectivePermissions) return false;
  const target = normalizePermission(permission);
  const perms =
    effectivePermissions instanceof Set
      ? effectivePermissions
      : new Set(effectivePermissions);

  if (perms.has("*") || perms.has(target)) return true;

  // Se o usuário possui `<modulo>.manage`, concede operações do módulo
  const [mod] = target.split(".");
  if (mod && perms.has(`${mod}.manage`)) {
    return true;
  }
  return false;
}

// Mantido para compatibilidade com componentes legados durante a transição
export const ROLE_LABELS: Record<string, string> = {
  platform_owner: "Platform Owner",
  org_admin: "Administrador da Organização",
  org_asset_manager: "Gestor de Ativos (Org)",
  org_auditor: "Auditor (Org)",
  branch_admin: "Administrador da Filial",
  branch_manager: "Gerente da Filial",
  branch_technician: "Técnico da Filial",
  branch_analyst: "Analista da Filial",
  branch_viewer: "Visualizador da Filial",
  owner: "Proprietário",
  admin: "Administrador",
  manager: "Gerente",
  technician: "Técnico",
  analyst: "Analista",
  viewer: "Visualizador",
};

export const ROLE_HIERARCHY: Record<OrganizationRole, number> = {
  owner: 60,
  admin: 50,
  manager: 40,
  technician: 30,
  analyst: 20,
  viewer: 10,
};

export function hasPermission(
  roleOrPermissions: OrganizationRole | readonly string[] | null | undefined,
  permission: Permission,
  isPlatformOwner = false
): boolean {
  if (isPlatformOwner) return true;
  if (!roleOrPermissions) return false;
  if (Array.isArray(roleOrPermissions)) {
    return hasGranularPermission(roleOrPermissions, permission, isPlatformOwner);
  }
  // Fallback por código de papel legado caso ainda seja chamado
  const role = roleOrPermissions as string;
  if (role === "owner" || role === "org_admin" || role === "platform_owner") {
    return true;
  }
  if (role === "admin" || role === "branch_admin") {
    return normalizePermission(permission) !== "organizations.manage";
  }
  if (role === "manager" || role === "branch_manager") {
    const p = normalizePermission(permission);
    return !p.startsWith("organizations.") && !p.endsWith(".delete");
  }
  if (role === "technician" || role === "branch_technician") {
    const p = normalizePermission(permission);
    return p.endsWith(".view") || p.endsWith(".create") || p.endsWith(".edit");
  }
  if (role === "analyst" || role === "branch_analyst") {
    const p = normalizePermission(permission);
    return p.endsWith(".view") || p === "incidents.create" || p === "incidents.edit";
  }
  if (role === "viewer" || role === "branch_viewer") {
    return normalizePermission(permission).endsWith(".view");
  }
  return false;
}

export function canManageTargetRole(
  actorRole: string,
  targetRole: string
): boolean {
  if (actorRole === "platform_owner" || actorRole === "owner") return true;
  if (actorRole === "org_admin") return targetRole !== "platform_owner";
  if (actorRole === "branch_admin" || actorRole === "admin") {
    return targetRole.startsWith("branch_") && targetRole !== "branch_admin";
  }
  return false;
}

export const RBAC_MODULES: Array<{ id: RbacModule; label: string; scope: "organization" | "branch" }> = [
  { id: "dashboard", label: "Dashboard", scope: "branch" },
  { id: "organizations", label: "Organização", scope: "organization" },
  { id: "branches", label: "Filiais", scope: "organization" },
  { id: "users", label: "Usuários", scope: "branch" },
  { id: "departments", label: "Departamentos", scope: "branch" },
  { id: "assets", label: "Ativos", scope: "branch" },
  { id: "equipment", label: "Equipamentos", scope: "branch" },
  { id: "software", label: "Softwares (SAM)", scope: "branch" },
  { id: "hardware", label: "Hardware", scope: "branch" },
  { id: "cmdb", label: "CMDB", scope: "branch" },
  { id: "discovery", label: "Discovery", scope: "branch" },
  { id: "incidents", label: "Incidentes", scope: "branch" },
  { id: "problems", label: "Problemas", scope: "branch" },
  { id: "changes", label: "Mudanças", scope: "branch" },
  { id: "services", label: "Serviços", scope: "branch" },
  { id: "knowledge", label: "Base de Conhecimento", scope: "branch" },
  { id: "suppliers", label: "Fornecedores", scope: "branch" },
  { id: "contracts", label: "Contratos", scope: "branch" },
  { id: "reports", label: "Relatórios", scope: "branch" },
  { id: "audit", label: "Auditoria", scope: "branch" },
  { id: "settings", label: "Configurações", scope: "branch" },
  { id: "ai", label: "Assistente de IA", scope: "branch" },
];

export const RBAC_ACTIONS: Array<{ id: RbacAction; label: string }> = [
  { id: "view", label: "Visualizar" },
  { id: "create", label: "Criar" },
  { id: "edit", label: "Editar" },
  { id: "delete", label: "Excluir" },
  { id: "export", label: "Exportar" },
  { id: "manage", label: "Administrar" },
];
