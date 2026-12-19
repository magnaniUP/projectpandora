"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Eye,
  FolderPlus,
  Plus,
  Search,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import {
  deleteHelpArticleAction,
  transitionHelpArticleStatusAction,
  upsertHelpArticleAction,
  upsertHelpCategoryAction,
} from "@/modules/help/actions";
import {
  HelpArticleItem,
  HelpArticleScope,
  HelpArticleStatus,
  HelpCategoryItem,
  HelpCommonIssue,
  HelpFeedbackSummary,
} from "@/modules/help/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

interface HelpAdminManagerProps {
  categories: HelpCategoryItem[];
  articles: HelpArticleItem[];
  feedbackSummaries: HelpFeedbackSummary[];
  canAdminOrgHelp: boolean;
  canAdminGlobalHelp: boolean;
}

const STATUS_BADGE: Record<
  HelpArticleStatus,
  { label: string; variant: "success" | "warning" | "neutral" }
> = {
  published: { label: "Publicado", variant: "success" },
  draft: { label: "Rascunho", variant: "warning" },
  archived: { label: "Arquivado", variant: "neutral" },
};

const SCOPE_LABELS: Record<HelpArticleScope, string> = {
  global_public: "Global (Toda a plataforma)",
  org_public: "Organização (Todos os usuários)",
  org_internal: "Organização (Equipe interna)",
};

export function HelpAdminManager({
  categories,
  articles,
  feedbackSummaries,
  canAdminOrgHelp,
  canAdminGlobalHelp,
}: HelpAdminManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"articles" | "categories" | "feedback">("articles");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Article Modal State
  const [editingArticle, setEditingArticle] = useState<HelpArticleItem | null>(null);
  const [showArticleModal, setShowArticleModal] = useState(false);
  const [artCategorySlug, setArtCategorySlug] = useState(
    categories[0]?.slug ?? "primeiros-passos"
  );
  const [artTitle, setArtTitle] = useState("");
  const [artQuickAnswer, setArtQuickAnswer] = useState("");
  const [artPurpose, setArtPurpose] = useState("");
  const [artWhenToUse, setArtWhenToUse] = useState("");
  const [artPrerequisites, setArtPrerequisites] = useState("");
  const [artStepsText, setArtStepsText] = useState("");
  const [artHowToVerify, setArtHowToVerify] = useState("");
  const [artCommonIssuesText, setArtCommonIssuesText] = useState("");
  const [artImportantTip, setArtImportantTip] = useState("");
  const [artKeywords, setArtKeywords] = useState("");
  const [artScope, setArtScope] = useState<HelpArticleScope>(
    canAdminOrgHelp ? "org_public" : "global_public"
  );
  const [artStatus, setArtStatus] = useState<HelpArticleStatus>("published");

  // Category Modal State
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [catName, setCatName] = useState("");
  const [catDescription, setCatDescription] = useState("");
  const [catIcon, setCatIcon] = useState("HelpCircle");
  const [catIsGlobal, setCatIsGlobal] = useState(false);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.slug, c])),
    [categories]
  );

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      if (categoryFilter !== "all" && a.categorySlug !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.quickAnswer.toLowerCase().includes(q) ||
        a.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [articles, categoryFilter, search]);

  function openNewArticleModal() {
    setEditingArticle(null);
    setArtCategorySlug(categories[0]?.slug ?? "primeiros-passos");
    setArtTitle("");
    setArtQuickAnswer("");
    setArtPurpose("");
    setArtWhenToUse("");
    setArtPrerequisites("");
    setArtStepsText("");
    setArtHowToVerify("");
    setArtCommonIssuesText("");
    setArtImportantTip("");
    setArtKeywords("");
    setArtScope(canAdminOrgHelp ? "org_public" : "global_public");
    setArtStatus("published");
    setShowArticleModal(true);
  }

  function openEditArticleModal(art: HelpArticleItem) {
    setEditingArticle(art);
    setArtCategorySlug(art.categorySlug);
    setArtTitle(art.title);
    setArtQuickAnswer(art.quickAnswer);
    setArtPurpose(art.purpose);
    setArtWhenToUse(art.whenToUse);
    setArtPrerequisites(art.prerequisites);
    setArtStepsText(art.steps.join("\n"));
    setArtHowToVerify(art.howToVerify);
    setArtCommonIssuesText(
      art.commonIssues.map((i) => `${i.problem} | ${i.solution}`).join("\n")
    );
    setArtImportantTip(art.importantTip);
    setArtKeywords(art.keywords.join(", "));
    setArtScope(art.scope);
    setArtStatus(art.status);
    setShowArticleModal(true);
  }

  function canEditArticle(art: HelpArticleItem): boolean {
    if (art.source !== "database" || !art.id) return false;
    if (art.organizationId === null) return canAdminGlobalHelp;
    return canAdminOrgHelp;
  }

  function handleSaveArticle(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);

    const steps = artStepsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const commonIssues: HelpCommonIssue[] = artCommonIssuesText
      .split(/\r?\n/)
      .map((line) => {
        const [problem, ...rest] = line.split("|");
        const solution = rest.join("|").trim();
        if (problem?.trim() && solution) {
          return { problem: problem.trim(), solution };
        }
        return null;
      })
      .filter((x): x is HelpCommonIssue => x !== null);

    startTransition(async () => {
      const res = await upsertHelpArticleAction({
        id: editingArticle?.id,
        slug: editingArticle?.slug,
        categorySlug: artCategorySlug,
        title: artTitle,
        quickAnswer: artQuickAnswer,
        purpose: artPurpose,
        whenToUse: artWhenToUse,
        prerequisites: artPrerequisites,
        steps,
        howToVerify: artHowToVerify,
        commonIssues,
        importantTip: artImportantTip,
        keywords: artKeywords,
        scope: artScope,
        status: artStatus,
      });

      if (!res.ok) {
        setBanner({ type: "error", message: res.error });
        return;
      }

      setShowArticleModal(false);
      setBanner({
        type: "success",
        message: editingArticle
          ? "Artigo atualizado com sucesso."
          : "Artigo criado com sucesso.",
      });
      router.refresh();
    });
  }

  function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);
    startTransition(async () => {
      const res = await upsertHelpCategoryAction({
        name: catName,
        description: catDescription,
        icon: catIcon,
        isGlobal: catIsGlobal,
      });

      if (!res.ok) {
        setBanner({ type: "error", message: res.error });
        return;
      }

      setShowCategoryModal(false);
      setCatName("");
      setCatDescription("");
      setBanner({
        type: "success",
        message: "Categoria salva com sucesso.",
      });
      router.refresh();
    });
  }

  function handleStatusChange(id: string, status: HelpArticleStatus) {
    setBanner(null);
    startTransition(async () => {
      const res = await transitionHelpArticleStatusAction({ id, status });
      if (!res.ok) {
        setBanner({ type: "error", message: res.error });
        return;
      }
      setBanner({ type: "success", message: "Status do artigo atualizado." });
      router.refresh();
    });
  }

  function handleDeleteArticle(id: string) {
    setBanner(null);
    startTransition(async () => {
      const res = await deleteHelpArticleAction(id);
      if (!res.ok) {
        setBanner({ type: "error", message: res.error });
        return;
      }
      setBanner({ type: "success", message: "Artigo excluído com sucesso." });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link href="/help">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4" />
                Voltar à Central de Ajuda
              </Button>
            </Link>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#263445] pt-1">
            Administração da Central de Ajuda
          </h1>
          <p className="text-sm text-[#607286]">
            Gerencie artigos, categorias, publicações e acompanhe as avaliações dos usuários.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowCategoryModal(true)}
          >
            <FolderPlus className="h-4 w-4" />
            Nova categoria
          </Button>
          <Button variant="primary" size="sm" onClick={openNewArticleModal}>
            <Plus className="h-4 w-4" />
            Novo artigo
          </Button>
        </div>
      </div>

      {banner && (
        <FeedbackBanner
          variant={banner.type === "success" ? "success" : "error"}
          message={banner.message}
        />
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E3EAF2] pb-3">
        <Button
          variant={tab === "articles" ? "primary" : "outline"}
          size="sm"
          onClick={() => setTab("articles")}
        >
          Artigos ({articles.length})
        </Button>
        <Button
          variant={tab === "categories" ? "primary" : "outline"}
          size="sm"
          onClick={() => setTab("categories")}
        >
          Categorias ({categories.length})
        </Button>
        <Button
          variant={tab === "feedback" ? "primary" : "outline"}
          size="sm"
          onClick={() => setTab("feedback")}
        >
          Avaliações dos usuários ({feedbackSummaries.length})
        </Button>
      </div>

      {/* Tab: Articles */}
      {tab === "articles" && (
        <div className="space-y-4">
          <Card className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Pesquisar artigos por título ou palavra-chave..."
                className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-4 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 rounded-xl border border-[#E3EAF2] bg-white px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:outline-none"
              aria-label="Filtrar por categoria"
            >
              <option value="all">Todas as categorias</option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </Card>

          <div className="space-y-2.5">
            {filteredArticles.map((art) => {
              const statusMeta = STATUS_BADGE[art.status];
              const cat = categoryMap.get(art.categorySlug);
              const editable = canEditArticle(art);

              return (
                <Card key={`${art.source}-${art.slug}`} className="p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="primary">{cat?.name ?? art.categorySlug}</Badge>
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        <Badge variant="neutral">
                          {art.source === "builtin"
                            ? "Guia oficial padrão"
                            : SCOPE_LABELS[art.scope]}
                        </Badge>
                      </div>
                      <h3 className="text-sm font-semibold text-[#263445]">
                        {art.title}
                      </h3>
                      <p className="text-xs text-[#607286] line-clamp-1">
                        {art.quickAnswer}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <Link href={`/help/${art.slug}`}>
                        <Button variant="outline" size="sm">
                          <Eye className="h-3.5 w-3.5" />
                          Abrir
                        </Button>
                      </Link>
                      {editable && art.id && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isPending}
                            onClick={() => openEditArticleModal(art)}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Editar
                          </Button>
                          {art.status !== "published" ? (
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={isPending}
                              onClick={() =>
                                handleStatusChange(art.id!, "published")
                              }
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Publicar
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isPending}
                              onClick={() =>
                                handleStatusChange(art.id!, "archived")
                              }
                            >
                              <Archive className="h-3.5 w-3.5" />
                              Arquivar
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-[#FFCDD2] bg-[#FFEBEE] text-[#C62828] hover:bg-[#FFCDD2]/50"
                            disabled={isPending}
                            onClick={() => handleDeleteArticle(art.id!)}
                            aria-label="Excluir artigo"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab: Categories */}
      {tab === "categories" && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Card key={cat.slug} className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#263445]">{cat.name}</h3>
                <Badge variant={cat.organizationId ? "info" : "neutral"}>
                  {cat.organizationId ? "Organização" : "Global"}
                </Badge>
              </div>
              <p className="text-xs text-[#607286]">{cat.description}</p>
            </Card>
          ))}
        </div>
      )}

      {/* Tab: Feedback */}
      {tab === "feedback" && (
        <div className="space-y-3">
          {feedbackSummaries.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[#8291A5]">
              Ainda não há avaliações registradas pelos usuários nesta organização.
            </Card>
          ) : (
            feedbackSummaries.map((item) => (
              <Card key={item.articleSlug} className="p-4 space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <Link
                      href={`/help/${item.articleSlug}`}
                      className="text-sm font-semibold text-[#1976D2] hover:underline"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-[#8291A5]">
                      Satisfação: {item.satisfactionRate}%
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="success">
                      <ThumbsUp className="h-3 w-3" />
                      {item.helpfulCount}
                    </Badge>
                    <Badge variant={item.notHelpfulCount > 0 ? "danger" : "neutral"}>
                      <ThumbsDown className="h-3 w-3" />
                      {item.notHelpfulCount}
                    </Badge>
                  </div>
                </div>
                {item.recentComments.length > 0 && (
                  <div className="space-y-1.5 border-t border-[#E3EAF2] pt-2.5">
                    <p className="text-xs font-semibold text-[#263445]">
                      Comentários recentes:
                    </p>
                    {item.recentComments.map((c, idx) => (
                      <p
                        key={idx}
                        className="rounded-lg bg-[#F5F9FF] px-3 py-2 text-xs text-[#435366]"
                      >
                        {c.comment}
                      </p>
                    ))}
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      )}

      {/* Modal: Create/Edit Article */}
      {showArticleModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Editor de artigo da Central de Ajuda"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/50 p-4 overflow-y-auto"
        >
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
              <h2 className="text-lg font-bold text-[#263445]">
                {editingArticle ? "Editar artigo de ajuda" : "Novo artigo de ajuda"}
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowArticleModal(false)}
              >
                Fechar
              </Button>
            </div>

            <form onSubmit={handleSaveArticle} className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#263445] mb-1">
                    Categoria *
                  </label>
                  <select
                    value={artCategorySlug}
                    onChange={(e) => setArtCategorySlug(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-white px-3 text-sm"
                  >
                    {categories.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#263445] mb-1">
                    Visibilidade *
                  </label>
                  <select
                    value={artScope}
                    onChange={(e) => setArtScope(e.target.value as HelpArticleScope)}
                    className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-white px-3 text-sm"
                  >
                    {canAdminOrgHelp && (
                      <>
                        <option value="org_public">
                          Organização (Todos os usuários)
                        </option>
                        <option value="org_internal">
                          Organização (Equipe interna)
                        </option>
                      </>
                    )}
                    {canAdminGlobalHelp && (
                      <option value="global_public">
                        Global (Toda a plataforma)
                      </option>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">
                  Título (em forma de pergunta simples) *
                </label>
                <input
                  required
                  value={artTitle}
                  onChange={(e) => setArtTitle(e.target.value)}
                  placeholder="Ex: Como solicitar acesso a um sistema interno?"
                  className="h-10 w-full rounded-xl border border-[#E3EAF2] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">
                  Resposta rápida *
                </label>
                <textarea
                  required
                  rows={2}
                  value={artQuickAnswer}
                  onChange={(e) => setArtQuickAnswer(e.target.value)}
                  placeholder="Explicação curta e direta em linguagem simples..."
                  className="w-full rounded-xl border border-[#E3EAF2] p-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#263445] mb-1">
                    Para que serve
                  </label>
                  <textarea
                    rows={2}
                    value={artPurpose}
                    onChange={(e) => setArtPurpose(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAF2] p-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#263445] mb-1">
                    Quando utilizar
                  </label>
                  <textarea
                    rows={2}
                    value={artWhenToUse}
                    onChange={(e) => setArtWhenToUse(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAF2] p-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">
                  Antes de começar (pré-requisitos e permissões)
                </label>
                <input
                  value={artPrerequisites}
                  onChange={(e) => setArtPrerequisites(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E3EAF2] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">
                  Passo a passo (um passo por linha)
                </label>
                <textarea
                  rows={4}
                  value={artStepsText}
                  onChange={(e) => setArtStepsText(e.target.value)}
                  placeholder={"Acesse o menu...\nClique no botão...\nSalve as alterações."}
                  className="w-full rounded-xl border border-[#E3EAF2] p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">
                  Como saber se deu certo
                </label>
                <input
                  value={artHowToVerify}
                  onChange={(e) => setArtHowToVerify(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E3EAF2] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">
                  Problemas comuns (formato: Problema | Solução — um por linha)
                </label>
                <textarea
                  rows={2}
                  value={artCommonIssuesText}
                  onChange={(e) => setArtCommonIssuesText(e.target.value)}
                  placeholder="Não aparece o botão | Peça permissão ao administrador."
                  className="w-full rounded-xl border border-[#E3EAF2] p-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#263445] mb-1">
                    Dica importante
                  </label>
                  <input
                    value={artImportantTip}
                    onChange={(e) => setArtImportantTip(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E3EAF2] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#263445] mb-1">
                    Palavras-chave (separadas por vírgula)
                  </label>
                  <input
                    value={artKeywords}
                    onChange={(e) => setArtKeywords(e.target.value)}
                    placeholder="convite, usuario, acesso"
                    className="h-10 w-full rounded-xl border border-[#E3EAF2] px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">
                  Status inicial
                </label>
                <select
                  value={artStatus}
                  onChange={(e) =>
                    setArtStatus(e.target.value as HelpArticleStatus)
                  }
                  className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-white px-3 text-sm"
                >
                  <option value="published">Publicado</option>
                  <option value="draft">Rascunho</option>
                  <option value="archived">Arquivado</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E3EAF2]">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowArticleModal(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" variant="primary" disabled={isPending}>
                  {isPending ? "Salvando..." : "Salvar artigo"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Modal: Create Category */}
      {showCategoryModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Nova categoria da Central de Ajuda"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/50 p-4"
        >
          <Card className="w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
              <h2 className="text-lg font-bold text-[#263445]">
                Nova categoria
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowCategoryModal(false)}
              >
                Fechar
              </Button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">
                  Nome da categoria *
                </label>
                <input
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Ex: Fluxos Internos da Empresa"
                  className="h-10 w-full rounded-xl border border-[#E3EAF2] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">
                  Descrição breve
                </label>
                <textarea
                  rows={2}
                  value={catDescription}
                  onChange={(e) => setCatDescription(e.target.value)}
                  placeholder="Explique em uma frase o que o usuário encontra aqui..."
                  className="w-full rounded-xl border border-[#E3EAF2] p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">
                  Ícone
                </label>
                <select
                  value={catIcon}
                  onChange={(e) => setCatIcon(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-white px-3 text-sm"
                >
                  <option value="HelpCircle">Ajuda (?)</option>
                  <option value="BookOpen">Livro</option>
                  <option value="Users">Usuários</option>
                  <option value="ShieldCheck">Segurança</option>
                  <option value="Settings">Configurações</option>
                  <option value="Layers">Serviços</option>
                </select>
              </div>

              {canAdminGlobalHelp && (
                <label className="flex items-center gap-2 text-xs text-[#263445]">
                  <input
                    type="checkbox"
                    checked={catIsGlobal}
                    onChange={(e) => setCatIsGlobal(e.target.checked)}
                  />
                  Categoria global (visível para todas as organizações)
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E3EAF2]">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCategoryModal(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" variant="primary" disabled={isPending}>
                  {isPending ? "Salvando..." : "Salvar categoria"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
