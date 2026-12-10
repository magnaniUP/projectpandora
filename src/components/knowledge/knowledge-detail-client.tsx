"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  History,
  Link2,
  Plus,
  Star,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import {
  KnowledgeRelationEntityType,
  KnowledgeReviewAction,
} from "@/types/database";
import {
  ACCESS_LEVEL_LABELS,
  ARTICLE_STATUS_META,
  ARTICLE_TYPE_LABELS,
} from "@/modules/knowledge/constants";
import { KnowledgeArticleRow } from "@/modules/knowledge/queries";
import {
  createNewArticleVersionAction,
  linkKnowledgeEntityAction,
  recordArticleViewAction,
  submitArticleFeedbackAction,
  toggleArticleFavoriteAction,
  transitionArticleStatusAction,
} from "@/modules/knowledge/actions";
import { SafeContentRenderer } from "./safe-content-renderer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

export function KnowledgeDetailClient({
  article,
  versions,
  reviews,
  relationships,
  incidents,
  problems,
  changes,
  cis,
  canWrite,
  canReview,
  canPublish,
}: {
  article: KnowledgeArticleRow;
  versions: Array<{
    id: string;
    versionNumber: number;
    title: string;
    summary: string;
    content: string;
    changeReason: string | null;
    authorName: string;
    createdAt: string;
  }>;
  reviews: Array<{
    id: string;
    versionNumber: number;
    action: KnowledgeReviewAction;
    comments: string | null;
    actorName: string;
    createdAt: string;
  }>;
  relationships: Array<{
    id: string;
    entityType: KnowledgeRelationEntityType;
    entityId: string;
    notes: string | null;
  }>;
  incidents: Array<{ id: string; label: string }>;
  problems: Array<{ id: string; label: string }>;
  changes: Array<{ id: string; label: string }>;
  cis: Array<{ id: string; label: string }>;
  canWrite: boolean;
  canReview: boolean;
  canPublish: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [fbComment, setFbComment] = useState("");
  const [editMode, setEditMode] = useState(false);
  const [newTitle, setNewTitle] = useState(article.title);
  const [newSummary, setNewSummary] = useState(article.summary);
  const [newContent, setNewContent] = useState(article.content);
  const [changeReason, setChangeReason] = useState("");

  const [linkType, setLinkType] =
    useState<KnowledgeRelationEntityType>("incident");
  const [linkEntityId, setLinkEntityId] = useState("");

  useEffect(() => {
    void recordArticleViewAction(article.id);
  }, [article.id]);

  function runAction(fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error ?? "Erro na operação." });
        return;
      }
      setFeedback({ type: "success", message: msg });
      router.refresh();
    });
  }

  const sMeta = ARTICLE_STATUS_META[article.effectiveStatus];
  const entityOptions =
    linkType === "incident"
      ? incidents
      : linkType === "problem"
      ? problems
      : linkType === "change"
      ? changes
      : cis;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E3EAF2] bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link
            href="/knowledge"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1976D2] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para Base de Conhecimento
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[#1976D2]">
              {article.articleNumber}
            </span>
            <Badge variant={sMeta.variant}>{sMeta.label}</Badge>
            <Badge variant="info">v{article.currentVersion}</Badge>
            <Badge variant="neutral">
              {ARTICLE_TYPE_LABELS[article.articleType]}
            </Badge>
          </div>
          <h1 className="mt-1.5 text-xl font-bold text-[#263445]">
            {article.title}
          </h1>
          <p className="mt-1 text-xs text-[#607286]">
            {article.categoryName} · {ACCESS_LEVEL_LABELS[article.accessLevel]} ·
            Autor: {article.authorName} · {article.viewsCount} visualizações
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              runAction(
                () => toggleArticleFavoriteAction(article.id),
                "Favoritos atualizados."
              )
            }
          >
            <Star
              className={`h-4 w-4 ${
                article.isFavorite ? "fill-amber-400 text-amber-500" : ""
              }`}
            />
            {article.isFavorite ? "Favoritado" : "Favoritar"}
          </Button>
          {canWrite && article.status === "draft" && (
            <Button
              size="sm"
              variant="secondary"
              disabled={isPending}
              onClick={() =>
                runAction(
                  () =>
                    transitionArticleStatusAction({
                      articleId: article.id,
                      action: "submitted",
                    }),
                  "Artigo enviado para revisão."
                )
              }
            >
              Enviar para Revisão
            </Button>
          )}
          {canReview && article.status === "in_review" && (
            <>
              <Button
                size="sm"
                disabled={isPending}
                onClick={() =>
                  runAction(
                    () =>
                      transitionArticleStatusAction({
                        articleId: article.id,
                        action: "approved",
                      }),
                    "Artigo aprovado."
                  )
                }
              >
                Aprovar
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() =>
                  runAction(
                    () =>
                      transitionArticleStatusAction({
                        articleId: article.id,
                        action: "rejected",
                      }),
                    "Artigo rejeitado."
                  )
                }
              >
                Rejeitar
              </Button>
            </>
          )}
          {canPublish && article.status === "approved" && (
            <Button
              size="sm"
              disabled={isPending}
              onClick={() =>
                runAction(
                  () =>
                    transitionArticleStatusAction({
                      articleId: article.id,
                      action: "published",
                    }),
                  "Artigo publicado na Base de Conhecimento."
                )
              }
            >
              Publicar
            </Button>
          )}
          {canWrite && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setEditMode((v) => !v)}
            >
              {editMode ? "Cancelar Nova Versão" : "Nova Versão"}
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.type} message={feedback.message} />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {editMode ? (
            <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#263445]">
                Criar Nova Versão (v{article.currentVersion + 1})
              </h2>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              />
              <textarea
                rows={8}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-3 font-mono text-xs"
              />
              <input
                type="text"
                value={changeReason}
                onChange={(e) => setChangeReason(e.target.value)}
                placeholder="Motivo da alteração *"
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
              />
              <div className="flex justify-end">
                <Button
                  size="sm"
                  disabled={isPending}
                  onClick={() => {
                    runAction(
                      () =>
                        createNewArticleVersionAction({
                          articleId: article.id,
                          title: newTitle,
                          summary: newSummary,
                          content: newContent,
                          changeReason,
                        }),
                      "Nova versão salva e enviada para revisão."
                    );
                    setEditMode(false);
                  }}
                >
                  Salvar Nova Versão
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="border-[#E3EAF2] bg-white p-6 space-y-4">
              <p className="rounded-xl bg-[#F5F9FF] p-3 text-sm font-medium text-[#1976D2]">
                {article.summary}
              </p>
              <SafeContentRenderer content={article.content} />
              {article.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 border-t border-[#E3EAF2] pt-3">
                  {article.tags.map((t) => (
                    <Badge key={t} variant="info">
                      #{t}
                    </Badge>
                  ))}
                </div>
              )}
            </Card>
          )}

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#263445]">
              Avaliação e Feedback ({article.helpfulCount} úteis ·{" "}
              {article.notHelpfulCount} negativos)
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={fbComment}
                onChange={(e) => setFbComment(e.target.value)}
                placeholder="Sugestão de melhoria (opcional)"
                className="flex-1 rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
              />
              <Button
                size="sm"
                variant="secondary"
                disabled={isPending}
                onClick={() =>
                  runAction(
                    () =>
                      submitArticleFeedbackAction({
                        articleId: article.id,
                        versionNumber: article.currentVersion,
                        isHelpful: true,
                        comment: fbComment,
                      }),
                    "Avaliação positiva registrada."
                  )
                }
              >
                <ThumbsUp className="h-3.5 w-3.5 text-emerald-600" />
                Útil
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={isPending}
                onClick={() =>
                  runAction(
                    () =>
                      submitArticleFeedbackAction({
                        articleId: article.id,
                        versionNumber: article.currentVersion,
                        isHelpful: false,
                        comment: fbComment,
                      }),
                    "Feedback registrado."
                  )
                }
              >
                <ThumbsDown className="h-3.5 w-3.5 text-rose-600" />
                Não útil
              </Button>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
              <Link2 className="h-4 w-4 text-[#2196F3]" />
              Vínculos ITSM & CMDB ({relationships.length})
            </h3>
            <div className="space-y-1.5 text-xs">
              {relationships.map((r) => (
                <div
                  key={r.id}
                  className="rounded-lg bg-[#F5F9FF] px-3 py-1.5 font-medium text-[#1976D2]"
                >
                  {r.entityType.toUpperCase()} · {r.entityId.slice(0, 8)}...
                </div>
              ))}
            </div>
            {canWrite && (
              <div className="space-y-2 pt-1">
                <select
                  value={linkType}
                  onChange={(e) => {
                    setLinkType(e.target.value as KnowledgeRelationEntityType);
                    setLinkEntityId("");
                  }}
                  className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
                >
                  <option value="incident">Incidente</option>
                  <option value="problem">Problema</option>
                  <option value="change">Mudança</option>
                  <option value="ci">CI (CMDB)</option>
                </select>
                <div className="flex gap-1.5">
                  <select
                    value={linkEntityId}
                    onChange={(e) => setLinkEntityId(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
                  >
                    <option value="">Selecionar...</option>
                    {entityOptions.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    disabled={isPending || !linkEntityId}
                    onClick={() =>
                      runAction(
                        () =>
                          linkKnowledgeEntityAction({
                            articleId: article.id,
                            entityType: linkType,
                            entityId: linkEntityId,
                          }),
                        "Vínculo adicionado."
                      )
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
              <History className="h-4 w-4 text-[#2196F3]" />
              Versões ({versions.length})
            </h3>
            <div className="space-y-2 max-h-56 overflow-y-auto text-xs">
              {versions.map((v) => (
                <div key={v.id} className="rounded-lg bg-[#F5F9FF] p-2.5">
                  <div className="font-bold text-[#1976D2]">
                    v{v.versionNumber} · {v.authorName}
                  </div>
                  <div className="text-[#435366]">
                    {v.changeReason ?? "Revisão de conteúdo"}
                  </div>
                  <div className="text-[11px] text-[#7A8CA0]">
                    {new Date(v.createdAt).toLocaleString("pt-BR")}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-2">
            <h3 className="text-sm font-bold text-[#263445]">
              Decisões de Revisão ({reviews.length})
            </h3>
            <div className="space-y-1.5 text-xs">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-lg bg-[#F5F9FF] p-2">
                  <span className="font-semibold text-[#263445]">
                    {r.actorName}
                  </span>{" "}
                  ({r.action} · v{r.versionNumber})
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
