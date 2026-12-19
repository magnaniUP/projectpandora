export type HelpArticleScope = "global_public" | "org_public" | "org_internal";
export type HelpArticleStatus = "draft" | "published" | "archived";

export interface HelpCommonIssue {
  problem: string;
  solution: string;
}

export interface HelpCategoryItem {
  id?: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
  organizationId: string | null;
  isActive: boolean;
  source: "builtin" | "database";
}

export interface HelpArticleItem {
  id?: string;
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
  relatedSlugs: string[];
  scope: HelpArticleScope;
  status: HelpArticleStatus;
  sortOrder: number;
  organizationId: string | null;
  helpfulCount: number;
  notHelpfulCount: number;
  userVote?: boolean | null;
  source: "builtin" | "database";
  updatedAt?: string;
}

export interface HelpSearchResult {
  article: HelpArticleItem;
  categoryName: string;
  score: number;
  matchedIn: string;
}

export interface HelpFeedbackSummary {
  articleSlug: string;
  title: string;
  categorySlug: string;
  helpfulCount: number;
  notHelpfulCount: number;
  satisfactionRate: number;
  recentComments: Array<{
    isHelpful: boolean;
    comment: string;
    createdAt: string;
  }>;
}
