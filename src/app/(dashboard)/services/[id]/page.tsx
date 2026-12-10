import { notFound, redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { getServiceCatalogDetail } from "@/modules/services/queries";
import { ServiceDetailClient } from "@/components/services/service-detail-client";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect(`/login?redirectTo=%2Fservices%2F${id}`);
  }

  if (!ctx.activeOrganization) {
    return (
      <Card className="p-6 text-sm text-[#607286]">
        Nenhuma organização ativa selecionada.
      </Card>
    );
  }

  const role = ctx.activeOrganization.role;
  if (!hasPermission(role, "services:read")) {
    return (
      <Card className="p-6 text-sm text-rose-700">
        Sem permissão para visualizar este serviço.
      </Card>
    );
  }

  const canWrite = hasPermission(role, "services:write");
  const detail = await getServiceCatalogDetail(
    ctx.activeOrganization.id,
    id,
    canWrite
  );
  if (!detail) {
    notFound();
  }

  return (
    <ServiceDetailClient
      service={detail.service}
      offerings={detail.offerings}
      slaPolicies={detail.slaPolicies}
      history={detail.history}
      relatedIncidents={detail.relatedIncidents}
      relatedProblems={detail.relatedProblems}
      relatedChanges={detail.relatedChanges}
      relatedArticles={detail.relatedArticles}
      ciRelationshipsCount={detail.ciRelationshipsCount}
      canWrite={canWrite}
      canPublish={hasPermission(role, "services:publish")}
    />
  );
}
