import { HelpArticleItem, HelpCategoryItem, HelpSearchResult } from "./types";

const PT_STOPWORDS = new Set([
  "a",
  "o",
  "as",
  "os",
  "um",
  "uma",
  "uns",
  "umas",
  "de",
  "do",
  "da",
  "dos",
  "das",
  "em",
  "no",
  "na",
  "nos",
  "nas",
  "por",
  "para",
  "com",
  "sem",
  "sobre",
  "entre",
  "e",
  "ou",
  "que",
  "qual",
  "quais",
  "como",
  "faco",
  "fazer",
  "posso",
  "devo",
  "consigo",
  "meu",
  "minha",
  "meus",
  "minhas",
  "seu",
  "sua",
  "seus",
  "suas",
  "se",
  "nao",
  "sim",
  "esta",
  "este",
  "isto",
  "isso",
  "ele",
  "ela",
  "eles",
  "elas",
  "ser",
  "ter",
  "estar",
  "ver",
  "saber",
  "usar",
  "utilizar",
]);

export function normalizeHelpText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenizeHelpQuery(query: string): string[] {
  const normalized = normalizeHelpText(query);
  if (!normalized) return [];
  const allTokens = normalized.split(" ").filter((t) => t.length >= 2);
  const meaningful = allTokens.filter((t) => !PT_STOPWORDS.has(t));
  return meaningful.length > 0 ? meaningful : allTokens;
}

export function searchHelpArticles(
  query: string,
  articles: HelpArticleItem[],
  categories: HelpCategoryItem[],
  limit = 30
): HelpSearchResult[] {
  const normalizedQuery = normalizeHelpText(query);
  if (!normalizedQuery) return [];

  const tokens = tokenizeHelpQuery(query);
  const categoryMap = new Map(categories.map((c) => [c.slug, c]));

  const results: HelpSearchResult[] = [];

  for (const article of articles) {
    const category = categoryMap.get(article.categorySlug);
    const categoryName = category?.name ?? article.categorySlug;

    const titleNorm = normalizeHelpText(article.title);
    const quickNorm = normalizeHelpText(article.quickAnswer);
    const purposeNorm = normalizeHelpText(article.purpose);
    const whenNorm = normalizeHelpText(article.whenToUse);
    const stepsNorm = normalizeHelpText(article.steps.join(" "));
    const issuesNorm = normalizeHelpText(
      article.commonIssues.map((i) => `${i.problem} ${i.solution}`).join(" ")
    );
    const keywordsNorm = normalizeHelpText(article.keywords.join(" "));
    const categoryNorm = normalizeHelpText(
      `${categoryName} ${category?.description ?? ""}`
    );

    let score = 0;
    let matchedIn = "Conteúdo";

    if (titleNorm.includes(normalizedQuery)) {
      score += 120;
      matchedIn = "Título";
    }
    if (keywordsNorm.includes(normalizedQuery)) {
      score += 80;
      if (matchedIn === "Conteúdo") matchedIn = "Palavras-chave";
    }
    if (quickNorm.includes(normalizedQuery)) {
      score += 60;
      if (matchedIn === "Conteúdo") matchedIn = "Resposta rápida";
    }
    if (categoryNorm.includes(normalizedQuery)) {
      score += 45;
      if (matchedIn === "Conteúdo") matchedIn = "Categoria";
    }

    let tokenHits = 0;
    for (const token of tokens) {
      let hitThisToken = false;
      if (titleNorm.includes(token)) {
        score += 30;
        hitThisToken = true;
        if (matchedIn === "Conteúdo") matchedIn = "Título";
      }
      if (keywordsNorm.includes(token)) {
        score += 24;
        hitThisToken = true;
        if (matchedIn === "Conteúdo") matchedIn = "Palavras-chave";
      }
      if (quickNorm.includes(token)) {
        score += 16;
        hitThisToken = true;
      }
      if (categoryNorm.includes(token)) {
        score += 14;
        hitThisToken = true;
      }
      if (purposeNorm.includes(token) || whenNorm.includes(token)) {
        score += 10;
        hitThisToken = true;
      }
      if (stepsNorm.includes(token) || issuesNorm.includes(token)) {
        score += 8;
        hitThisToken = true;
      }
      if (hitThisToken) {
        tokenHits += 1;
      }
    }

    // Bonus when all meaningful tokens appear somewhere in the article
    if (tokens.length > 1 && tokenHits === tokens.length) {
      score += 35;
    }

    if (score > 0 && tokenHits > 0) {
      results.push({
        article,
        categoryName,
        score,
        matchedIn,
      });
    }
  }

  return results
    .sort((a, b) => b.score - a.score || a.article.sortOrder - b.article.sortOrder)
    .slice(0, limit);
}
