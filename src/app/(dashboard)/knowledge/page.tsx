import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { listKnowledgeData } from "@/modules/knowledge/queries";
import { listConfigurationItems } from "@/modules/cmdb/queries";
import { listAssets } from "@/modules/assets/queries";
import { listSoftwareProducts } from "@/modules/sam/queries";
import { KnowledgeManager } from "@/components/knowledge/knowledge-manager";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function KnowledgePage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login?redirectTo=%2Fknowledge");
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
        Seu perfil não possui permissão para acessar a Base de Conhecimento.
      </Card>
    );
  }

  const [kbData, cis, assets, softwareProducts] = await Promise.all([
    listKnowledgeData(orgId, ctx.user.id, role),
    listConfigurationItems(orgId),
    listAssets(orgId),
    listSoftwareProducts(orgId),
  ]);

  return (
    <KnowledgeManager
      articles={kbData.articles}
      categories={kbData.categories}
      metrics={kbData.metrics}
      cis={cis}
      assets={assets}
      softwareProducts={softwareProducts}
      canWrite={hasPermission(role, "knowledge:write")}
      canManageCategories={hasPermission(role, "knowledge:manage_categories")}
    />
  );
}
