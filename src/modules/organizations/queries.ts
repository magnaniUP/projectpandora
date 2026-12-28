import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";

export interface OrganizationSummary {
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
  status: "active" | "suspended" | "deleted";
  createdAt: string;
  memberCount: number;
  branchCount: number;
}

export async function listOrganizations(): Promise<OrganizationSummary[]> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  let query = supabase
    .from("organizations")
    .select(
      "id, name, slug, legal_name, tax_id, email, phone, website, address, city, state, country, status, created_at, organization_members(id), branches(id)"
    )
    .is("deleted_at", null)
    .order("name", { ascending: true });

  if (!ctx.user.isPlatformOwner && ctx.activeOrganization) {
    query = query.eq("id", ctx.activeOrganization.id);
  }

  const { data, error } = await query;
  if (error || !Array.isArray(data)) return [];

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    legalName: row.legal_name ?? null,
    taxId: row.tax_id ?? null,
    email: row.email ?? null,
    phone: row.phone ?? null,
    website: row.website ?? null,
    address: row.address ?? null,
    city: row.city ?? null,
    state: row.state ?? null,
    country: row.country ?? null,
    status: row.status,
    createdAt: row.created_at,
    memberCount: Array.isArray(row.organization_members)
      ? row.organization_members.length
      : 0,
    branchCount: Array.isArray(row.branches) ? row.branches.length : 0,
  }));
}

export async function getOrganizationById(
  id: string
): Promise<OrganizationSummary | null> {
  const list = await listOrganizations();
  return list.find((o) => o.id === id) ?? null;
}
