import { notFound, redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { getIncidentDetail } from "@/modules/incidents/queries";
import { listOrganizationOwnerOptions } from "@/modules/cmdb/queries";
import { IncidentDetailClient } from "@/components/incidents/incident-detail-client";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function IncidentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect(`/login?redirectTo=%2Fincidents%2F${id}`);
  }

  if (!ctx.activeOrganization) {
    return (
      <Card className="p-6 text-sm text-[#607286]">
        Nenhuma organização ativa selecionada.
      </Card>
    );
  }

  const role = ctx.activeOrganization.role;
  if (!hasPermission(role, "incidents:read")) {
    return (
      <Card className="p-6 text-sm text-rose-700">
        Seu perfil não possui permissão para visualizar incidentes.
      </Card>
    );
  }

  const canInternalNotes = hasPermission(role, "incidents:internal_notes");
  const [detail, owners] = await Promise.all([
    getIncidentDetail(ctx.activeOrganization.id, id, canInternalNotes),
    listOrganizationOwnerOptions(ctx.activeOrganization.id),
  ]);

  if (!detail) {
    notFound();
  }

  return (
    <IncidentDetailClient
      incident={detail.incident}
      activities={detail.activities}
      assignments={detail.assignments}
      relationships={detail.relationships}
      recurringOnSameCi={detail.recurringOnSameCi}
      allIncidents={detail.allIncidents}
      cmdbCi={detail.cmdbCi}
      itamAsset={detail.itamAsset}
      samSoftware={detail.samSoftware}
      discoveryResults={detail.discoveryResults}
      owners={owners}
      canWrite={hasPermission(role, "incidents:write")}
      canAssign={hasPermission(role, "incidents:assign")}
      canClose={hasPermission(role, "incidents:close")}
      canReopen={hasPermission(role, "incidents:reopen")}
      canInternalNotes={canInternalNotes}
    />
  );
}
