import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getHelpArticleBySlug } from "@/modules/help/queries";
import { HelpArticleDetail } from "@/components/help/help-article-detail";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function HelpArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect(`/login?redirectTo=${encodeURIComponent(`/help/${slug}`)}`);
  }

  if (!ctx.activeOrganization) {
    return (
      <Card className="p-6 text-sm text-[#607286]">
        Nenhuma organização ativa selecionada.
      </Card>
    );
  }

  const result = await getHelpArticleBySlug(ctx, slug);
  if (!result) {
    return (
      <Card className="p-8 text-center space-y-4">
        <h1 className="text-lg font-bold text-[#263445]">
          Artigo não encontrado
        </h1>
        <p className="text-sm text-[#607286]">
          Este artigo não existe, foi arquivado ou não está disponível para o seu perfil nesta organização.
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
    <HelpArticleDetail
      article={result.article}
      category={result.category}
      relatedArticles={result.relatedArticles}
    />
  );
}
