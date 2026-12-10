import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  KnowledgeAccessLevel,
  KnowledgeArticleStatus,
  KnowledgeArticleType,
  KnowledgeRelationEntityType,
  KnowledgeReviewAction,
  OrganizationRole,
} from "@/types/database";

export interface KnowledgeCategoryRow {
  id: string;
  organizationId: string | null;
  parentId: string | null;
  slug: string;
  name: string;
  reviewPeriodDays: number;
  isActive: boolean;
}

export interface KnowledgeArticleRow {
  id: string;
  articleNumber: string;
  title: string;
  summary: string;
  content: string;
  articleType: KnowledgeArticleType;
  categoryId: string | null;
  categoryName: string;
  subcategory: string | null;
  tags: string[];
  keywords: string[];
  targetAudience: string | null;
  accessLevel: KnowledgeAccessLevel;
  allowedRoles: string[];
  affectedService: string | null;
  ciId: string | null;
  assetId: string | null;
  softwareProductId: string | null;
  status: KnowledgeArticleStatus;
  effectiveStatus: KnowledgeArticleStatus;
  currentVersion: number;
  authorId: string | null;
  authorName: string;
  reviewerName: string | null;
  publishedAt: string | null;
  lastReviewedAt: string | null;
  nextReviewAt: string | null;
  expiresAt: string | null;
  isReviewDue: boolean;
  viewsCount: number;
  helpfulCount: number;
  notHelpfulCount: number;
  isFavorite: boolean;
  updatedAt: string;
}

export interface KnowledgeDashboardMetrics {
  total: number;
  draftCount: number;
  inReviewCount: number;
  pendingApprovalCount: number;
  publishedCount: number;
  archivedCount: number;
  expiredCount: number;
  dueForReviewCount: number;
  negativeFeedbackCount: number;
  byCategory: Array<{ name: string; count: number }>;
  byStatus: Array<{ key: KnowledgeArticleStatus; count: number }>;
  byType: Array<{ key: KnowledgeArticleType; count: number }>;
  topViewed: Array<{ id: string; articleNumber: string; title: string; viewsCount: number }>;
}

export async function listKnowledgeData(
  organizationId: string,
  userId: string,
  userRole: OrganizationRole
) {
  const supabase = await createSupabaseServerClient();

  const [
    { data: artRows },
    { data: catRows },
    { data: favRows },
    { data: profileRows },
  ] = await Promise.all([
    supabase
      .from("knowledge_articles")
      .select("*")
      .eq("organization_id", organizationId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("knowledge_categories")
      .select("*")
      .or(`organization_id.is.null,organization_id.eq.${organizationId}`)
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("knowledge_favorites")
      .select("article_id")
      .eq("organization_id", organizationId)
      .eq("user_id", userId),
    supabase.from("profiles").select("id, full_name, email"),
  ]);

  const profileMap = new Map(
    (profileRows ?? []).map((p) => [
      p.id,
      p.full_name || p.email.split("@")[0],
    ])
  );
  const favSet = new Set((favRows ?? []).map((f) => f.article_id));
  const now = Date.now();
  const in14Days = now + 14 * 24 * 60 * 60 * 1000;

  // Filtro server-side de visibilidade por access_level e allowed_roles
  const visibleRows = (artRows ?? []).filter((a) => {
    if (a.access_level === "org_public") {
      return a.status === "published" || userRole !== "viewer";
    }
    if (a.access_level === "internal_only") {
      return userRole !== "viewer";
    }
    if (a.access_level === "restricted_roles") {
      return (
        userRole === "owner" ||
        userRole === "admin" ||
        (a.allowed_roles ?? []).includes(userRole)
      );
    }
    return true;
  });

  const articles: KnowledgeArticleRow[] = visibleRows.map((a) => {
    const isExpired =
      a.expires_at &&
      new Date(a.expires_at).getTime() < now &&
      a.status === "published";
    const effectiveStatus: KnowledgeArticleStatus = isExpired
      ? "expired"
      : a.status;
    const isReviewDue = Boolean(
      a.next_review_at &&
        new Date(a.next_review_at).getTime() <= in14Days &&
        effectiveStatus === "published"
    );

    return {
      id: a.id,
      articleNumber: a.article_number,
      title: a.title,
      summary: a.summary,
      content: a.content,
      articleType: a.article_type,
      categoryId: a.category_id,
      categoryName: a.category_name,
      subcategory: a.subcategory,
      tags: a.tags ?? [],
      keywords: a.keywords ?? [],
      targetAudience: a.target_audience,
      accessLevel: a.access_level,
      allowedRoles: a.allowed_roles ?? [],
      affectedService: a.affected_service,
      ciId: a.ci_id,
      assetId: a.asset_id,
      softwareProductId: a.software_product_id,
      status: a.status,
      effectiveStatus,
      currentVersion: a.current_version,
      authorId: a.author_id,
      authorName: a.author_id
        ? profileMap.get(a.author_id) ?? "Autor"
        : "Sistema",
      reviewerName: a.reviewer_id
        ? profileMap.get(a.reviewer_id) ?? "Revisor"
        : null,
      publishedAt: a.published_at,
      lastReviewedAt: a.last_reviewed_at,
      nextReviewAt: a.next_review_at,
      expiresAt: a.expires_at,
      isReviewDue,
      viewsCount: a.views_count,
      helpfulCount: a.helpful_count,
      notHelpfulCount: a.not_helpful_count,
      isFavorite: favSet.has(a.id),
      updatedAt: a.updated_at,
    };
  });

  const catMap = new Map<string, number>();
  const statusMap = new Map<KnowledgeArticleStatus, number>();
  const typeMap = new Map<KnowledgeArticleType, number>();

  for (const art of articles) {
    catMap.set(art.categoryName, (catMap.get(art.categoryName) ?? 0) + 1);
    statusMap.set(
      art.effectiveStatus,
      (statusMap.get(art.effectiveStatus) ?? 0) + 1
    );
    typeMap.set(art.articleType, (typeMap.get(art.articleType) ?? 0) + 1);
  }

  const metrics: KnowledgeDashboardMetrics = {
    total: articles.length,
    draftCount: articles.filter((a) => a.effectiveStatus === "draft").length,
    inReviewCount: articles.filter((a) => a.effectiveStatus === "in_review")
      .length,
    pendingApprovalCount: articles.filter(
      (a) => a.effectiveStatus === "pending_approval"
    ).length,
    publishedCount: articles.filter((a) => a.effectiveStatus === "published")
      .length,
    archivedCount: articles.filter((a) => a.effectiveStatus === "archived")
      .length,
    expiredCount: articles.filter((a) => a.effectiveStatus === "expired").length,
    dueForReviewCount: articles.filter((a) => a.isReviewDue).length,
    negativeFeedbackCount: articles.filter(
      (a) => a.notHelpfulCount > a.helpfulCount && a.notHelpfulCount > 0
    ).length,
    byCategory: Array.from(catMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    byStatus: Array.from(statusMap.entries()).map(([key, count]) => ({
      key,
      count,
    })),
    byType: Array.from(typeMap.entries()).map(([key, count]) => ({
      key,
      count,
    })),
    topViewed: [...articles]
      .sort((a, b) => b.viewsCount - a.viewsCount)
      .slice(0, 5)
      .map((a) => ({
        id: a.id,
        articleNumber: a.articleNumber,
        title: a.title,
        viewsCount: a.viewsCount,
      })),
  };

  return {
    articles,
    categories: (catRows ?? []).map((c) => ({
      id: c.id,
      organizationId: c.organization_id,
      parentId: c.parent_id,
      slug: c.slug,
      name: c.name,
      reviewPeriodDays: c.review_period_days,
      isActive: c.is_active,
    })),
    metrics,
  };
}

export async function getKnowledgeArticleDetail(
  organizationId: string,
  articleId: string,
  userId: string,
  userRole: OrganizationRole
) {
  const listData = await listKnowledgeData(organizationId, userId, userRole);
  const article = listData.articles.find((a) => a.id === articleId);
  if (!article) return null;

  const supabase = await createSupabaseServerClient();

  const [
    { data: verRows },
    { data: revRows },
    { data: relRows },
    { data: fbRows },
    { data: profileRows },
  ] = await Promise.all([
    supabase
      .from("knowledge_article_versions")
      .select("*")
      .eq("article_id", articleId)
      .eq("organization_id", organizationId)
      .order("version_number", { ascending: false }),
    supabase
      .from("knowledge_reviews")
      .select("*")
      .eq("article_id", articleId)
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("knowledge_relationships")
      .select("*")
      .eq("article_id", articleId)
      .eq("organization_id", organizationId),
    supabase
      .from("knowledge_feedback")
      .select("*")
      .eq("article_id", articleId)
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name, email"),
  ]);

  const profileMap = new Map(
    (profileRows ?? []).map((p) => [
      p.id,
      p.full_name || p.email.split("@")[0],
    ])
  );

  return {
    article,
    versions: (verRows ?? []).map((v) => ({
      id: v.id,
      versionNumber: v.version_number,
      title: v.title,
      summary: v.summary,
      content: v.content,
      changeReason: v.change_reason,
      reviewStatus: v.review_status,
      authorName: v.author_id
        ? profileMap.get(v.author_id) ?? "Autor"
        : "Sistema",
      createdAt: v.created_at,
    })),
    reviews: (revRows ?? []).map((r) => ({
      id: r.id,
      versionNumber: r.version_number,
      action: r.action as KnowledgeReviewAction,
      comments: r.comments,
      actorName: r.actor_id
        ? profileMap.get(r.actor_id) ?? "Revisor"
        : "Sistema",
      createdAt: r.created_at,
    })),
    relationships: (relRows ?? []).map((r) => ({
      id: r.id,
      entityType: r.entity_type as KnowledgeRelationEntityType,
      entityId: r.entity_id,
      notes: r.notes,
    })),
    feedbacks: (fbRows ?? []).map((f) => ({
      id: f.id,
      versionNumber: f.version_number,
      isHelpful: f.is_helpful,
      comment: f.comment,
      userName: profileMap.get(f.user_id) ?? "Usuário",
      createdAt: f.created_at,
    })),
  };
}
