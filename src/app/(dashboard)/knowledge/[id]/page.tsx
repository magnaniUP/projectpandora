import { notFound, redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { getKnowledgeArticleDetail } from "@/modules/knowledge/queries";
import { listIncidentsData } from "@/modules/incidents/queries";
import { listProblemsData } from "@/modules/problems/queries";
import { listChangesData } from "@/modules/changes/queries";
import { listConfigurationItems } from "@/modules/cmdb/queries";
import { KnowledgeDetailClient } from "@/components/knowledge/knowledge-detail-client";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function KnowledgeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect(`/login?redirectTo=%2Fknowledge%2F${id}`);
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
  if (!hasPermission(role, "knowledge:read")) {
    return (
      <Card className="p-6 text-sm text-rose-700">
        Sem permissão para visualizar este artigo.
      </Card>
    );
  }

  const [detail, incData, probData, chgData, cis] = await Promise.all([
    getKnowledgeArticleDetail(orgId, id, ctx.user.id, role),
    listIncidentsData(orgId),
    listProblemsData(orgId),
    listChangesData(orgId),
    listConfigurationItems(orgId),
  ]);

  if (!detail) {
    notFound();
  }

  return (
    <KnowledgeDetailClient
      article={detail.article}
      versions={detail.versions}
      reviews={detail.reviews}
      relationships={detail.relationships}
      incidents={incData.incidents.map((i) => ({
        id: i.id,
        label: `${i.incidentNumber} — ${i.title}`,
      }))}
      problems={probData.problems.map((p) => ({
        id: p.id,
        label: `${p.problemNumber} — ${p.title}`,
      }))}
      changes={chgData.changes.map((c) => ({
        id: c.id,
        label: `${c.changeNumber} — ${c.title}`,
      }))}
      cis={cis.map((c) => ({ id: c.id, label: `${c.code} — ${c.name}` }))}
      canWrite={hasPermission(role, "knowledge:write")}
      canReview={hasPermission(role, "knowledge:review")}
      canPublish={hasPermission(role, "knowledge:publish")}
    />
  );
}
