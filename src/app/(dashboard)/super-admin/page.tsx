import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { listOrganizations } from "@/modules/organizations/queries";
import { listAccessibleBranches } from "@/modules/branches/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SuperAdminPanel } from "@/components/super-admin/super-admin-panel";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.user.isPlatformOwner) {
    redirect("/dashboard");
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const [organizations, branches, { count: totalUsers }] = await Promise.all([
    listOrganizations(),
    listAccessibleBranches(),
    supabase.from("profiles").select("*", { count: "exact", head: true }),
  ]);

  return (
    <SuperAdminPanel
      organizations={organizations}
      branches={branches}
      totalUsers={totalUsers ?? 0}
    />
  );
}
