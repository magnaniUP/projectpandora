import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";

export interface BranchItem {
  id: string;
  organizationId: string;
  organizationName: string;
  name: string;
  code: string | null;
  slug: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  status: "active" | "suspended" | "deleted";
  createdAt: string;
  memberCount: number;
}

export interface DepartmentItem {
  id: string;
  organizationId: string;
  branchId: string;
  name: string;
  code: string | null;
  description: string | null;
  status: "active" | "inactive";
}

export async function listAccessibleBranches(organizationId?: string): Promise<BranchItem[]> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  let query = supabase
    .from("branches")
    .select(
      "id, organization_id, name, code, slug, email, phone, address, city, state, country, status, created_at, organizations(name), branch_members(id)"
    )
    .is("deleted_at", null)
    .order("name", { ascending: true });

  if (organizationId) {
    query = query.eq("organization_id", organizationId);
  } else if (!ctx.user.isPlatformOwner && ctx.activeOrganization) {
    query = query.eq("organization_id", ctx.activeOrganization.id);
  }

  if (ctx.activeScope === "branch" && ctx.activeBranch && !ctx.user.isPlatformOwner) {
    query = query.eq("id", ctx.activeBranch.id);
  }

  const { data, error } = await query;
  if (error || !Array.isArray(data)) return [];

  return data.map((row) => {
    const org = Array.isArray(row.organizations) ? row.organizations[0] : row.organizations;
    const members = Array.isArray(row.branch_members) ? row.branch_members : [];
    return {
      id: row.id,
      organizationId: row.organization_id,
      organizationName: org?.name ?? "Organização",
      name: row.name,
      code: row.code ?? null,
      slug: row.slug,
      email: row.email ?? null,
      phone: row.phone ?? null,
      address: row.address ?? null,
      city: row.city ?? null,
      state: row.state ?? null,
      country: row.country ?? null,
      status: row.status,
      createdAt: row.created_at,
      memberCount: members.length,
    };
  });
}

export async function listBranchDepartments(branchId: string): Promise<DepartmentItem[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const { data, error } = await supabase
    .from("departments")
    .select("id, organization_id, branch_id, name, code, description, status")
    .eq("branch_id", branchId)
    .order("name", { ascending: true });

  if (error || !Array.isArray(data)) return [];
  return data.map((d) => ({
    id: d.id,
    organizationId: d.organization_id,
    branchId: d.branch_id,
    name: d.name,
    code: d.code ?? null,
    description: d.description ?? null,
    status: d.status,
  }));
}
