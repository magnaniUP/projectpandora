import { notFound, redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import {
  getConfigurationItemDetails,
  listCiTypes,
} from "@/modules/cmdb/queries";
import { CiDetailsPanel } from "@/components/cmdb/ci-details-panel";

export const dynamic = "force-dynamic";

interface CmdbDetailsPageProps {
  params: Promise<{ id: string }>;
}

export default async function CmdbDetailsPage({
  params,
}: CmdbDetailsPageProps) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    redirect("/login");
  }

  const { id } = await params;
  const orgId = ctx.activeOrganization.id;

  const [ci, ciTypes] = await Promise.all([
    getConfigurationItemDetails(id, orgId),
    listCiTypes(),
  ]);

  if (!ci) {
    notFound();
  }

  return (
    <CiDetailsPanel
      ci={ci}
      ciTypes={ciTypes}
      activeRole={ctx.activeOrganization.role}
    />
  );
}
