import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { listChangesData } from "@/modules/changes/queries";
import {
  listConfigurationItems,
  listOrganizationOwnerOptions,
} from "@/modules/cmdb/queries";
import { listIncidentsData } from "@/modules/incidents/queries";
import { listProblemsData } from "@/modules/problems/queries";
import { ChangesManager } from "@/components/changes/changes-manager";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function ChangesPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login?redirectTo=%2Fchanges");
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
  if (!hasPermission(role, "changes:read")) {
    return (
      <Card className="p-6 text-sm text-rose-700">
        Seu perfil não possui permissão para visualizar o módulo Change Management.
      </Card>
    );
  }

  const [chgData, cis, incData, probData, owners] = await Promise.all([
    listChangesData(orgId),
    listConfigurationItems(orgId),
    listIncidentsData(orgId),
    listProblemsData(orgId),
    listOrganizationOwnerOptions(orgId),
  ]);

  return (
    <ChangesManager
      changes={chgData.changes}
      categories={chgData.categories}
      cabMeetings={chgData.cabMeetings}
      metrics={chgData.metrics}
      cis={cis}
      incidents={incData.incidents}
      problems={probData.problems}
      owners={owners}
      canWrite={hasPermission(role, "changes:write")}
      canCab={hasPermission(role, "changes:cab")}
    />
  );
}
