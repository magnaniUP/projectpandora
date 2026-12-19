"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit";
import { sanitizeArticleContent } from "@/modules/knowledge/sanitizer";
import { canManageOrgHelp } from "./queries";
import { HelpArticleScope, HelpArticleStatus, HelpCommonIssue } from "./types";

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function submitHelpFeedbackAction(input: {
  articleSlug: string;
  articleId?: string | null;
  isHelpful: boolean;
  comment?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }

  const slug = input.articleSlug.trim();
  if (!slug) {
    return { ok: false as const, error: "Artigo inválido." };
  }

  const orgId = ctx.activeOrganization.id;
  const cleanComment = input.comment ? sanitizeArticleContent(input.comment).slice(0, 500) : null;
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("help_article_feedback").upsert(
    {
      article_slug: slug,
      article_id: input.articleId ?? null,
      organization_id: orgId,
      user_id: ctx.user.id,
      is_helpful: input.isHelpful,
      comment: cleanComment || null,
    },
    { onConflict: "article_slug,organization_id,user_id" }
  );

  if (error) {
    return {
      ok: false as const,
      error: "Não foi possível registrar sua avaliação no momento.",
    };
  }

  revalidatePath("/help");
  revalidatePath(`/help/${slug}`);
  revalidatePath("/help/admin");
  return { ok: true as const };
}

export async function upsertHelpCategoryAction(input: {
  id?: string;
  slug?: string;
  name: string;
  description: string;
  icon: string;
  sortOrder?: number;
  isGlobal?: boolean;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }

  const isGlobal = Boolean(input.isGlobal);
  if (isGlobal && !ctx.user.isPlatformOwner) {
    return {
      ok: false as const,
      error: "Apenas o Platform Owner pode gerenciar categorias globais.",
    };
  }
  if (!isGlobal && !canManageOrgHelp(ctx.activeOrganization.role)) {
    return {
      ok: false as const,
      error: "Sem permissão para gerenciar categorias da Central de Ajuda.",
    };
  }

  const name = sanitizeArticleContent(input.name);
  const description = sanitizeArticleContent(input.description);
  const slug = slugify(input.slug?.trim() || name);
  if (!name || !slug) {
    return { ok: false as const, error: "Informe o nome da categoria." };
  }

  const orgId = isGlobal ? null : ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  if (input.id) {
    const { data: existing } = await supabase
      .from("help_categories")
      .select("id, organization_id")
      .eq("id", input.id)
      .maybeSingle();

    if (!existing) {
      return { ok: false as const, error: "Categoria não encontrada." };
    }
    if (existing.organization_id !== orgId) {
      return { ok: false as const, error: "Operação não permitida para esta organização." };
    }

    const { error } = await supabase
      .from("help_categories")
      .update({
        name,
        description,
        icon: input.icon.trim() || "HelpCircle",
        sort_order: input.sortOrder ?? 100,
      })
      .eq("id", input.id);

    if (error) {
      return { ok: false as const, error: error.message };
    }
  } else {
    const { error } = await supabase.from("help_categories").insert({
      organization_id: orgId,
      slug,
      name,
      description,
      icon: input.icon.trim() || "HelpCircle",
      sort_order: input.sortOrder ?? 100,
      is_active: true,
    });

    if (error) {
      return { ok: false as const, error: error.message };
    }
  }

  await recordAuditLog({
    organizationId: ctx.activeOrganization.id,
    userId: ctx.user.id,
    action: input.id ? "HELP_CATEGORY_UPDATED" : "HELP_CATEGORY_CREATED",
    entityType: "help_category",
    description: `Categoria da Central de Ajuda "${name}" (${isGlobal ? "Global" : "Organização"}) salva.`,
  });

  revalidatePath("/help");
  revalidatePath("/help/admin");
  return { ok: true as const };
}

export async function upsertHelpArticleAction(input: {
  id?: string;
  slug?: string;
  categorySlug: string;
  title: string;
  quickAnswer: string;
  purpose: string;
  whenToUse: string;
  prerequisites: string;
  steps: string[];
  howToVerify: string;
  commonIssues: HelpCommonIssue[];
  importantTip: string;
  keywords: string;
  scope: HelpArticleScope;
  status: HelpArticleStatus;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }

  const isGlobal = input.scope === "global_public";
  if (isGlobal && !ctx.user.isPlatformOwner) {
    return {
      ok: false as const,
      error: "Apenas o Platform Owner pode criar ou editar artigos globais da plataforma.",
    };
  }
  if (!isGlobal && !canManageOrgHelp(ctx.activeOrganization.role)) {
    return {
      ok: false as const,
      error: "Sem permissão para criar ou editar artigos da Central de Ajuda.",
    };
  }

  const title = sanitizeArticleContent(input.title);
  const quickAnswer = sanitizeArticleContent(input.quickAnswer);
  if (!title || !quickAnswer || !input.categorySlug.trim()) {
    return {
      ok: false as const,
      error: "Informe categoria, título e resposta rápida.",
    };
  }

  const slug = slugify(input.slug?.trim() || title);
  if (!slug) {
    return { ok: false as const, error: "Não foi possível gerar identificador válido." };
  }

  const steps = input.steps
    .map((s) => sanitizeArticleContent(s))
    .filter(Boolean);
  const commonIssues = input.commonIssues
    .map((i) => ({
      problem: sanitizeArticleContent(i.problem),
      solution: sanitizeArticleContent(i.solution),
    }))
    .filter((i) => i.problem && i.solution);

  const keywords = input.keywords
    .split(",")
    .map((k) => sanitizeArticleContent(k).toLowerCase())
    .filter(Boolean);

  const orgId = isGlobal ? null : ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const updatePayload = {
    category_slug: input.categorySlug.trim(),
    title,
    quick_answer: quickAnswer,
    purpose: sanitizeArticleContent(input.purpose),
    when_to_use: sanitizeArticleContent(input.whenToUse),
    prerequisites: sanitizeArticleContent(input.prerequisites),
    steps,
    how_to_verify: sanitizeArticleContent(input.howToVerify),
    common_issues: commonIssues,
    important_tip: sanitizeArticleContent(input.importantTip),
    keywords,
    scope: input.scope,
    status: input.status,
  };

  if (input.id) {
    const { data: existing } = await supabase
      .from("help_articles")
      .select("id, organization_id")
      .eq("id", input.id)
      .maybeSingle();

    if (!existing) {
      return { ok: false as const, error: "Artigo não encontrado." };
    }
    if (existing.organization_id !== orgId) {
      return {
        ok: false as const,
        error: "Você não tem permissão para editar um artigo de outra organização.",
      };
    }

    const { error } = await supabase
      .from("help_articles")
      .update(updatePayload)
      .eq("id", input.id);

    if (error) {
      return { ok: false as const, error: error.message };
    }
  } else {
    const { error } = await supabase.from("help_articles").insert({
      ...updatePayload,
      organization_id: orgId,
      slug,
      author_id: ctx.user.id,
    });
    if (error) {
      return { ok: false as const, error: error.message };
    }
  }

  await recordAuditLog({
    organizationId: ctx.activeOrganization.id,
    userId: ctx.user.id,
    action: input.id ? "HELP_ARTICLE_UPDATED" : "HELP_ARTICLE_CREATED",
    entityType: "help_article",
    description: `Artigo da Central de Ajuda "${title}" (${input.scope}, ${input.status}) salvo.`,
  });

  revalidatePath("/help");
  revalidatePath(`/help/${slug}`);
  revalidatePath("/help/admin");
  return { ok: true as const, slug };
}

export async function transitionHelpArticleStatusAction(input: {
  id: string;
  status: HelpArticleStatus;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("help_articles")
    .select("id, organization_id, title, slug")
    .eq("id", input.id)
    .maybeSingle();

  if (!existing) {
    return { ok: false as const, error: "Artigo não encontrado." };
  }

  if (existing.organization_id === null) {
    if (!ctx.user.isPlatformOwner) {
      return { ok: false as const, error: "Apenas o Platform Owner pode alterar artigos globais." };
    }
  } else if (
    existing.organization_id !== ctx.activeOrganization.id ||
    !canManageOrgHelp(ctx.activeOrganization.role)
  ) {
    return { ok: false as const, error: "Sem permissão para alterar este artigo." };
  }

  const { error } = await supabase
    .from("help_articles")
    .update({ status: input.status })
    .eq("id", input.id);

  if (error) {
    return { ok: false as const, error: error.message };
  }

  await recordAuditLog({
    organizationId: ctx.activeOrganization.id,
    userId: ctx.user.id,
    action: "HELP_ARTICLE_STATUS_CHANGED",
    entityType: "help_article",
    entityId: existing.id,
    description: `Status do artigo "${existing.title}" alterado para "${input.status}".`,
  });

  revalidatePath("/help");
  revalidatePath(`/help/${existing.slug}`);
  revalidatePath("/help/admin");
  return { ok: true as const };
}

export async function deleteHelpArticleAction(id: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("help_articles")
    .select("id, organization_id, title, slug")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return { ok: false as const, error: "Artigo não encontrado." };
  }

  if (existing.organization_id === null) {
    if (!ctx.user.isPlatformOwner) {
      return { ok: false as const, error: "Apenas o Platform Owner pode excluir artigos globais." };
    }
  } else if (
    existing.organization_id !== ctx.activeOrganization.id ||
    !canManageOrgHelp(ctx.activeOrganization.role)
  ) {
    return { ok: false as const, error: "Sem permissão para excluir este artigo." };
  }

  const { error } = await supabase.from("help_articles").delete().eq("id", id);
  if (error) {
    return { ok: false as const, error: error.message };
  }

  await recordAuditLog({
    organizationId: ctx.activeOrganization.id,
    userId: ctx.user.id,
    action: "HELP_ARTICLE_DELETED",
    entityType: "help_article",
    entityId: existing.id,
    description: `Artigo da Central de Ajuda "${existing.title}" excluído.`,
  });

  revalidatePath("/help");
  revalidatePath("/help/admin");
  return { ok: true as const };
}
