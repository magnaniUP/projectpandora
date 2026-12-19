import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getHelpCenterData } from "@/modules/help/queries";
import { HelpCenterHome } from "@/components/help/help-center-home";
import { LoadingState } from "@/components/shared/loading-state";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function HelpCenterPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login?redirectTo=%2Fhelp");
  }

  if (!ctx.activeOrganization) {
    return (
      <Card className="p-6 text-sm text-[#607286]">
        Nenhuma organização ativa selecionada.
      </Card>
    );
  }

  const data = await getHelpCenterData(ctx);

  return (
    <Suspense fallback={<LoadingState title="Carregando Central de Ajuda..." />}>
      <HelpCenterHome
        categories={data.categories}
        articles={data.articles}
        canAdminHelp={data.canAdminOrgHelp || data.canAdminGlobalHelp}
        organizationName={ctx.activeOrganization.name}
      />
    </Suspense>
  );
}
