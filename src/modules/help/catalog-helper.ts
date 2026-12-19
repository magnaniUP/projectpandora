import { HelpArticleItem, HelpCommonIssue } from "./types";

export interface ArticleSeed {
  slug: string;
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
  keywords: string[];
  relatedSlugs?: string[];
  sortOrder: number;
}

export function makeHelpArticle(seed: ArticleSeed): HelpArticleItem {
  return {
    slug: seed.slug,
    categorySlug: seed.categorySlug,
    title: seed.title,
    quickAnswer: seed.quickAnswer,
    purpose: seed.purpose,
    whenToUse: seed.whenToUse,
    prerequisites: seed.prerequisites,
    steps: seed.steps,
    howToVerify: seed.howToVerify,
    commonIssues: seed.commonIssues,
    importantTip: seed.importantTip,
    keywords: seed.keywords,
    relatedSlugs: seed.relatedSlugs ?? [],
    scope: "global_public",
    status: "published",
    sortOrder: seed.sortOrder,
    organizationId: null,
    helpfulCount: 0,
    notHelpfulCount: 0,
    source: "builtin",
  };
}
