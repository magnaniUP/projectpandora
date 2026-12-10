import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import {
  listAuthorizedInvitations,
  listAuthorizedMembers,
} from "@/modules/users/queries";
import { UsersManager } from "@/components/users/users-manager";

export default async function UsersPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    redirect("/login");
  }

  const [members, invitations] = await Promise.all([
    listAuthorizedMembers(ctx.activeOrganization.id),
    listAuthorizedInvitations(ctx.activeOrganization.id),
  ]);

  return (
    <UsersManager
      members={members}
      invitations={invitations}
      organizations={[ctx.activeOrganization]}
      currentUserId={ctx.user.id}
      activeOrganizationId={ctx.activeOrganization.id}
    />
  );
}
