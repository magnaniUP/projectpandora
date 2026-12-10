import { createSupabaseServerClient } from "@/lib/supabase/server";
import { OrganizationRole, OrganizationStatus } from "@/types/database";

export interface OrganizationListItem {
  id: string;
  name: string;
  slug: string;
  legalName: string | null;
  taxId: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  status: OrganizationStatus;
  createdAt: string;
  memberCount: number;
  currentUserRole: OrganizationRole | null;
}

export interface OrganizationMemberRow {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  role: OrganizationRole;
  status: "active" | "invited" | "suspended";
  joinedAt: string;
}

export interface OrganizationDetails extends OrganizationListItem {
  members: OrganizationMemberRow[];
  admins: OrganizationMemberRow[];
}

export async function listAuthorizedOrganizations(
  currentUserId: string
): Promise<OrganizationListItem[]> {
  const supabase = await createSupabaseServerClient();

  const [{ data: orgs, error: orgsError }, { data: members }] = await Promise.all([
    supabase
      .from("organizations")
      .select(
        "id, name, slug, legal_name, tax_id, email, phone, website, address, city, state, country, status, created_at"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("organization_members")
      .select("organization_id, user_id, role, status"),
  ]);

  if (orgsError || !orgs) {
    return [];
  }

  const countByOrg = new Map<string, number>();
  const roleByOrg = new Map<string, OrganizationRole>();

  for (const m of members ?? []) {
    if (m.status === "active") {
      countByOrg.set(m.organization_id, (countByOrg.get(m.organization_id) ?? 0) + 1);
    }
    if (m.user_id === currentUserId) {
      roleByOrg.set(m.organization_id, m.role);
    }
  }

  return orgs.map((org) => ({
    id: org.id,
    name: org.name,
    slug: org.slug,
    legalName: org.legal_name,
    taxId: org.tax_id,
    email: org.email,
    phone: org.phone,
    website: org.website,
    address: org.address,
    city: org.city,
    state: org.state,
    country: org.country,
    status: org.status,
    createdAt: org.created_at,
    memberCount: countByOrg.get(org.id) ?? 0,
    currentUserRole: roleByOrg.get(org.id) ?? null,
  }));
}

export async function getOrganizationDetails(
  organizationId: string,
  currentUserId: string
): Promise<OrganizationDetails | null> {
  const supabase = await createSupabaseServerClient();

  const [{ data: org, error }, { data: memberRows }] = await Promise.all([
    supabase
      .from("organizations")
      .select(
        "id, name, slug, legal_name, tax_id, email, phone, website, address, city, state, country, status, created_at"
      )
      .eq("id", organizationId)
      .maybeSingle(),
    supabase
      .from("organization_members")
      .select(
        "id, user_id, role, status, joined_at, profiles (id, full_name, email)"
      )
      .eq("organization_id", organizationId)
      .order("joined_at", { ascending: true }),
  ]);

  if (error || !org) {
    return null;
  }

  const members: OrganizationMemberRow[] = (memberRows ?? []).map((row) => {
    const profile = Array.isArray(row.profiles)
      ? row.profiles[0]
      : row.profiles;
    return {
      id: row.id,
      userId: row.user_id,
      fullName: profile?.full_name || profile?.email?.split("@")[0] || "Usuário",
      email: profile?.email || "",
      role: row.role,
      status: row.status,
      joinedAt: row.joined_at,
    };
  });

  const currentMember = members.find((m) => m.userId === currentUserId);
  const admins = members.filter(
    (m) => m.status === "active" && (m.role === "owner" || m.role === "admin")
  );

  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    legalName: org.legal_name,
    taxId: org.tax_id,
    email: org.email,
    phone: org.phone,
    website: org.website,
    address: org.address,
    city: org.city,
    state: org.state,
    country: org.country,
    status: org.status,
    createdAt: org.created_at,
    memberCount: members.filter((m) => m.status === "active").length,
    currentUserRole: currentMember?.role ?? null,
    members,
    admins,
  };
}
