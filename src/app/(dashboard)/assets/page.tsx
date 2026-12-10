import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import {
  computeAssetsDashboardMetrics,
  listAssetCategories,
  listAssets,
  listAssetSuppliers,
  listUnlinkedConfigurationItems,
} from "@/modules/assets/queries";
import { listOrganizationOwnerOptions } from "@/modules/cmdb/queries";
import { AssetsManager } from "@/components/assets/assets-manager";

export const dynamic = "force-dynamic";

export default async function AssetsPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    redirect("/login");
  }

  const orgId = ctx.activeOrganization.id;
  const [assets, categories, suppliers, owners, unlinkedCis] =
    await Promise.all([
      listAssets(orgId),
      listAssetCategories(),
      listAssetSuppliers(orgId),
      listOrganizationOwnerOptions(orgId),
      listUnlinkedConfigurationItems(orgId),
    ]);

  const metrics = computeAssetsDashboardMetrics(assets);

  return (
    <AssetsManager
      assets={assets}
      metrics={metrics}
      categories={categories}
      suppliers={suppliers}
      owners={owners}
      unlinkedCis={unlinkedCis}
      activeRole={ctx.activeOrganization.role}
      organizationName={ctx.activeOrganization.name}
    />
  );
}
