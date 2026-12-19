"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  Info,
  Lightbulb,
  ListChecks,
  Target,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { submitHelpFeedbackAction } from "@/modules/help/actions";
import { HelpArticleItem, HelpCategoryItem } from "@/modules/help/types";
import { HelpCategoryIcon } from "./help-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

interface HelpArticleDetailProps {
  article: HelpArticleItem;
  category: HelpCategoryItem | null;
  relatedArticles: HelpArticleItem[];
}

export function HelpArticleDetail({
  article,
  category,
  relatedArticles,
}: HelpArticleDetailProps) {
  const [isPending, startTransition] = useTransition();
  const [vote, setVote] = useState<boolean | null>(article.userVote ?? null);
  const [helpfulCount, setHelpfulCount] = useState(article.helpfulCount);
  const [notHelpfulCount, setNotHelpfulCount] = useState(article.notHelpfulCount);
  const [comment, setComment] = useState("");
  const [showCommentBox, setShowCommentBox] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  function handleVote(isHelpful: boolean) {
    setFeedbackMsg(null);
    const previousVote = vote;

    startTransition(async () => {
      const res = await submitHelpFeedbackAction({
        articleSlug: article.slug,
        articleId: article.id ?? null,
        isHelpful,
        comment: comment.trim() || undefined,
      });

      if (!res.ok) {
        setFeedbackMsg({ type: "error", message: res.error });
        return;
      }

      if (previousVote === null) {
        if (isHelpful) setHelpfulCount((c) => c + 1);
        else setNotHelpfulCount((c) => c + 1);
      } else if (previousVote !== isHelpful) {
        if (isHelpful) {
          setHelpfulCount((c) => c + 1);
          setNotHelpfulCount((c) => Math.max(0, c - 1));
        } else {
          setNotHelpfulCount((c) => c + 1);
          setHelpfulCount((c) => Math.max(0, c - 1));
        }
      }

      setVote(isHelpful);
      if (!isHelpful) {
        setShowCommentBox(true);
      }
      setFeedbackMsg({
        type: "success",
        message: isHelpful
          ? "Obrigado! Ficamos felizes em saber que a resposta resolveu sua dúvida."
          : "Obrigado pelo retorno! Sua avaliação ajuda a melhorar nossas orientações.",
      });
    });
  }

  function handleSubmitComment() {
    if (vote === null || !comment.trim()) return;
    setFeedbackMsg(null);
    startTransition(async () => {
      const res = await submitHelpFeedbackAction({
        articleSlug: article.slug,
        articleId: article.id ?? null,
        isHelpful: vote,
        comment: comment.trim(),
      });
      if (!res.ok) {
        setFeedbackMsg({ type: "error", message: res.error });
        return;
      }
      setShowCommentBox(false);
      setFeedbackMsg({
        type: "success",
        message: "Comentário registrado com sucesso. Obrigado!",
      });
    });
  }

  return (
    <div className="space-y-6">
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/help">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Voltar à Central de Ajuda
            </Button>
          </Link>
          {category && (
            <Link href={`/help?categoria=${encodeURIComponent(category.slug)}`}>
              <Button variant="ghost" size="sm" className="text-[#1976D2]">
                <HelpCategoryIcon name={category.icon} className="h-4 w-4" />
                {category.name}
              </Button>
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {category && <Badge variant="primary">{category.name}</Badge>}
          {article.organizationId && (
            <Badge variant="info">Conteúdo da organização</Badge>
          )}
        </div>
      </div>

      {/* Main Article Card */}
      <Card className="p-6 sm:p-8 space-y-6">
        {/* 1. Título */}
        <header className="space-y-4 border-b border-[#E3EAF2] pb-6">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#263445]">
            {article.title}
          </h1>

          {/* 2. Resposta rápida */}
          <div className="rounded-xl border border-[#BBDEFB] bg-[#E3F2FD]/65 p-4 sm:p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1976D2] mb-1.5">
              Resposta rápida
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-[#263445]">
              {article.quickAnswer}
            </p>
          </div>
        </header>

        {/* 3. Para que serve & 4. Quando utilizar */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {article.purpose && (
            <div className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF]/70 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1976D2]">
                <Target className="h-4 w-4" />
                <span>Para que serve</span>
              </div>
              <p className="text-sm leading-relaxed text-[#263445]">
                {article.purpose}
              </p>
            </div>
          )}

          {article.whenToUse && (
            <div className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF]/70 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1976D2]">
                <Clock className="h-4 w-4" />
                <span>Quando utilizar</span>
              </div>
              <p className="text-sm leading-relaxed text-[#263445]">
                {article.whenToUse}
              </p>
            </div>
          )}
        </div>

        {/* 5. Antes de começar */}
        {article.prerequisites && (
          <section aria-label="Antes de começar" className="rounded-xl border border-[#E3EAF2] bg-white p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#263445]">
              <Info className="h-4 w-4 text-[#2196F3]" />
              <span>Antes de começar</span>
            </div>
            <p className="text-sm leading-relaxed text-[#435366]">
              {article.prerequisites}
            </p>
          </section>
        )}

        {/* 6. Passo a passo */}
        {article.steps.length > 0 && (
          <section aria-label="Passo a passo" className="space-y-3">
            <div className="flex items-center gap-2">
              <ListChecks className="h-5 w-5 text-[#2196F3]" />
              <h2 className="text-base sm:text-lg font-bold text-[#263445]">
                Passo a passo
              </h2>
            </div>
            <ol className="space-y-3">
              {article.steps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3.5 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF]/50 p-3.5 sm:p-4"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2196F3] text-xs font-bold text-white shadow-sm">
                    {idx + 1}
                  </span>
                  <p className="text-sm leading-relaxed text-[#263445] pt-0.5">
                    {step}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* 7. Como saber se deu certo */}
        {article.howToVerify && (
          <section
            aria-label="Como saber se deu certo"
            className="rounded-xl border border-[#C8E6C9] bg-[#E8F5E9]/60 p-4 space-y-1.5"
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2E7D32]">
              <CheckCircle2 className="h-4 w-4" />
              <span>Como saber se deu certo</span>
            </div>
            <p className="text-sm leading-relaxed text-[#263445]">
              {article.howToVerify}
            </p>
          </section>
        )}

        {/* 8. Problemas comuns */}
        {article.commonIssues.length > 0 && (
          <section aria-label="Problemas comuns" className="space-y-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-[#EF6C00]" />
              <h2 className="text-base sm:text-lg font-bold text-[#263445]">
                Problemas comuns e como resolver
              </h2>
            </div>
            <div className="space-y-2.5">
              {article.commonIssues.map((issue, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E3EAF2] bg-white p-4 space-y-1.5"
                >
                  <p className="text-sm font-semibold text-[#263445]">
                    {issue.problem}
                  </p>
                  <p className="text-sm leading-relaxed text-[#607286]">
                    {issue.solution}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 9. Dica importante */}
        {article.importantTip && (
          <section
            aria-label="Dica importante"
            className="rounded-xl border border-[#FFE082] bg-[#FFF8E1]/70 p-4 space-y-1.5"
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#EF6C00]">
              <Lightbulb className="h-4 w-4" />
              <span>Dica importante</span>
            </div>
            <p className="text-sm leading-relaxed text-[#263445]">
              {article.importantTip}
            </p>
          </section>
        )}

        {/* Feedback Widget */}
        <section
          aria-label="Avaliação da resposta"
          className="border-t border-[#E3EAF2] pt-6 space-y-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-[#263445]">
                Esta resposta resolveu sua dúvida?
              </h3>
              <p className="text-xs text-[#8291A5]">
                Sua avaliação nos ajuda a manter a Central de Ajuda sempre clara.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant={vote === true ? "primary" : "outline"}
                size="sm"
                disabled={isPending}
                onClick={() => handleVote(true)}
              >
                <ThumbsUp className="h-4 w-4" />
                Sim, resolveu ({helpfulCount})
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={
                  vote === false
                    ? "border-[#FFCDD2] bg-[#FFEBEE] text-[#C62828] hover:bg-[#FFCDD2]/50"
                    : undefined
                }
                disabled={isPending}
                onClick={() => handleVote(false)}
              >
                <ThumbsDown className="h-4 w-4" />
                Não resolveu ({notHelpfulCount})
              </Button>
            </div>
          </div>

          {showCommentBox && (
            <div className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-4 space-y-2.5">
              <label
                htmlFor="help-feedback-comment"
                className="block text-xs font-semibold text-[#263445]"
              >
                O que faltou ou ficou difícil de entender? (opcional)
              </label>
              <textarea
                id="help-feedback-comment"
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Conte brevemente como podemos melhorar esta explicação..."
                className="w-full rounded-xl border border-[#E3EAF2] bg-white p-3 text-sm text-[#263445] placeholder:text-[#8291A5] focus:border-[#2196F3] focus:outline-none focus:ring-2 focus:ring-[#2196F3]/20"
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCommentBox(false)}
                >
                  Fechar
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={isPending || !comment.trim()}
                  onClick={handleSubmitComment}
                >
                  Enviar comentário
                </Button>
              </div>
            </div>
          )}

          {feedbackMsg && (
            <FeedbackBanner
              variant={feedbackMsg.type === "success" ? "success" : "error"}
              message={feedbackMsg.message}
            />
          )}
        </section>
      </Card>

      {/* Related Articles */}
      {relatedArticles.length > 0 && (
        <section aria-label="Perguntas relacionadas" className="space-y-3">
          <h2 className="text-base sm:text-lg font-semibold text-[#263445]">
            Perguntas relacionadas
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {relatedArticles.map((rel) => (
              <Link
                key={rel.slug}
                href={`/help/${rel.slug}`}
                className="group block"
              >
                <Card className="h-full p-4 transition-all hover:border-[#64B5F6] hover:shadow-md">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-sm font-semibold text-[#263445] group-hover:text-[#1976D2] transition-colors">
                        {rel.title}
                      </h3>
                      <p className="text-xs text-[#607286] line-clamp-2">
                        {rel.quickAnswer}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#8291A5] group-hover:text-[#2196F3] mt-0.5" />
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
