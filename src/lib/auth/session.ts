import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { OrganizationRole } from "@/types/database";
import { hasPermission, Permission } from "@/lib/permissions";

export const ACTIVE_ORG_COOKIE_NAME = "ecmdb_active_org_id";

export interface AuthenticatedOrganization {
  id: string;
  name: string;
  slug: string;
  role: OrganizationRole;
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
  organizations: AuthenticatedOrganization[];
  activeOrganization: AuthenticatedOrganization | null;
}

function buildInitials(name: string, email: string): string {
  const source = name.trim() || email.split("@")[0] || "U";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

/**
 * Valida a sessão autenticada diretamente no servidor (via supabase.auth.getUser())
 * e resolve as organizações autorizadas pelo RLS.
 * Nunca confia em organization_id enviado pelo frontend sem validar associação.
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

  const [{ data: profile }, { data: memberships }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, avatar_url, is_platform_admin")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("organization_members")
      .select(
        "organization_id, role, status, organizations (id, name, slug, status)"
      )
      .eq("user_id", user.id)
      .eq("status", "active"),
  ]);

  let isPlatformOwner = Boolean(profile?.is_platform_admin);
  const { data: ownerRoleRow } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", user.id)
    .maybeSingle();
  if (ownerRoleRow?.global_role === "platform_owner") {
    isPlatformOwner = true;
  }

  const organizations: AuthenticatedOrganization[] = [];
  if (memberships) {
    for (const item of memberships) {
      const org = Array.isArray(item.organizations)
        ? item.organizations[0]
        : item.organizations;
      if (org && org.status === "active") {
        organizations.push({
          id: org.id,
          name: org.name,
          slug: org.slug,
          role: item.role,
        });
      }
    }
  }

  const cookieStore = await cookies();
  const preferredOrgId = cookieStore.get(ACTIVE_ORG_COOKIE_NAME)?.value;

  const activeOrganization =
    organizations.find((org) => org.id === preferredOrgId) ??
    organizations[0] ??
    null;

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
    organizations,
    activeOrganization,
  };
}

export async function requireOrganizationPermission(
  permission: Permission
): Promise<AuthenticatedContext> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    throw new Error("Usuário não autenticado.");
  }
  if (!ctx.activeOrganization) {
    throw new Error("Nenhuma organização ativa associada ao usuário.");
  }
  if (!hasPermission(ctx.activeOrganization.role, permission)) {
    throw new Error("Permissão insuficiente para executar esta operação.");
  }
  return ctx;
}
