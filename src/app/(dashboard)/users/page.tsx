import { redirect } from "next/navigation";
import { getAuthenticatedContext, hasContextPermission } from "@/lib/auth/session";
import { listRolesAndPermissions, listScopedUsers } from "@/modules/users/queries";
import { listOrganizations } from "@/modules/organizations/queries";
import { listAccessibleBranches } from "@/modules/branches/queries";
import { ScopedUsersManager } from "@/components/users/scoped-users-manager";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) redirect("/login");

  if (!ctx.user.isPlatformOwner && !hasContextPermission(ctx, "users.view")) {
    redirect("/dashboard");
  }

  const [{ members, invitations }, { roles, permissions }, organizations, branches] =
    await Promise.all([
      listScopedUsers(),
      listRolesAndPermissions(),
      listOrganizations(),
      listAccessibleBranches(),
    ]);

  return (
    <ScopedUsersManager
      members={members}
      invitations={invitations}
      roles={roles}
      permissions={permissions}
      organizations={organizations}
      branches={branches}
      activeScope={ctx.activeScope}
      activeOrganizationId={ctx.activeOrganization?.id ?? null}
      activeBranchId={ctx.activeBranch?.id ?? null}
      canCreate={
        ctx.user.isPlatformOwner ||
        hasContextPermission(ctx, "users.create") ||
        hasContextPermission(ctx, "users.manage")
      }
      canManage={ctx.user.isPlatformOwner || hasContextPermission(ctx, "users.manage")}
    />
  );
}
