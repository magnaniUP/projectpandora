"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Code, Eye, List, Loader2, Plus, X } from "lucide-react";
import {
  KnowledgeAccessLevel,
  KnowledgeArticleType,
} from "@/types/database";
import {
  ACCESS_LEVEL_LABELS,
  ARTICLE_TYPE_LABELS,
} from "@/modules/knowledge/constants";
import {
  createKnowledgeArticleAction,
  createKnowledgeCategoryAction,
} from "@/modules/knowledge/actions";
import { KnowledgeCategoryRow } from "@/modules/knowledge/queries";
import { ConfigurationItemListRow } from "@/modules/cmdb/queries";
import { AssetListRow } from "@/modules/assets/queries";
import { SoftwareProductRow } from "@/modules/sam/queries";
import { SafeContentRenderer } from "./safe-content-renderer";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

export function ArticleEditorModal({
  open,
  categories,
  cis,
  assets,
  softwareProducts,
  onClose,
  onSaved,
}: {
  open: boolean;
  categories: KnowledgeCategoryRow[];
  cis: ConfigurationItemListRow[];
  assets: AssetListRow[];
  softwareProducts: SoftwareProductRow[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [previewMode, setPreviewMode] = useState(false);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [articleType, setArticleType] =
    useState<KnowledgeArticleType>("how_to");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [subcategory, setSubcategory] = useState("");
  const [tags, setTags] = useState("");
  const [keywords, setKeywords] = useState("");
  const [accessLevel, setAccessLevel] =
    useState<KnowledgeAccessLevel>("org_public");
  const [affectedService, setAffectedService] = useState("");
  const [ciId, setCiId] = useState("");
  const [assetId, setAssetId] = useState("");
  const [softwareProductId, setSoftwareProductId] = useState("");
  const [submitForReview, setSubmitForReview] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function appendSnippet(snippet: string) {
    setContent((prev) => (prev ? `${prev}\n${snippet}` : snippet));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cat = categories.find((c) => c.id === categoryId);
    startTransition(async () => {
      const res = await createKnowledgeArticleAction({
        title,
        summary,
        content,
        articleType,
        categoryId: categoryId || undefined,
        categoryName: cat?.name ?? "Procedimentos Operacionais",
        subcategory,
        tags,
        keywords,
        accessLevel,
        affectedService,
        ciId: ciId || undefined,
        assetId: assetId || undefined,
        softwareProductId: softwareProductId || undefined,
        submitForReview,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setTitle("");
      setSummary("");
      setContent("");
      onSaved(`Artigo ${res.articleNumber} criado com sucesso.`);
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="text-base font-bold text-[#263445]">
            Novo Artigo na Base de Conhecimento
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#7A8CA0] hover:bg-[#F5F9FF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && <FeedbackBanner variant="error" message={error} />}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#263445]">
                Título *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Procedimento de reinício seguro do cluster PostgreSQL"
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Tipo de Artigo
              </label>
              <select
                value={articleType}
                onChange={(e) =>
                  setArticleType(e.target.value as KnowledgeArticleType)
                }
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              >
                {Object.entries(ARTICLE_TYPE_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#263445]">
              Resumo *
            </label>
            <input
              type="text"
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Breve descrição do objetivo do artigo..."
              className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[#263445]">
                Conteúdo (Editor com Pré-visualização Segura) *
              </label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => appendSnippet("## Seção\n")}
                  className="rounded-lg bg-[#F5F9FF] px-2 py-1 text-[11px] font-semibold text-[#1976D2] hover:bg-[#E3F2FD]"
                >
                  + Título
                </button>
                <button
                  type="button"
                  onClick={() => appendSnippet("1. Passo 1\n2. Passo 2\n")}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F5F9FF] px-2 py-1 text-[11px] font-semibold text-[#1976D2] hover:bg-[#E3F2FD]"
                >
                  <List className="h-3 w-3" />
                  Lista
                </button>
                <button
                  type="button"
                  onClick={() => appendSnippet("```\ncomando --status\n```")}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F5F9FF] px-2 py-1 text-[11px] font-semibold text-[#1976D2] hover:bg-[#E3F2FD]"
                >
                  <Code className="h-3 w-3" />
                  Código
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode((p) => !p)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#E3F2FD] px-2.5 py-1 text-[11px] font-semibold text-[#1976D2]"
                >
                  <Eye className="h-3 w-3" />
                  {previewMode ? "Editar" : "Pré-visualizar"}
                </button>
              </div>
            </div>

            {previewMode ? (
              <div className="mt-1 min-h-[160px] rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-4">
                <SafeContentRenderer content={content || "Sem conteúdo."} />
              </div>
            ) : (
              <textarea
                rows={7}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Escreva instruções passo a passo, listas ou blocos de código..."
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-3 font-mono text-xs"
              />
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
              placeholder="Subcategoria (opcional)"
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            />
            <select
              value={accessLevel}
              onChange={(e) =>
                setAccessLevel(e.target.value as KnowledgeAccessLevel)
              }
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              {Object.entries(ACCESS_LEVEL_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Tags (separadas por vírgula)"
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="Palavras-chave"
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={affectedService}
              onChange={(e) => setAffectedService(e.target.value)}
              placeholder="Serviço relacionado"
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              value={ciId}
              onChange={(e) => setCiId(e.target.value)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              <option value="">CI CMDB (opcional)</option>
              {cis.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
            <select
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              <option value="">Ativo ITAM (opcional)</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.assetTag} — {a.name}
                </option>
              ))}
            </select>
            <select
              value={softwareProductId}
              onChange={(e) => setSoftwareProductId(e.target.value)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              <option value="">Software SAM (opcional)</option>
              {softwareProducts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.commercialName}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs text-[#263445] cursor-pointer">
            <input
              type="checkbox"
              checked={submitForReview}
              onChange={(e) => setSubmitForReview(e.target.checked)}
              className="accent-[#2196F3]"
            />
            <span>Enviar diretamente para revisão ao salvar</span>
          </label>

          <div className="flex justify-end gap-2 border-t border-[#E3EAF2] pt-3">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Salvar Artigo
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CategoryManageModal({
  open,
  categories,
  onClose,
  onSaved,
}: {
  open: boolean;
  categories: KnowledgeCategoryRow[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [reviewDays, setReviewDays] = useState(180);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createKnowledgeCategoryAction({
        name,
        parentId: parentId || undefined,
        reviewPeriodDays: reviewDays,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setName("");
      onSaved("Categoria criada com sucesso.");
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-md rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="text-base font-bold text-[#263445]">
            Nova Categoria Hierárquica
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#7A8CA0]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {error && <FeedbackBanner variant="error" message={error} />}
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome da categoria *"
            className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
          />
          <select
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
          >
            <option value="">Categoria raiz (sem pai)</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                Subcategoria de: {c.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={30}
            value={reviewDays}
            onChange={(e) => setReviewDays(Number(e.target.value))}
            placeholder="Período de revisão (dias)"
            className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              Salvar Categoria
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
