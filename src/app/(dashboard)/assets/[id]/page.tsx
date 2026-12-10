import { notFound, redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import {
  getAssetDetails,
  listAssetSuppliers,
  listUnlinkedConfigurationItems,
} from "@/modules/assets/queries";
import { listOrganizationOwnerOptions } from "@/modules/cmdb/queries";
import { AssetDetailsPanel } from "@/components/assets/asset-details-panel";

export const dynamic = "force-dynamic";

interface AssetDetailsPageProps {
  params: Promise<{ id: string }>;
}

export default async function AssetDetailsPage({
  params,
}: AssetDetailsPageProps) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    redirect("/login");
  }

  const { id } = await params;
  const orgId = ctx.activeOrganization.id;

  const [asset, owners, suppliers] = await Promise.all([
    getAssetDetails(id, orgId),
    listOrganizationOwnerOptions(orgId),
    listAssetSuppliers(orgId),
  ]);

  if (!asset) {
    notFound();
  }

  const unlinkedCis = await listUnlinkedConfigurationItems(orgId, asset.ciId);

  return (
    <AssetDetailsPanel
      asset={asset}
      owners={owners}
      suppliers={suppliers}
      unlinkedCis={unlinkedCis}
      activeRole={ctx.activeOrganization.role}
    />
  );
}
