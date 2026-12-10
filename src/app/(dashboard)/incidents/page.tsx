import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { listIncidentsData } from "@/modules/incidents/queries";
import {
  listConfigurationItems,
  listOrganizationOwnerOptions,
} from "@/modules/cmdb/queries";
import { listAssets } from "@/modules/assets/queries";
import { listSoftwareProducts } from "@/modules/sam/queries";
import { IncidentsManager } from "@/components/incidents/incidents-manager";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function IncidentsPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login?redirectTo=%2Fincidents");
  }

  if (!ctx.activeOrganization) {
    return (
      <Card className="p-6 text-sm text-[#607286]">
        Nenhuma organização ativa selecionada. Selecione uma organização para acessar o módulo Incident Management.
      </Card>
    );
  }

  const orgId = ctx.activeOrganization.id;
  const role = ctx.activeOrganization.role;

  if (!hasPermission(role, "incidents:read")) {
    return (
      <Card className="p-6 text-sm text-rose-700">
        Seu perfil não possui permissão para visualizar o módulo Incident Management.
      </Card>
    );
  }

  const [incData, cis, assets, softwareProducts, owners] = await Promise.all([
    listIncidentsData(orgId),
    listConfigurationItems(orgId),
    listAssets(orgId),
    listSoftwareProducts(orgId),
    listOrganizationOwnerOptions(orgId),
  ]);

  return (
    <IncidentsManager
      incidents={incData.incidents}
      categories={incData.categories}
      priorityMatrix={incData.priorityMatrix}
      slaPolicies={incData.slaPolicies}
      metrics={incData.metrics}
      cis={cis}
      assets={assets}
      softwareProducts={softwareProducts}
      owners={owners}
      currentUserId={ctx.user.id}
      currentUserName={ctx.user.fullName}
      currentUserEmail={ctx.user.email}
      canWrite={hasPermission(role, "incidents:write")}
      canAssign={hasPermission(role, "incidents:assign")}
      canOverridePriority={hasPermission(role, "incidents:override_priority")}
      canManageSla={hasPermission(role, "incidents:manage_sla")}
    />
  );
}
