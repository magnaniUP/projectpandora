import { OrganizationRole } from "@/types/database";

export type Permission =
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

export const ROLE_LABELS: Record<OrganizationRole, string> = {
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

const ROLE_PERMISSIONS: Record<OrganizationRole, readonly Permission[]> = {
  owner: [
    "org:manage",
    "org:update",
    "members:read",
    "members:manage",
    "invitations:manage",
    "settings:read",
    "settings:manage",
    "ai:use",
    "ai:manage",
    "audit:read",
    "cmdb:read",
    "cmdb:write",
    "assets:read",
    "assets:write",
    "sam:read",
    "sam:write",
    "discovery:read",
    "discovery:manage",
    "services:read",
    "services:write",
    "services:publish",
    "services:manage_categories",
    "incidents:read",
    "incidents:write",
    "incidents:assign",
    "incidents:override_priority",
    "incidents:close",
    "incidents:reopen",
    "incidents:manage_sla",
    "incidents:internal_notes",
    "problems:read",
    "problems:write",
    "problems:close",
    "problems:override_priority",
    "problems:approve_kedb",
    "changes:read",
    "changes:write",
    "changes:approve",
    "changes:cab",
    "changes:override_risk",
    "knowledge:read",
    "knowledge:write",
    "knowledge:review",
    "knowledge:publish",
    "knowledge:manage_categories",
    "reports:read",
    "reports:build",
    "reports:export",
    "reports:schedule",
    "ai:use",
    "ai:manage",
  ],
  admin: [
    "org:update",
    "members:read",
    "members:manage",
    "invitations:manage",
    "settings:read",
    "settings:manage",
    "ai:use",
    "ai:manage",
    "audit:read",
    "cmdb:read",
    "cmdb:write",
    "assets:read",
    "assets:write",
    "sam:read",
    "sam:write",
    "discovery:read",
    "discovery:manage",
    "services:read",
    "services:write",
    "services:publish",
    "services:manage_categories",
    "incidents:read",
    "incidents:write",
    "incidents:assign",
    "incidents:override_priority",
    "incidents:close",
    "incidents:reopen",
    "incidents:manage_sla",
    "incidents:internal_notes",
    "problems:read",
    "problems:write",
    "problems:close",
    "problems:override_priority",
    "problems:approve_kedb",
    "changes:read",
    "changes:write",
    "changes:approve",
    "changes:cab",
    "changes:override_risk",
    "knowledge:read",
    "knowledge:write",
    "knowledge:review",
    "knowledge:publish",
    "knowledge:manage_categories",
    "reports:read",
    "reports:build",
    "reports:export",
    "reports:schedule",
  ],
  manager: [
    "members:read",
    "settings:read",
    "audit:read",
    "cmdb:read",
    "cmdb:write",
    "assets:read",
    "assets:write",
    "sam:read",
    "sam:write",
    "discovery:read",
    "services:read",
    "services:write",
    "services:publish",
    "services:manage_categories",
    "incidents:read",
    "incidents:write",
    "incidents:assign",
    "incidents:override_priority",
    "incidents:close",
    "incidents:reopen",
    "incidents:manage_sla",
    "incidents:internal_notes",
    "problems:read",
    "problems:write",
    "problems:close",
    "problems:override_priority",
    "problems:approve_kedb",
    "changes:read",
    "changes:write",
    "changes:approve",
    "changes:cab",
    "changes:override_risk",
    "knowledge:read",
    "knowledge:write",
    "knowledge:review",
    "knowledge:publish",
    "knowledge:manage_categories",
    "reports:read",
    "reports:build",
    "reports:export",
    "reports:schedule",
  ],
  technician: [
    "members:read",
    "cmdb:read",
    "cmdb:write",
    "assets:read",
    "assets:write",
    "sam:read",
    "sam:write",
    "discovery:read",
    "services:read",
    "incidents:read",
    "incidents:write",
    "incidents:assign",
    "incidents:close",
    "incidents:internal_notes",
    "problems:read",
    "changes:read",
    "knowledge:read",
    "knowledge:write",
    "reports:read",
    "reports:build",
    "reports:export",
  ],
  analyst: [
    "members:read",
    "cmdb:read",
    "assets:read",
    "sam:read",
    "discovery:read",
    "services:read",
    "incidents:read",
    "incidents:write",
    "incidents:internal_notes",
    "problems:read",
    "changes:read",
    "knowledge:read",
    "knowledge:write",
    "reports:read",
  ],
  viewer: [
    "members:read",
    "cmdb:read",
    "assets:read",
    "sam:read",
    "discovery:read",
    "services:read",
    "incidents:read",
    "problems:read",
    "changes:read",
    "reports:read",
  ],
};

export function hasPermission(
  role: OrganizationRole | null | undefined,
  permission: Permission
): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function getRolePermissions(role: OrganizationRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

export function canManageTargetRole(
  actorRole: OrganizationRole,
  targetRole: OrganizationRole
): boolean {
  if (actorRole === "owner") return true;
  if (actorRole === "admin") {
    return targetRole !== "owner";
  }
  return false;
}
