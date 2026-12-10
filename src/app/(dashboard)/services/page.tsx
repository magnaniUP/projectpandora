import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { listServiceCatalogData } from "@/modules/services/queries";
import {
  listConfigurationItems,
  listOrganizationOwnerOptions,
} from "@/modules/cmdb/queries";
import { ServicesManager } from "@/components/services/services-manager";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login?redirectTo=%2Fservices");
  }

  if (!ctx.activeOrganization) {
    return (
      <Card className="p-6 text-sm text-[#607286]">
        Nenhuma organização ativa selecionada.
      </Card>
    );
  }

  const orgId = ctx.activeOrganization.id;
  const role = ctx.activeOrganization.role;
  if (!hasPermission(role, "services:read")) {
    return (
      <Card className="p-6 text-sm text-rose-700">
        Seu perfil não possui permissão para visualizar o Catálogo de Serviços.
      </Card>
    );
  }

  const canWrite = hasPermission(role, "services:write");
  const [srvData, cis, owners] = await Promise.all([
    listServiceCatalogData(orgId, canWrite),
    listConfigurationItems(orgId),
    listOrganizationOwnerOptions(orgId),
  ]);

  return (
    <ServicesManager
      services={srvData.services}
      categories={srvData.categories}
      metrics={srvData.metrics}
      cis={cis}
      owners={owners}
      canWrite={canWrite}
      canManageCategories={hasPermission(role, "services:manage_categories")}
    />
  );
}
