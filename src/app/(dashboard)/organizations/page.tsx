import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { listAuthorizedOrganizations } from "@/modules/organizations/queries";
import { OrganizationsManager } from "@/components/organizations/organizations-manager";

export default async function OrganizationsPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    redirect("/login");
  }

  const organizations = await listAuthorizedOrganizations(ctx.user.id);

  return (
    <OrganizationsManager
      organizations={organizations}
      activeRole={ctx.activeOrganization.role}
    />
  );
}
