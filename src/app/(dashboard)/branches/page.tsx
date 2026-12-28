import { redirect } from "next/navigation";
import { getAuthenticatedContext, hasContextPermission } from "@/lib/auth/session";
import { listAccessibleBranches } from "@/modules/branches/queries";
import { listOrganizations } from "@/modules/organizations/queries";
import { BranchesManager } from "@/components/branches/branches-manager";

export const dynamic = "force-dynamic";

export default async function BranchesPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) redirect("/login");

  if (!ctx.user.isPlatformOwner && !hasContextPermission(ctx, "branches.view")) {
    redirect("/dashboard");
  }

  const [branches, organizations] = await Promise.all([
    listAccessibleBranches(),
    listOrganizations(),
  ]);

  return (
    <BranchesManager
      branches={branches}
      organizations={organizations}
      defaultOrgId={ctx.activeOrganization?.id ?? null}
      canCreate={ctx.user.isPlatformOwner || hasContextPermission(ctx, "branches.create")}
      canEdit={ctx.user.isPlatformOwner || hasContextPermission(ctx, "branches.edit")}
      canDelete={ctx.user.isPlatformOwner || hasContextPermission(ctx, "branches.delete")}
    />
  );
}
