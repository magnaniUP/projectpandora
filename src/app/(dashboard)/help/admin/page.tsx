import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getHelpAdminData } from "@/modules/help/queries";
import { HelpAdminManager } from "@/components/help/help-admin-manager";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function HelpAdminPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login?redirectTo=%2Fhelp%2Fadmin");
  }

  if (!ctx.activeOrganization) {
    return (
      <Card className="p-6 text-sm text-[#607286]">
        Nenhuma organização ativa selecionada.
      </Card>
    );
  }

  const data = await getHelpAdminData(ctx);
  if (!data.canAdminOrgHelp && !data.canAdminGlobalHelp) {
    return (
      <Card className="p-8 text-center space-y-4">
        <h1 className="text-lg font-bold text-[#263445]">
          Acesso restrito
        </h1>
        <p className="text-sm text-[#607286]">
          Apenas administradores autorizados podem gerenciar artigos e categorias da Central de Ajuda.
        </p>
        <div>
          <Link href="/help">
            <Button variant="primary" size="sm">
              Voltar à Central de Ajuda
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <HelpAdminManager
      categories={data.categories}
      articles={data.articles}
      feedbackSummaries={data.feedbackSummaries}
      canAdminOrgHelp={data.canAdminOrgHelp}
      canAdminGlobalHelp={data.canAdminGlobalHelp}
    />
  );
}
