"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FolderPlus,
  Plus,
  Search,
  Star,
  ThumbsUp,
} from "lucide-react";
import {
  KnowledgeArticleRow,
  KnowledgeCategoryRow,
  KnowledgeDashboardMetrics,
} from "@/modules/knowledge/queries";
import {
  ARTICLE_STATUS_META,
  ARTICLE_TYPE_LABELS,
} from "@/modules/knowledge/constants";
import { toggleArticleFavoriteAction } from "@/modules/knowledge/actions";
import { ConfigurationItemListRow } from "@/modules/cmdb/queries";
import { AssetListRow } from "@/modules/assets/queries";
import { SoftwareProductRow } from "@/modules/sam/queries";
import { KnowledgeDashboard } from "./knowledge-dashboard";
import {
  ArticleEditorModal,
  CategoryManageModal,
} from "./knowledge-modals";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

const PAGE_SIZE = 10;

export function KnowledgeManager({
  articles,
  categories,
  metrics,
  cis,
  assets,
  softwareProducts,
  canWrite,
  canManageCategories,
}: {
  articles: KnowledgeArticleRow[];
  categories: KnowledgeCategoryRow[];
  metrics: KnowledgeDashboardMetrics;
  cis: ConfigurationItemListRow[];
  assets: AssetListRow[];
  softwareProducts: SoftwareProductRow[];
  canWrite: boolean;
  canManageCategories: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"library" | "favorites" | "admin">("library");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"updated" | "views" | "helpful">("updated");
  const [page, setPage] = useState(1);
  const [openModal, setOpenModal] = useState<null | "article" | "category">(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const q = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    const list = articles.filter((a) => {
      if (tab === "favorites" && !a.isFavorite) return false;
      if (categoryFilter !== "all" && a.categoryName !== categoryFilter) {
        return false;
      }
      if (typeFilter !== "all" && a.articleType !== typeFilter) return false;
      if (statusFilter !== "all" && a.effectiveStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        a.articleNumber.toLowerCase().includes(q) ||
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q)) ||
        a.keywords.some((k) => k.toLowerCase().includes(q)) ||
        (a.affectedService ?? "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "views") return b.viewsCount - a.viewsCount;
      if (sortBy === "helpful") return b.helpfulCount - a.helpfulCount;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [articles, tab, categoryFilter, typeFilter, statusFilter, q, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  function handleToggleFav(articleId: string) {
    startTransition(async () => {
      await toggleArticleFavoriteAction(articleId);
      router.refresh();
    });
  }

  function handleExportCsv() {
    const h = [
      "Numero",
      "Titulo",
      "Categoria",
      "Tipo",
      "Autor",
      "Status",
      "Versao",
      "Visualizacoes",
      "Uteis",
    ];
    const rows = filtered.map((a) => [
      a.articleNumber,
      `"${a.title.replace(/"/g, '""')}"`,
      a.categoryName,
      ARTICLE_TYPE_LABELS[a.articleType],
      a.authorName,
      ARTICLE_STATUS_META[a.effectiveStatus].label,
      `v${a.currentVersion}`,
      String(a.viewsCount),
      String(a.helpfulCount),
    ]);
    const csv = [h.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const el = document.createElement("a");
    el.href = url;
    el.download = `knowledge-base-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(el);
    el.click();
    document.body.removeChild(el);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E3EAF2] bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E3F2FD] px-3 py-1 text-xs font-semibold text-[#1976D2]">
            <BookOpen className="h-3.5 w-3.5" />
            Knowledge Management
          </div>
          <h1 className="mt-2 text-xl font-bold text-[#263445]">
            Base de Conhecimento Corporativa
          </h1>
          <p className="mt-1 text-sm text-[#607286]">
            Artigos técnicos, procedimentos, erros conhecidos, versionamento, revisão/aprovação e integração com Incidentes, Problemas, Mudanças e CMDB.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Exportar CSV
          </Button>
          {canManageCategories && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOpenModal("category")}
            >
              <FolderPlus className="h-4 w-4" />
              Categoria
            </Button>
          )}
          {canWrite && (
            <Button size="sm" onClick={() => setOpenModal("article")}>
              <Plus className="h-4 w-4" />
              Novo Artigo
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.type} message={feedback.message} />
      )}

      <KnowledgeDashboard metrics={metrics} />

      <Card className="overflow-hidden border-[#E3EAF2] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E3EAF2] bg-[#F5F9FF] p-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setTab("library");
                setPage(1);
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                tab === "library"
                  ? "bg-[#2196F3] text-white shadow-sm"
                  : "bg-white text-[#607286] hover:bg-[#E3F2FD]"
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Biblioteca ({articles.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("favorites");
                setPage(1);
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                tab === "favorites"
                  ? "bg-[#2196F3] text-white shadow-sm"
                  : "bg-white text-[#607286] hover:bg-[#E3F2FD]"
              }`}
            >
              <Star className="h-4 w-4" />
              Meus Favoritos ({articles.filter((a) => a.isFavorite).length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("admin");
                setPage(1);
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                tab === "admin"
                  ? "bg-[#2196F3] text-white shadow-sm"
                  : "bg-white text-[#607286] hover:bg-[#E3F2FD]"
              }`}
            >
              Administração & Vigência
            </button>
          </div>

          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8CA0]" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Pesquisar título, conteúdo, tags, código..."
                className="w-full rounded-xl border border-[#DCE5F0] bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#2196F3]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
              >
                <option value="all">Todas categorias</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
              >
                <option value="all">Todos os tipos</option>
                {Object.entries(ARTICLE_TYPE_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
              >
                <option value="all">Todos os status</option>
                {Object.entries(ARTICLE_STATUS_META).map(([k, m]) => (
                  <option key={k} value={k}>
                    {m.label}
                  </option>
                ))}
              </select>
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "updated" | "views" | "helpful")
                }
                className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
              >
                <option value="updated">Mais recentes</option>
                <option value="views">Mais visualizados</option>
                <option value="helpful">Mais úteis</option>
              </select>
            </div>
          </div>
        </div>

        <div className="p-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E3EAF2] text-xs font-semibold uppercase text-[#607286]">
                  <th className="py-2.5 pr-4">Artigo</th>
                  <th className="py-2.5 pr-4">Categoria / Tipo</th>
                  <th className="py-2.5 pr-4">Autor / Versão</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Métricas</th>
                  <th className="py-2.5 pr-4">Próx. Revisão</th>
                  <th className="py-2.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F8]">
                {pageItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-8 text-center text-sm text-[#7A8CA0]"
                    >
                      Nenhum artigo encontrado.
                    </td>
                  </tr>
                ) : (
                  pageItems.map((a) => {
                    const sMeta = ARTICLE_STATUS_META[a.effectiveStatus];
                    return (
                      <tr key={a.id} className="hover:bg-[#F5F9FF]/60">
                        <td className="py-3 pr-4">
                          <Link
                            href={`/knowledge/${a.id}`}
                            className="font-semibold text-[#1976D2] hover:underline"
                          >
                            {a.articleNumber}
                          </Link>
                          <div className="font-medium text-[#263445]">
                            {a.title}
                          </div>
                          <div className="text-xs text-[#7A8CA0] line-clamp-1">
                            {a.summary}
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#435366]">
                          <div className="font-medium">{a.categoryName}</div>
                          <div className="text-[#7A8CA0]">
                            {ARTICLE_TYPE_LABELS[a.articleType]}
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#435366]">
                          <div>{a.authorName}</div>
                          <div className="text-[#1976D2] font-semibold">
                            v{a.currentVersion}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={sMeta.variant}>{sMeta.label}</Badge>
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#607286]">
                          <div>{a.viewsCount} views</div>
                          <div className="inline-flex items-center gap-1 text-emerald-700">
                            <ThumbsUp className="h-3 w-3" />
                            {a.helpfulCount}
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#607286]">
                          {a.nextReviewAt
                            ? new Date(a.nextReviewAt).toLocaleDateString("pt-BR")
                            : "—"}
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleToggleFav(a.id)}
                              className="rounded-lg p-1.5 hover:bg-[#E3F2FD]"
                              title="Favoritar"
                            >
                              <Star
                                className={`h-4 w-4 ${
                                  a.isFavorite
                                    ? "fill-amber-400 text-amber-500"
                                    : "text-[#7A8CA0]"
                                }`}
                              />
                            </button>
                            <Link href={`/knowledge/${a.id}`}>
                              <Button size="sm" variant="ghost">
                                <ExternalLink className="h-3.5 w-3.5" />
                                Ler
                              </Button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {filtered.length > PAGE_SIZE && (
            <div className="mt-4 flex items-center justify-between border-t border-[#E3EAF2] pt-3 text-xs text-[#607286]">
              <span>
                Página {safePage} de {totalPages}
              </span>
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Anterior
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Próxima
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      <ArticleEditorModal
        open={openModal === "article"}
        categories={categories}
        cis={cis}
        assets={assets}
        softwareProducts={softwareProducts}
        onClose={() => setOpenModal(null)}
        onSaved={(msg) => {
          setOpenModal(null);
          setFeedback({ type: "success", message: msg });
          router.refresh();
        }}
      />

      <CategoryManageModal
        open={openModal === "category"}
        categories={categories}
        onClose={() => setOpenModal(null)}
        onSaved={(msg) => {
          setOpenModal(null);
          setFeedback({ type: "success", message: msg });
          router.refresh();
        }}
      />
    </div>
  );
}
