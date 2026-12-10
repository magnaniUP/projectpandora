import { notFound, redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { getChangeDetail } from "@/modules/changes/queries";
import { ChangeDetailClient } from "@/components/changes/change-detail-client";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function ChangeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect(`/login?redirectTo=%2Fchanges%2F${id}`);
  }

  if (!ctx.activeOrganization) {
    return (
      <Card className="p-6 text-sm text-[#607286]">
        Nenhuma organização ativa selecionada.
      </Card>
    );
  }

  const role = ctx.activeOrganization.role;
  if (!hasPermission(role, "changes:read")) {
    return (
      <Card className="p-6 text-sm text-rose-700">
        Seu perfil não possui permissão para visualizar mudanças.
      </Card>
    );
  }

  const detail = await getChangeDetail(ctx.activeOrganization.id, id);
  if (!detail) {
    notFound();
  }

  return (
    <ChangeDetailClient
      change={detail.change}
      riskAssessment={detail.riskAssessment}
      tasks={detail.tasks}
      rollbackPlan={detail.rollbackPlan}
      approvals={detail.approvals}
      linkedCis={detail.linkedCis}
      linkedIncidents={detail.linkedIncidents}
      linkedProblems={detail.linkedProblems}
      pirRecord={detail.pirRecord}
      activities={detail.activities}
      canWrite={hasPermission(role, "changes:write")}
      canApprove={hasPermission(role, "changes:approve")}
    />
  );
}
