import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  InvitationStatus,
  MemberStatus,
  OrganizationRole,
  OrganizationStatus,
} from "@/types/database";

export interface AuthorizedMemberItem {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  organizationId: string;
  organizationName: string;
  organizationStatus: OrganizationStatus;
  role: OrganizationRole;
  status: MemberStatus;
  joinedAt: string;
  createdAt: string;
}

export interface AuthorizedInvitationItem {
  id: string;
  organizationId: string;
  organizationName: string;
  email: string;
  role: OrganizationRole;
  status: InvitationStatus;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
}

export interface UserDetailsData {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: "active" | "invited" | "inactive";
  createdAt: string;
  memberships: Array<{
    memberId: string;
    organizationId: string;
    organizationName: string;
    organizationSlug: string;
    organizationStatus: OrganizationStatus;
    role: OrganizationRole;
    status: MemberStatus;
    joinedAt: string;
  }>;
}

export async function listAuthorizedMembers(
  organizationId?: string
): Promise<AuthorizedMemberItem[]> {
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("organization_members")
    .select(
      "id, user_id, organization_id, role, status, joined_at, created_at, profiles (id, full_name, email), organizations (id, name, status)"
    )
    .order("created_at", { ascending: false });

  if (organizationId) {
    query = query.eq("organization_id", organizationId);
  }

  const { data, error } = await query;

  if (error || !data) {
    return [];
  }

  return data.map((row) => {
    const profile = Array.isArray(row.profiles)
      ? row.profiles[0]
      : row.profiles;
    const org = Array.isArray(row.organizations)
      ? row.organizations[0]
      : row.organizations;

    return {
      id: row.id,
      userId: row.user_id,
      fullName: profile?.full_name || profile?.email?.split("@")[0] || "Usuário",
      email: profile?.email || "",
      organizationId: row.organization_id,
      organizationName: org?.name || "Organização",
      organizationStatus: org?.status ?? "active",
      role: row.role,
      status: row.status,
      joinedAt: row.joined_at,
      createdAt: row.created_at,
    };
  });
}

export async function listAuthorizedInvitations(
  organizationId?: string
): Promise<AuthorizedInvitationItem[]> {
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("organization_invitations")
    .select(
      "id, organization_id, email, role, status, expires_at, accepted_at, created_at, organizations (name)"
    )
    .order("created_at", { ascending: false });

  if (organizationId) {
    query = query.eq("organization_id", organizationId);
  }

  const { data, error } = await query;

  if (error || !data) {
    return [];
  }

  const now = Date.now();

  return data.map((row) => {
    const org = Array.isArray(row.organizations)
      ? row.organizations[0]
      : row.organizations;

    const effectiveStatus: InvitationStatus =
      row.status === "pending" && new Date(row.expires_at).getTime() < now
        ? "expired"
        : row.status;

    return {
      id: row.id,
      organizationId: row.organization_id,
      organizationName: org?.name || "Organização",
      email: row.email,
      role: row.role,
      status: effectiveStatus,
      expiresAt: row.expires_at,
      acceptedAt: row.accepted_at,
      createdAt: row.created_at,
    };
  });
}

export async function getUserDetails(
  userId: string
): Promise<UserDetailsData | null> {
  const supabase = await createSupabaseServerClient();

  const [{ data: profile, error: profileError }, { data: memberships }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, email, phone, status, created_at")
        .eq("id", userId)
        .maybeSingle(),
      supabase
        .from("organization_members")
        .select(
          "id, organization_id, role, status, joined_at, organizations (id, name, slug, status)"
        )
        .eq("user_id", userId)
        .order("joined_at", { ascending: false }),
    ]);

  if (profileError || !profile) {
    return null;
  }

  return {
    id: profile.id,
    fullName: profile.full_name || profile.email.split("@")[0] || "Usuário",
    email: profile.email,
    phone: profile.phone,
    status: profile.status,
    createdAt: profile.created_at,
    memberships: (memberships ?? []).map((m) => {
      const org = Array.isArray(m.organizations)
        ? m.organizations[0]
        : m.organizations;
      return {
        memberId: m.id,
        organizationId: m.organization_id,
        organizationName: org?.name || "Organização",
        organizationSlug: org?.slug || "",
        organizationStatus: org?.status ?? "active",
        role: m.role,
        status: m.status,
        joinedAt: m.joined_at,
      };
    }),
  };
}
