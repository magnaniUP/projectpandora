"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import {
  Database,
  KnowledgeAccessLevel,
  KnowledgeArticleStatus,
  KnowledgeArticleType,
  KnowledgeRelationEntityType,
  KnowledgeReviewAction,
} from "@/types/database";
import { sanitizeArticleContent } from "./sanitizer";

async function generateArticleNumber(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  orgId: string
): Promise<string> {
  const year = new Date().getFullYear();
  const { count } = await supabase
    .from("knowledge_articles")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", orgId);

  const seq = ((count ?? 0) + 1).toString().padStart(4, "0");
  const suffix = Math.floor(Math.random() * 90 + 10);
  return `KB-${year}-${seq}-${suffix}`;
}

export async function createKnowledgeArticleAction(input: {
  title: string;
  summary: string;
  content: string;
  articleType: KnowledgeArticleType;
  categoryId?: string;
  categoryName: string;
  subcategory?: string;
  tags: string;
  keywords: string;
  targetAudience?: string;
  accessLevel: KnowledgeAccessLevel;
  affectedService?: string;
  ciId?: string;
  assetId?: string;
  softwareProductId?: string;
  submitForReview?: boolean;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "knowledge:write")) {
    return { ok: false as const, error: "Sem permissão para criar artigos." };
  }

  const title = input.title.trim();
  const summary = input.summary.trim();
  const safeContent = sanitizeArticleContent(input.content);
  if (!title || !summary || !safeContent) {
    return { ok: false as const, error: "Informe título, resumo e conteúdo." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const articleNumber = await generateArticleNumber(supabase, orgId);
  const initialStatus: KnowledgeArticleStatus = input.submitForReview
    ? "in_review"
    : "draft";

  const tags = input.tags
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const keywords = input.keywords
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const { data: created, error } = await supabase
    .from("knowledge_articles")
    .insert({
      organization_id: orgId,
      article_number: articleNumber,
      title,
      summary,
      content: safeContent,
      article_type: input.articleType,
      category_id: input.categoryId || null,
      category_name: input.categoryName || "Procedimentos Operacionais",
      subcategory: input.subcategory?.trim() || null,
      tags,
      keywords,
      target_audience: input.targetAudience?.trim() || null,
      access_level: input.accessLevel,
      affected_service: input.affectedService?.trim() || null,
      ci_id: input.ciId || null,
      asset_id: input.assetId || null,
      software_product_id: input.softwareProductId || null,
      status: initialStatus,
      current_version: 1,
      author_id: ctx.user.id,
      review_owner_id: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    return {
      ok: false as const,
      error: error?.message ?? "Erro ao criar artigo.",
    };
  }

  await supabase.from("knowledge_article_versions").insert({
    organization_id: orgId,
    article_id: created.id,
    version_number: 1,
    title,
    summary,
    content: safeContent,
    change_reason: "Criação inicial do artigo",
    review_status: initialStatus,
    author_id: ctx.user.id,
  });

  if (input.submitForReview) {
    await supabase.from("knowledge_reviews").insert({
      organization_id: orgId,
      article_id: created.id,
      version_number: 1,
      action: "submitted",
      comments: "Enviado para revisão na criação.",
      actor_id: ctx.user.id,
    });
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "KB_ARTICLE_CREATED",
    entityType: "knowledge_article",
    entityId: created.id,
    description: `Artigo ${articleNumber} "${title}" criado (${initialStatus}).`,
  });

  revalidatePath("/knowledge");
  return { ok: true as const, id: created.id, articleNumber };
}

export async function createNewArticleVersionAction(input: {
  articleId: string;
  title: string;
  summary: string;
  content: string;
  changeReason: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "knowledge:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const safeContent = sanitizeArticleContent(input.content);
  if (!input.title.trim() || !safeContent) {
    return { ok: false as const, error: "Título e conteúdo são obrigatórios." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: art } = await supabase
    .from("knowledge_articles")
    .select("id, current_version, article_number")
    .eq("id", input.articleId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!art) return { ok: false as const, error: "Artigo não encontrado." };

  const nextVersion = art.current_version + 1;

  await supabase.from("knowledge_article_versions").insert({
    organization_id: orgId,
    article_id: art.id,
    version_number: nextVersion,
    title: input.title.trim(),
    summary: input.summary.trim(),
    content: safeContent,
    change_reason: input.changeReason.trim() || "Atualização de conteúdo",
    review_status: "in_review",
    author_id: ctx.user.id,
  });

  const { error } = await supabase
    .from("knowledge_articles")
    .update({
      title: input.title.trim(),
      summary: input.summary.trim(),
      content: safeContent,
      current_version: nextVersion,
      status: "in_review",
    })
    .eq("id", art.id)
    .eq("organization_id", orgId);

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "KB_ARTICLE_NEW_VERSION",
    entityType: "knowledge_article",
    entityId: art.id,
    description: `Artigo ${art.article_number} atualizado para versão v${nextVersion}.`,
  });

  revalidatePath("/knowledge");
  revalidatePath(`/knowledge/${art.id}`);
  return { ok: true as const, version: nextVersion };
}

export async function transitionArticleStatusAction(input: {
  articleId: string;
  action: KnowledgeReviewAction;
  comments?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }

  const role = ctx.activeOrganization.role;
  if (
    (input.action === "approved" ||
      input.action === "rejected" ||
      input.action === "changes_requested") &&
    !hasPermission(role, "knowledge:review")
  ) {
    return { ok: false as const, error: "Sem permissão para revisar/aprovar artigos." };
  }
  if (
    (input.action === "published" || input.action === "archived") &&
    !hasPermission(role, "knowledge:publish")
  ) {
    return { ok: false as const, error: "Sem permissão para publicar/arquivar artigos." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: art } = await supabase
    .from("knowledge_articles")
    .select("id, status, current_version, article_number")
    .eq("id", input.articleId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!art) return { ok: false as const, error: "Artigo não encontrado." };

  if (input.action === "published" && art.status !== "approved") {
    return {
      ok: false as const,
      error: "O artigo precisa estar Aprovado antes de ser publicado.",
    };
  }

  const now = new Date();
  const nextReview = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);
  const expiresAt = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

  const statusMap: Record<KnowledgeReviewAction, KnowledgeArticleStatus> = {
    submitted: "in_review",
    approved: "approved",
    rejected: "rejected",
    changes_requested: "draft",
    published: "published",
    archived: "archived",
  };
  const nextStatus = statusMap[input.action];

  const updateData: Database["public"]["Tables"]["knowledge_articles"]["Update"] = {
    status: nextStatus,
  };
  if (input.action === "approved") {
    updateData.reviewer_id = ctx.user.id;
    updateData.approver_id = ctx.user.id;
    updateData.last_reviewed_at = now.toISOString();
  }
  if (input.action === "published") {
    updateData.published_at = now.toISOString();
    updateData.last_reviewed_at = now.toISOString();
    updateData.next_review_at = nextReview.toISOString();
    updateData.expires_at = expiresAt.toISOString();
  }

  const { error } = await supabase
    .from("knowledge_articles")
    .update(updateData)
    .eq("id", art.id)
    .eq("organization_id", orgId);

  if (error) return { ok: false as const, error: error.message };

  await supabase.from("knowledge_reviews").insert({
    organization_id: orgId,
    article_id: art.id,
    version_number: art.current_version,
    action: input.action,
    comments: input.comments?.trim() || null,
    actor_id: ctx.user.id,
  });

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: `KB_ARTICLE_${input.action.toUpperCase()}`,
    entityType: "knowledge_article",
    entityId: art.id,
    description: `Artigo ${art.article_number}: ação ${input.action} -> ${nextStatus}.`,
  });

  revalidatePath("/knowledge");
  revalidatePath(`/knowledge/${art.id}`);
  return { ok: true as const };
}

export async function toggleArticleFavoriteAction(articleId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: existing } = await supabase
    .from("knowledge_favorites")
    .select("id")
    .eq("organization_id", orgId)
    .eq("article_id", articleId)
    .eq("user_id", ctx.user.id)
    .maybeSingle();

  if (existing) {
    await supabase.from("knowledge_favorites").delete().eq("id", existing.id);
  } else {
    await supabase.from("knowledge_favorites").insert({
      organization_id: orgId,
      article_id: articleId,
      user_id: ctx.user.id,
    });
  }

  revalidatePath("/knowledge");
  revalidatePath(`/knowledge/${articleId}`);
  return { ok: true as const, favorited: !existing };
}

export async function submitArticleFeedbackAction(input: {
  articleId: string;
  versionNumber: number;
  isHelpful: boolean;
  comment?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("knowledge_feedback").upsert(
    {
      organization_id: orgId,
      article_id: input.articleId,
      version_number: input.versionNumber,
      user_id: ctx.user.id,
      is_helpful: input.isHelpful,
      comment: input.comment?.trim() || null,
    },
    { onConflict: "organization_id,article_id,version_number,user_id" }
  );

  if (error) return { ok: false as const, error: error.message };

  const { data: allFb } = await supabase
    .from("knowledge_feedback")
    .select("is_helpful")
    .eq("article_id", input.articleId)
    .eq("organization_id", orgId);

  const helpfulCount = (allFb ?? []).filter((f) => f.is_helpful).length;
  const notHelpfulCount = (allFb ?? []).filter((f) => !f.is_helpful).length;

  await supabase
    .from("knowledge_articles")
    .update({ helpful_count: helpfulCount, not_helpful_count: notHelpfulCount })
    .eq("id", input.articleId)
    .eq("organization_id", orgId);

  revalidatePath("/knowledge");
  revalidatePath(`/knowledge/${input.articleId}`);
  return { ok: true as const };
}

export async function recordArticleViewAction(articleId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) return;

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  await supabase.from("knowledge_views").insert({
    organization_id: orgId,
    article_id: articleId,
    user_id: ctx.user.id,
  });

  const { data: art } = await supabase
    .from("knowledge_articles")
    .select("views_count")
    .eq("id", articleId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (art) {
    await supabase
      .from("knowledge_articles")
      .update({ views_count: (art.views_count ?? 0) + 1 })
      .eq("id", articleId)
      .eq("organization_id", orgId);
  }
}

export async function linkKnowledgeEntityAction(input: {
  articleId: string;
  entityType: KnowledgeRelationEntityType;
  entityId: string;
  notes?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "knowledge:write")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("knowledge_relationships").insert({
    organization_id: ctx.activeOrganization.id,
    article_id: input.articleId,
    entity_type: input.entityType,
    entity_id: input.entityId,
    notes: input.notes?.trim() || null,
    created_by: ctx.user.id,
  });

  if (error) return { ok: false as const, error: error.message };

  revalidatePath(`/knowledge/${input.articleId}`);
  return { ok: true as const };
}

export async function createKnowledgeCategoryAction(input: {
  name: string;
  parentId?: string;
  reviewPeriodDays: number;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "knowledge:manage_categories")) {
    return { ok: false as const, error: "Sem permissão para gerenciar categorias." };
  }

  const name = input.name.trim();
  if (!name) return { ok: false as const, error: "Informe o nome da categoria." };

  const slug = `${name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")}_${Date.now().toString(36).slice(-3)}`;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("knowledge_categories").insert({
    organization_id: ctx.activeOrganization.id,
    parent_id: input.parentId || null,
    slug,
    name,
    review_period_days: Math.max(30, input.reviewPeriodDays || 180),
    is_active: true,
    sort_order: 200,
  });

  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/knowledge");
  return { ok: true as const };
}
