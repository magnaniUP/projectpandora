import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { listProblemsData } from "@/modules/problems/queries";
import { listIncidentsData } from "@/modules/incidents/queries";
import {
  listConfigurationItems,
  listOrganizationOwnerOptions,
} from "@/modules/cmdb/queries";
import { listAssets } from "@/modules/assets/queries";
import { listSoftwareProducts } from "@/modules/sam/queries";
import { ProblemsManager } from "@/components/problems/problems-manager";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function ProblemsPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login?redirectTo=%2Fproblems");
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
  if (!hasPermission(role, "problems:read")) {
    return (
      <Card className="p-6 text-sm text-rose-700">
        Seu perfil não possui permissão para visualizar o módulo Problem Management.
      </Card>
    );
  }

  const [probData, incData, cis, assets, softwareProducts, owners] =
    await Promise.all([
      listProblemsData(orgId),
      listIncidentsData(orgId),
      listConfigurationItems(orgId),
      listAssets(orgId),
      listSoftwareProducts(orgId),
      listOrganizationOwnerOptions(orgId),
    ]);

  return (
    <ProblemsManager
      problems={probData.problems}
      knownErrors={probData.knownErrors}
      categories={probData.categories}
      metrics={probData.metrics}
      incidents={incData.incidents}
      cis={cis}
      assets={assets}
      softwareProducts={softwareProducts}
      owners={owners}
      canWrite={hasPermission(role, "problems:write")}
      canOverridePriority={hasPermission(role, "problems:override_priority")}
    />
  );
}
