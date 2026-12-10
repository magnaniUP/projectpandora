import { notFound, redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { getProblemDetail } from "@/modules/problems/queries";
import { listOrganizationOwnerOptions } from "@/modules/cmdb/queries";
import { ProblemDetailClient } from "@/components/problems/problem-detail-client";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function ProblemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect(`/login?redirectTo=%2Fproblems%2F${id}`);
  }

  if (!ctx.activeOrganization) {
    return (
      <Card className="p-6 text-sm text-[#607286]">
        Nenhuma organização ativa selecionada.
      </Card>
    );
  }

  const role = ctx.activeOrganization.role;
  if (!hasPermission(role, "problems:read")) {
    return (
      <Card className="p-6 text-sm text-rose-700">
        Seu perfil não possui permissão para visualizar problemas.
      </Card>
    );
  }

  const includeInternal = role !== "viewer";
  const [detail, owners] = await Promise.all([
    getProblemDetail(ctx.activeOrganization.id, id, includeInternal),
    listOrganizationOwnerOptions(ctx.activeOrganization.id),
  ]);

  if (!detail) {
    notFound();
  }

  return (
    <ProblemDetailClient
      problem={detail.problem}
      linkedIncidents={detail.linkedIncidents}
      linkedCis={detail.linkedCis}
      rcaRecord={detail.rcaRecord}
      rcaItems={detail.rcaItems}
      knownErrors={detail.knownErrors}
      actions={detail.actions}
      activities={detail.activities}
      availableIncidents={detail.availableIncidents}
      availableCis={detail.availableCis}
      owners={owners}
      canWrite={hasPermission(role, "problems:write")}
      canClose={hasPermission(role, "problems:close")}
      canApproveKedb={hasPermission(role, "problems:approve_kedb")}
    />
  );
}
