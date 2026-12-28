import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";

export interface RoleOption {
  id: string;
  code: string;
  name: string;
  description: string | null;
  scope: "organization" | "branch";
  hierarchyLevel: number;
}

export interface PermissionOption {
  id: string;
  code: string;
  module: string;
  action: string;
  scope: "organization" | "branch";
  description: string | null;
}

export interface ScopedMemberItem {
  id: string;
  memberType: "organization" | "branch";
  userId: string;
  fullName: string;
  email: string;
  status: "active" | "invited" | "suspended";
  organizationId: string;
  organizationName: string;
  branchId: string | null;
  branchName: string | null;
  roleId: string | null;
  roleCode: string;
  roleName: string;
  overrides: Array<{ permissionId: string; code: string; effect: "allow" | "deny" }>;
  joinedAt: string;
}

export interface PendingInvitationItem {
  id: string;
  email: string;
  targetType: "organization_member" | "branch_member";
  organizationId: string;
  organizationName: string;
  branchId: string | null;
  branchName: string | null;
  roleCode: string;
  roleName: string;
  status: "pending" | "accepted" | "expired" | "revoked";
  expiresAt: string;
  createdAt: string;
}

export async function listRolesAndPermissions(): Promise<{
  roles: RoleOption[];
  permissions: PermissionOption[];
}> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const [{ data: roles }, { data: permissions }] = await Promise.all([
    supabase
      .from("roles")
      .select("id, code, name, description, scope, hierarchy_level")
      .order("hierarchy_level", { ascending: false }),
    supabase
      .from("permissions")
      .select("id, code, module, action, scope, description")
      .order("module", { ascending: true }),
  ]);

  return {
    roles: (roles ?? []).map((r: Record<string, unknown>) => ({
      id: String(r.id),
      code: String(r.code),
      name: String(r.name),
      description: r.description ? String(r.description) : null,
      scope: r.scope as "organization" | "branch",
      hierarchyLevel: Number(r.hierarchy_level ?? 10),
    })),
    permissions: (permissions ?? []).map((p: Record<string, unknown>) => ({
      id: String(p.id),
      code: String(p.code),
      module: String(p.module),
      action: String(p.action),
      scope: p.scope as "organization" | "branch",
      description: p.description ? String(p.description) : null,
    })),
  };
}

export async function listScopedUsers(filters?: {
  organizationId?: string;
  branchId?: string;
}): Promise<{
  members: ScopedMemberItem[];
  invitations: PendingInvitationItem[];
}> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { members: [], invitations: [] };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;

  const orgIdFilter =
    filters?.organizationId ??
    (!ctx.user.isPlatformOwner ? ctx.activeOrganization?.id : undefined);
  const branchIdFilter =
    filters?.branchId ??
    (ctx.activeScope === "branch" && !ctx.user.isPlatformOwner
      ? ctx.activeBranch?.id
      : undefined);

  let orgQuery = supabase
    .from("organization_members")
    .select(
      `
      id, organization_id, user_id, status, joined_at,
      profiles!inner(full_name, email),
      organizations!inner(name),
      member_roles(role_id, roles(id, code, name)),
      member_permission_overrides(permission_id, effect, permissions(code))
      `
    )
    .order("joined_at", { ascending: false });

  let branchQuery = supabase
    .from("branch_members")
    .select(
      `
      id, organization_id, branch_id, user_id, status, joined_at,
      profiles!inner(full_name, email),
      organizations!inner(name),
      branches!inner(name),
      member_roles(role_id, roles(id, code, name)),
      member_permission_overrides(permission_id, effect, permissions(code))
      `
    )
    .order("joined_at", { ascending: false });

  let invQuery = supabase
    .from("invitations")
    .select(
      "id, email, target_type, organization_id, branch_id, status, expires_at, created_at, organizations(name), branches(name), roles(code, name)"
    )
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (orgIdFilter) {
    orgQuery = orgQuery.eq("organization_id", orgIdFilter);
    branchQuery = branchQuery.eq("organization_id", orgIdFilter);
    invQuery = invQuery.eq("organization_id", orgIdFilter);
  }

  if (branchIdFilter) {
    branchQuery = branchQuery.eq("branch_id", branchIdFilter);
    invQuery = invQuery.eq("branch_id", branchIdFilter);
  }

  const [orgRes, branchRes, invRes] = await Promise.all([
    ctx.activeScope === "branch" && !ctx.user.isPlatformOwner
      ? Promise.resolve({ data: [] })
      : orgQuery,
    branchQuery,
    invQuery,
  ]);

  const members: ScopedMemberItem[] = [];

  for (const row of orgRes.data ?? []) {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    const org = Array.isArray(row.organizations) ? row.organizations[0] : row.organizations;
    const mr = Array.isArray(row.member_roles) ? row.member_roles[0] : row.member_roles;
    const roleObj = mr ? (Array.isArray(mr.roles) ? mr.roles[0] : mr.roles) : null;

    members.push({
      id: row.id,
      memberType: "organization",
      userId: row.user_id,
      fullName: profile?.full_name || profile?.email || "Usuário",
      email: profile?.email || "",
      status: row.status,
      organizationId: row.organization_id,
      organizationName: org?.name || "Organização",
      branchId: null,
      branchName: null,
      roleId: roleObj?.id ?? null,
      roleCode: roleObj?.code ?? "org_auditor",
      roleName: roleObj?.name ?? "Membro da Organização",
      overrides: (row.member_permission_overrides ?? []).map((ov: Record<string, unknown>) => {
        const perm = Array.isArray(ov.permissions) ? ov.permissions[0] : ov.permissions;
        return {
          permissionId: String(ov.permission_id),
          code: String((perm as Record<string, unknown>)?.code ?? ""),
          effect: ov.effect as "allow" | "deny",
        };
      }),
      joinedAt: row.joined_at,
    });
  }

  for (const row of branchRes.data ?? []) {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    const org = Array.isArray(row.organizations) ? row.organizations[0] : row.organizations;
    const br = Array.isArray(row.branches) ? row.branches[0] : row.branches;
    const mr = Array.isArray(row.member_roles) ? row.member_roles[0] : row.member_roles;
    const roleObj = mr ? (Array.isArray(mr.roles) ? mr.roles[0] : mr.roles) : null;

    members.push({
      id: row.id,
      memberType: "branch",
      userId: row.user_id,
      fullName: profile?.full_name || profile?.email || "Usuário",
      email: profile?.email || "",
      status: row.status,
      organizationId: row.organization_id,
      organizationName: org?.name || "Organização",
      branchId: row.branch_id,
      branchName: br?.name || "Filial",
      roleId: roleObj?.id ?? null,
      roleCode: roleObj?.code ?? "branch_viewer",
      roleName: roleObj?.name ?? "Membro da Filial",
      overrides: (row.member_permission_overrides ?? []).map((ov: Record<string, unknown>) => {
        const perm = Array.isArray(ov.permissions) ? ov.permissions[0] : ov.permissions;
        return {
          permissionId: String(ov.permission_id),
          code: String((perm as Record<string, unknown>)?.code ?? ""),
          effect: ov.effect as "allow" | "deny",
        };
      }),
      joinedAt: row.joined_at,
    });
  }

  const invitations: PendingInvitationItem[] = (invRes.data ?? []).map(
    (inv: Record<string, unknown>) => {
      const org = Array.isArray(inv.organizations) ? inv.organizations[0] : inv.organizations;
      const br = Array.isArray(inv.branches) ? inv.branches[0] : inv.branches;
      const rl = Array.isArray(inv.roles) ? inv.roles[0] : inv.roles;
      return {
        id: String(inv.id),
        email: String(inv.email),
        targetType: inv.target_type as "organization_member" | "branch_member",
        organizationId: String(inv.organization_id),
        organizationName: String((org as Record<string, unknown>)?.name ?? "Organização"),
        branchId: inv.branch_id ? String(inv.branch_id) : null,
        branchName: br ? String((br as Record<string, unknown>)?.name ?? "Filial") : null,
        roleCode: String((rl as Record<string, unknown>)?.code ?? ""),
        roleName: String((rl as Record<string, unknown>)?.name ?? "Perfil"),
        status: inv.status as "pending" | "accepted" | "expired" | "revoked",
        expiresAt: String(inv.expires_at),
        createdAt: String(inv.created_at),
      };
    }
  );

  return { members, invitations };
}
