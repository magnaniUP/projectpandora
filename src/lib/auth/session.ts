import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { OrganizationRole } from "@/types/database";
import { hasGranularPermission, Permission } from "@/lib/permissions";

export const ACTIVE_ORG_COOKIE_NAME = "ecmdb_active_org_id";
export const ACTIVE_BRANCH_COOKIE_NAME = "ecmdb_active_branch_id";
export const ACTIVE_SCOPE_COOKIE_NAME = "ecmdb_active_scope";

export type AccessScope = "platform" | "organization" | "branch";

export interface AuthenticatedOrganization {
  id: string;
  name: string;
  slug: string;
  role: OrganizationRole;
  roleCode: string;
  roleName: string;
  permissions: string[];
}

export interface AuthenticatedBranch {
  id: string;
  organizationId: string;
  organizationName: string;
  name: string;
  slug: string;
  roleCode: string;
  roleName: string;
  permissions: string[];
}

export interface AuthenticatedUserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  initials: string;
  isPlatformOwner: boolean;
}

export interface AuthenticatedContext {
  user: AuthenticatedUserProfile;
  activeScope: AccessScope;
  organizations: AuthenticatedOrganization[];
  branches: AuthenticatedBranch[];
  activeOrganization: AuthenticatedOrganization | null;
  activeBranch: AuthenticatedBranch | null;
  effectivePermissions: string[];
}

function buildInitials(name: string, email: string): string {
  const source = name.trim() || email.split("@")[0] || "U";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function mapRoleCodeToLegacy(code: string): OrganizationRole {
  if (code === "org_admin" || code === "branch_admin") return "admin";
  if (code === "org_asset_manager" || code === "branch_manager") return "manager";
  if (code === "branch_technician") return "technician";
  if (code === "org_auditor" || code === "branch_analyst") return "analyst";
  return "viewer";
}

function resolveMemberPermissions(
  memberRoles: unknown,
  overrides: unknown
): { roleCode: string; roleName: string; permissions: string[] } {
  const permSet = new Set<string>();
  let roleCode = "branch_viewer";
  let roleName = "Visualizador";

  const rolesList = Array.isArray(memberRoles) ? memberRoles : [];
  for (const mr of rolesList) {
    const roleObj = Array.isArray(mr?.roles) ? mr.roles[0] : mr?.roles;
    if (!roleObj) continue;
    roleCode = roleObj.code ?? roleCode;
    roleName = roleObj.name ?? roleName;
    const rps = Array.isArray(roleObj.role_permissions) ? roleObj.role_permissions : [];
    for (const rp of rps) {
      const p = Array.isArray(rp?.permissions) ? rp.permissions[0] : rp?.permissions;
      if (p?.code) permSet.add(p.code);
    }
  }

  const ovList = Array.isArray(overrides) ? overrides : [];
  for (const ov of ovList) {
    const p = Array.isArray(ov?.permissions) ? ov.permissions[0] : ov?.permissions;
    if (!p?.code) continue;
    if (ov.effect === "allow") permSet.add(p.code);
    if (ov.effect === "deny") permSet.delete(p.code);
  }

  return { roleCode, roleName, permissions: Array.from(permSet) };
}

/**
 * Valida a sessão autenticada diretamente no servidor (via supabase.auth.getUser())
 * e resolve o escopo hierárquico (Platform Owner -> Organização -> Filial) e permissões RBAC.
 * Nunca confia em IDs ou papéis enviados pelo navegador.
 */
export async function getAuthenticatedContext(): Promise<AuthenticatedContext | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = supabase as any;

  const [
    { data: profile },
    { data: ownerRow },
    { data: orgMemberships },
    { data: branchMemberships },
  ] = await Promise.all([
    sb
      .from("profiles")
      .select("id, full_name, email, avatar_url, status")
      .eq("id", user.id)
      .maybeSingle(),
    sb
      .from("platform_owners")
      .select("id, is_active")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle(),
    sb
      .from("organization_members")
      .select(
        `
        id,
        organization_id,
        status,
        organizations!inner (id, name, slug, status, deleted_at),
        member_roles (roles (code, name, role_permissions (permissions (code)))),
        member_permission_overrides (effect, permissions (code))
        `
      )
      .eq("user_id", user.id)
      .eq("status", "active"),
    sb
      .from("branch_members")
      .select(
        `
        id,
        organization_id,
        branch_id,
        status,
        branches!inner (
          id,
          name,
          slug,
          status,
          deleted_at,
          organizations!inner (id, name, slug, status, deleted_at)
        ),
        member_roles (roles (code, name, role_permissions (permissions (code)))),
        member_permission_overrides (effect, permissions (code))
        `
      )
      .eq("user_id", user.id)
      .eq("status", "active"),
  ]);

  if (profile && profile.status !== "active") {
    return null;
  }

  const isPlatformOwner = Boolean(ownerRow?.is_active);

  const organizations: AuthenticatedOrganization[] = [];
  if (isPlatformOwner) {
    const { data: allOrgs } = await sb
      .from("organizations")
      .select("id, name, slug, status, deleted_at")
      .is("deleted_at", null)
      .order("name", { ascending: true });

    if (Array.isArray(allOrgs)) {
      for (const org of allOrgs) {
        organizations.push({
          id: org.id,
          name: org.name,
          slug: org.slug,
          role: "owner",
          roleCode: "platform_owner",
          roleName: "Platform Owner (Suporte)",
          permissions: ["*"],
        });
      }
    }
  } else if (Array.isArray(orgMemberships)) {
    for (const item of orgMemberships) {
      const org = Array.isArray(item.organizations)
        ? item.organizations[0]
        : item.organizations;
      if (org && org.status === "active" && !org.deleted_at) {
        const resolved = resolveMemberPermissions(
          item.member_roles,
          item.member_permission_overrides
        );
        organizations.push({
          id: org.id,
          name: org.name,
          slug: org.slug,
          role: mapRoleCodeToLegacy(resolved.roleCode),
          roleCode: resolved.roleCode,
          roleName: resolved.roleName,
          permissions: resolved.permissions,
        });
      }
    }
  }

  const branches: AuthenticatedBranch[] = [];
  if (Array.isArray(branchMemberships)) {
    for (const item of branchMemberships) {
      const br = Array.isArray(item.branches) ? item.branches[0] : item.branches;
      const org = br
        ? Array.isArray(br.organizations)
          ? br.organizations[0]
          : br.organizations
        : null;
      if (
        br &&
        br.status === "active" &&
        !br.deleted_at &&
        org &&
        org.status === "active" &&
        !org.deleted_at
      ) {
        const resolved = resolveMemberPermissions(
          item.member_roles,
          item.member_permission_overrides
        );
        branches.push({
          id: br.id,
          organizationId: org.id,
          organizationName: org.name,
          name: br.name,
          slug: br.slug,
          roleCode: resolved.roleCode,
          roleName: resolved.roleName,
          permissions: resolved.permissions,
        });
      }
    }
  }

  const cookieStore = await cookies();
  const preferredScope = cookieStore.get(ACTIVE_SCOPE_COOKIE_NAME)?.value as
    | AccessScope
    | undefined;
  const preferredOrgId = cookieStore.get(ACTIVE_ORG_COOKIE_NAME)?.value;
  const preferredBranchId = cookieStore.get(ACTIVE_BRANCH_COOKIE_NAME)?.value;

  let activeScope: AccessScope = "branch";
  let activeOrganization: AuthenticatedOrganization | null = null;
  let activeBranch: AuthenticatedBranch | null = null;
  let effectivePermissions: string[] = [];

  if (isPlatformOwner && (!preferredScope || preferredScope === "platform")) {
    activeScope = "platform";
    effectivePermissions = ["*"];
  } else if (organizations.length > 0 && preferredScope !== "branch") {
    activeScope = "organization";
    activeOrganization =
      organizations.find((o) => o.id === preferredOrgId) ?? organizations[0];
    effectivePermissions = activeOrganization.permissions;
  } else if (branches.length > 0) {
    activeScope = "branch";
    activeBranch =
      branches.find((b) => b.id === preferredBranchId) ?? branches[0];
    activeOrganization = {
      id: activeBranch.organizationId,
      name: activeBranch.organizationName,
      slug: "",
      role: mapRoleCodeToLegacy(activeBranch.roleCode),
      roleCode: activeBranch.roleCode,
      roleName: activeBranch.roleName,
      permissions: activeBranch.permissions,
    };
    effectivePermissions = activeBranch.permissions;
  } else if (organizations.length > 0) {
    activeScope = "organization";
    activeOrganization = organizations[0];
    effectivePermissions = activeOrganization.permissions;
  } else if (isPlatformOwner) {
    activeScope = "platform";
    effectivePermissions = ["*"];
  }

  const displayEmail = profile?.email || user.email || "";
  const fullName =
    profile?.full_name ||
    (typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "") ||
    displayEmail.split("@")[0] ||
    "Usuário";

  return {
    user: {
      id: user.id,
      email: displayEmail,
      fullName,
      avatarUrl: profile?.avatar_url ?? null,
      initials: buildInitials(fullName, displayEmail),
      isPlatformOwner,
    },
    activeScope,
    organizations,
    branches,
    activeOrganization,
    activeBranch,
    effectivePermissions,
  };
}

export function hasContextPermission(
  ctx: AuthenticatedContext,
  permission: Permission
): boolean {
  return hasGranularPermission(
    ctx.effectivePermissions,
    permission,
    ctx.user.isPlatformOwner
  );
}

export async function requireScopePermission(
  permission: Permission
): Promise<AuthenticatedContext> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    throw new Error("Usuário não autenticado.");
  }
  if (!ctx.user.isPlatformOwner && !ctx.activeOrganization && !ctx.activeBranch) {
    throw new Error("Nenhum vínculo ativo associado ao usuário.");
  }
  if (!hasContextPermission(ctx, permission)) {
    throw new Error("Permissão insuficiente para executar esta operação.");
  }
  return ctx;
}

export const requireOrganizationPermission = requireScopePermission;
