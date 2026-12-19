import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { OrganizationRole } from "@/types/database";
import { BUILTIN_HELP_ARTICLES, BUILTIN_HELP_CATEGORIES } from "./catalog";
import {
  HelpArticleItem,
  HelpArticleScope,
  HelpArticleStatus,
  HelpCategoryItem,
  HelpCommonIssue,
  HelpFeedbackSummary,
} from "./types";

const INTERNAL_STAFF_ROLES: OrganizationRole[] = [
  "owner",
  "admin",
  "manager",
  "technician",
  "analyst",
];

const ADMIN_ROLES: OrganizationRole[] = ["owner", "admin", "manager"];

export function canManageOrgHelp(role: OrganizationRole): boolean {
  return (
    ADMIN_ROLES.includes(role) ||
    hasPermission(role, "knowledge:publish") ||
    hasPermission(role, "org:update")
  );
}

function parseSteps(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

function parseCommonIssues(raw: unknown): HelpCommonIssue[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (item && typeof item === "object") {
        const record = item as Record<string, unknown>;
        const problem = typeof record.problem === "string" ? record.problem.trim() : "";
        const solution = typeof record.solution === "string" ? record.solution.trim() : "";
        if (problem && solution) {
          return { problem, solution };
        }
      }
      return null;
    })
    .filter((x): x is HelpCommonIssue => x !== null);
}

export async function getHelpCenterData(
  ctx: AuthenticatedContext,
  options?: { includeDraftsForAdmin?: boolean }
) {
  const orgId = ctx.activeOrganization?.id ?? null;
  const role: OrganizationRole = ctx.activeOrganization?.role ?? "viewer";
  const isOrgAdmin = orgId ? canManageOrgHelp(role) : false;
  const isPlatformOwner = ctx.user.isPlatformOwner;
  const includeDrafts = Boolean(options?.includeDraftsForAdmin && (isOrgAdmin || isPlatformOwner));

  const supabase = await createSupabaseServerClient();

  let dbCategories: HelpCategoryItem[] = [];
  let dbArticles: HelpArticleItem[] = [];
  const feedbackTotals = new Map<string, { helpful: number; notHelpful: number }>();
  const userVotes = new Map<string, boolean>();

  try {
    const catQuery = orgId
      ? supabase
          .from("help_categories")
          .select("*")
          .or(`organization_id.is.null,organization_id.eq.${orgId}`)
          .order("sort_order", { ascending: true })
      : supabase
          .from("help_categories")
          .select("*")
          .is("organization_id", null)
          .order("sort_order", { ascending: true });

    const artQuery = orgId
      ? supabase
          .from("help_articles")
          .select("*")
          .or(`organization_id.is.null,organization_id.eq.${orgId}`)
          .order("sort_order", { ascending: true })
      : supabase
          .from("help_articles")
          .select("*")
          .is("organization_id", null)
          .order("sort_order", { ascending: true });

    const fbQuery = orgId
      ? supabase
          .from("help_article_feedback")
          .select("article_slug, user_id, is_helpful")
          .eq("organization_id", orgId)
      : null;

    const [{ data: catRows, error: catErr }, { data: artRows, error: artErr }, fbRes] =
      await Promise.all([catQuery, artQuery, fbQuery ?? Promise.resolve({ data: null, error: null })]);

    if (!catErr && catRows) {
      dbCategories = catRows.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        description: row.description,
        icon: row.icon,
        sortOrder: row.sort_order,
        organizationId: row.organization_id,
        isActive: row.is_active,
        source: "database",
      }));
    }

    if (!artErr && artRows) {
      dbArticles = artRows.map((row) => ({
        id: row.id,
        slug: row.slug,
        categorySlug: row.category_slug,
        title: row.title,
        quickAnswer: row.quick_answer,
        purpose: row.purpose,
        whenToUse: row.when_to_use,
        prerequisites: row.prerequisites,
        steps: parseSteps(row.steps),
        howToVerify: row.how_to_verify,
        commonIssues: parseCommonIssues(row.common_issues),
        importantTip: row.important_tip,
        keywords: row.keywords ?? [],
        relatedSlugs: row.related_slugs ?? [],
        scope: row.scope as HelpArticleScope,
        status: row.status as HelpArticleStatus,
        sortOrder: row.sort_order,
        organizationId: row.organization_id,
        helpfulCount: row.helpful_count,
        notHelpfulCount: row.not_helpful_count,
        source: "database",
        updatedAt: row.updated_at,
      }));
    }

    if (!fbRes.error && fbRes.data) {
      for (const fb of fbRes.data) {
        const curr = feedbackTotals.get(fb.article_slug) ?? { helpful: 0, notHelpful: 0 };
        if (fb.is_helpful) curr.helpful += 1;
        else curr.notHelpful += 1;
        feedbackTotals.set(fb.article_slug, curr);
        if (fb.user_id === ctx.user.id) {
          userVotes.set(fb.article_slug, fb.is_helpful);
        }
      }
    }
  } catch {
    // Fallback silencioso para o catálogo embutido caso a migration 0027 ainda não tenha sido aplicada
  }

  // Merge categories: DB overrides builtin with same slug
  const categoryMap = new Map<string, HelpCategoryItem>();
  for (const cat of BUILTIN_HELP_CATEGORIES) {
    categoryMap.set(cat.slug, cat);
  }
  for (const cat of dbCategories) {
    if (cat.isActive || includeDrafts) {
      categoryMap.set(cat.slug, cat);
    } else {
      categoryMap.delete(cat.slug);
    }
  }

  const categories = Array.from(categoryMap.values()).sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "pt-BR")
  );

  // Merge articles: DB overrides builtin with same slug
  const articleMap = new Map<string, HelpArticleItem>();
  for (const art of BUILTIN_HELP_ARTICLES) {
    articleMap.set(art.slug, art);
  }
  for (const art of dbArticles) {
    articleMap.set(art.slug, art);
  }

  const visibleArticles = Array.from(articleMap.values())
    .filter((art) => {
      if (art.organizationId === null) {
        if (art.status === "published") return true;
        return includeDrafts && isPlatformOwner;
      }

      if (art.organizationId !== orgId) return false;

      if (art.status === "published") {
        if (art.scope === "org_public") return true;
        if (art.scope === "org_internal") {
          return INTERNAL_STAFF_ROLES.includes(role);
        }
      }
      return includeDrafts && isOrgAdmin;
    })
    .map((art) => {
      const fb = feedbackTotals.get(art.slug);
      return {
        ...art,
        helpfulCount: fb ? fb.helpful : art.helpfulCount,
        notHelpfulCount: fb ? fb.notHelpful : art.notHelpfulCount,
        userVote: userVotes.has(art.slug) ? userVotes.get(art.slug) : null,
      };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title, "pt-BR"));

  return {
    categories,
    articles: visibleArticles,
    canAdminOrgHelp: isOrgAdmin,
    canAdminGlobalHelp: isPlatformOwner,
  };
}

export async function getHelpArticleBySlug(
  ctx: AuthenticatedContext,
  slug: string
) {
  const data = await getHelpCenterData(ctx);
  const article = data.articles.find((a) => a.slug === slug) ?? null;
  if (!article) return null;

  const category =
    data.categories.find((c) => c.slug === article.categorySlug) ?? null;

  const bySlug = new Map(data.articles.map((a) => [a.slug, a]));
  const explicitRelated: HelpArticleItem[] = [];
  for (const s of article.relatedSlugs) {
    const found = bySlug.get(s);
    if (found && found.slug !== article.slug) {
      explicitRelated.push(found);
    }
  }

  const sameCategoryFallback = data.articles.filter(
    (a) =>
      a.categorySlug === article.categorySlug &&
      a.slug !== article.slug &&
      !explicitRelated.some((r) => r.slug === a.slug)
  );

  const relatedArticles = [...explicitRelated, ...sameCategoryFallback].slice(0, 5);

  return {
    article,
    category,
    relatedArticles,
    categories: data.categories,
    canAdminHelp: data.canAdminOrgHelp || data.canAdminGlobalHelp,
  };
}

export async function getHelpAdminData(ctx: AuthenticatedContext) {
  const orgId = ctx.activeOrganization?.id ?? null;
  const data = await getHelpCenterData(ctx, { includeDraftsForAdmin: true });
  const supabase = await createSupabaseServerClient();

  const feedbackSummaries: HelpFeedbackSummary[] = [];

  if (orgId) {
    try {
      const { data: fbRows } = await supabase
        .from("help_article_feedback")
        .select("article_slug, is_helpful, comment, created_at")
        .eq("organization_id", orgId)
        .order("created_at", { ascending: false });

      if (fbRows && fbRows.length > 0) {
        const grouped = new Map<
          string,
          {
            helpful: number;
            notHelpful: number;
            comments: Array<{ isHelpful: boolean; comment: string; createdAt: string }>;
          }
        >();

        for (const row of fbRows) {
          const entry = grouped.get(row.article_slug) ?? {
            helpful: 0,
            notHelpful: 0,
            comments: [],
          };
          if (row.is_helpful) entry.helpful += 1;
          else entry.notHelpful += 1;
          if (row.comment) {
            entry.comments.push({
              isHelpful: row.is_helpful,
              comment: row.comment,
              createdAt: row.created_at,
            });
          }
          grouped.set(row.article_slug, entry);
        }

        const articleBySlug = new Map(data.articles.map((a) => [a.slug, a]));
        for (const [slug, stats] of grouped.entries()) {
          const art = articleBySlug.get(slug);
          const total = stats.helpful + stats.notHelpful;
          feedbackSummaries.push({
            articleSlug: slug,
            title: art?.title ?? slug,
            categorySlug: art?.categorySlug ?? "primeiros-passos",
            helpfulCount: stats.helpful,
            notHelpfulCount: stats.notHelpful,
            satisfactionRate: total > 0 ? Math.round((stats.helpful / total) * 100) : 0,
            recentComments: stats.comments.slice(0, 5),
          });
        }

        feedbackSummaries.sort(
          (a, b) => b.notHelpfulCount - a.notHelpfulCount || a.satisfactionRate - b.satisfactionRate
        );
      }
    } catch {
      // Ignora caso tabela ainda não exista
    }
  }

  return {
    ...data,
    feedbackSummaries,
  };
}
