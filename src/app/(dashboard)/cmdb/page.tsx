import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import {
  listCiTypes,
  listConfigurationItems,
  listOrganizationOwnerOptions,
} from "@/modules/cmdb/queries";
import { CmdbManager } from "@/components/cmdb/cmdb-manager";

export const dynamic = "force-dynamic";

export default async function CmdbPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    redirect("/login");
  }

  const orgId = ctx.activeOrganization.id;
  const [items, ciTypes, owners] = await Promise.all([
    listConfigurationItems(orgId),
    listCiTypes(),
    listOrganizationOwnerOptions(orgId),
  ]);

  return (
    <CmdbManager
      items={items}
      ciTypes={ciTypes}
      owners={owners}
      activeRole={ctx.activeOrganization.role}
      organizationName={ctx.activeOrganization.name}
    />
  );
}
