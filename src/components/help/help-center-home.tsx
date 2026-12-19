"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  HelpCircle,
  LifeBuoy,
  Search,
  Settings2,
  Sparkles,
  X,
} from "lucide-react";
import { searchHelpArticles } from "@/modules/help/search";
import { HelpArticleItem, HelpCategoryItem } from "@/modules/help/types";
import { HelpCategoryIcon } from "./help-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const SUGGESTED_QUERIES = [
  "Como convidar um usuário?",
  "Como cadastrar um computador?",
  "Como registrar um incidente?",
  "Como ativar o agente?",
  "Como gerar um relatório?",
  "Como recuperar minha senha?",
];

const FEATURED_SLUGS = [
  "como-convidar-uma-pessoa-tutorial",
  "tutorial-computador-sem-internet-abrir-incidente",
  "o-que-e-a-cmdb",
  "o-que-e-o-assistente-de-ia",
];

interface HelpCenterHomeProps {
  categories: HelpCategoryItem[];
  articles: HelpArticleItem[];
  canAdminHelp: boolean;
  organizationName: string;
}

export function HelpCenterHome({
  categories,
  articles,
  canAdminHelp,
  organizationName,
}: HelpCenterHomeProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedCategorySlug = searchParams.get("categoria");

  const [query, setQuery] = useState("");
  const trimmedQuery = query.trim();

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.slug, c])),
    [categories]
  );

  const countByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const art of articles) {
      counts.set(art.categorySlug, (counts.get(art.categorySlug) ?? 0) + 1);
    }
    return counts;
  }, [articles]);

  const searchResults = useMemo(() => {
    if (!trimmedQuery) return [];
    return searchHelpArticles(trimmedQuery, articles, categories, 30);
  }, [trimmedQuery, articles, categories]);

  const selectedCategory = selectedCategorySlug
    ? categoryMap.get(selectedCategorySlug) ?? null
    : null;

  const categoryArticles = useMemo(() => {
    if (!selectedCategory) return [];
    return articles.filter((a) => a.categorySlug === selectedCategory.slug);
  }, [articles, selectedCategory]);

  const featuredArticles = useMemo(() => {
    const bySlug = new Map(articles.map((a) => [a.slug, a]));
    return FEATURED_SLUGS.map((s) => bySlug.get(s)).filter(
      (a): a is HelpArticleItem => Boolean(a)
    );
  }, [articles]);

  function handleSelectCategory(slug: string | null) {
    setQuery("");
    if (slug) {
      router.push(`/help?categoria=${encodeURIComponent(slug)}`);
    } else {
      router.push("/help");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner + Search */}
      <section
        aria-label="Pesquisa na Central de Ajuda"
        className="rounded-2xl border border-[#BBDEFB] bg-gradient-to-r from-[#2196F3] to-[#1976D2] p-6 sm:p-8 text-white shadow-[0_6px_24px_rgba(33,150,243,0.18)]"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Central de Ajuda • {organizationName}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Central de Ajuda
            </h1>
            <p className="text-sm sm:text-base text-[#E3F2FD]">
              Encontre respostas, aprenda a utilizar o Pandora Enterprise e tire suas dúvidas passo a passo.
            </p>
          </div>

          {canAdminHelp && (
            <Link href="/help/admin" className="shrink-0">
              <Button
                variant="outline"
                className="border-white/30 bg-white text-[#1976D2] hover:bg-[#E3F2FD] hover:border-white"
              >
                <Settings2 className="h-4 w-4" />
                Gerenciar artigos
              </Button>
            </Link>
          )}
        </div>

        {/* Highlighted Search Box */}
        <div className="mt-6 rounded-2xl bg-white p-4 sm:p-5 text-[#263445] shadow-md">
          <label
            htmlFor="help-search-input"
            className="block text-sm font-semibold text-[#263445] mb-2"
          >
            Como podemos ajudar você?
          </label>
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3.5 h-5 w-5 text-[#2196F3]"
              aria-hidden="true"
            />
            <input
              id="help-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Digite sua dúvida. Exemplo: Como enviar um convite para um novo usuário?"
              aria-label="Pesquisar na Central de Ajuda"
              className="h-12 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-11 pr-24 text-sm text-[#263445] placeholder:text-[#8291A5] focus:border-[#2196F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2196F3]/20 transition-all"
            />
            {trimmedQuery && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 inline-flex items-center gap-1 rounded-lg bg-[#E3F2FD] px-2.5 py-1.5 text-xs font-semibold text-[#1976D2] hover:bg-[#BBDEFB] transition-colors cursor-pointer"
                aria-label="Limpar pesquisa"
              >
                <X className="h-3.5 w-3.5" />
                Limpar
              </button>
            )}
          </div>

          {/* Quick Search Chips */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-[#8291A5] mr-1">
              Dúvidas comuns:
            </span>
            {SUGGESTED_QUERIES.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => setQuery(suggestion)}
                className="rounded-full border border-[#E3EAF2] bg-[#F5F9FF] px-3 py-1 text-xs font-medium text-[#1976D2] hover:border-[#64B5F6] hover:bg-[#E3F2FD] transition-colors cursor-pointer"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Search Results View */}
      {trimmedQuery ? (
        <section aria-label="Resultados da pesquisa" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-[#263445]">
                Resultados para &ldquo;{trimmedQuery}&rdquo;
              </h2>
              <p className="text-xs text-[#8291A5]">
                {searchResults.length === 0
                  ? "Nenhum artigo encontrado para esta busca."
                  : `${searchResults.length} ${
                      searchResults.length === 1
                        ? "artigo encontrado"
                        : "artigos encontrados"
                    }`}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setQuery("")}>
              <X className="h-4 w-4" />
              Limpar pesquisa
            </Button>
          </div>

          {searchResults.length === 0 ? (
            <Card className="p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E3F2FD] text-[#2196F3]">
                <Search className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#263445]">
                Não encontramos uma resposta exata para a sua busca
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#8291A5]">
                Tente usar palavras mais simples (como &ldquo;convite&rdquo;, &ldquo;incidente&rdquo;, &ldquo;computador&rdquo; ou &ldquo;senha&rdquo;), navegue pelas categorias abaixo ou procure o administrador da sua organização.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Button variant="primary" size="sm" onClick={() => setQuery("")}>
                  Ver todas as categorias
                </Button>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {searchResults.map(({ article, categoryName }) => (
                <Link
                  key={article.slug}
                  href={`/help/${article.slug}`}
                  className="group block"
                >
                  <Card className="p-4 sm:p-5 transition-all hover:border-[#64B5F6] hover:shadow-md">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="primary">{categoryName}</Badge>
                          {article.organizationId && (
                            <Badge variant="info">Da organização</Badge>
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-[#263445] group-hover:text-[#1976D2] transition-colors">
                          {article.title}
                        </h3>
                        <p className="text-sm text-[#607286] line-clamp-2">
                          {article.quickAnswer}
                        </p>
                      </div>
                      <span className="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5F9FF] text-[#2196F3] group-hover:bg-[#E3F2FD]">
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </section>
      ) : selectedCategory ? (
        /* Category Detail View */
        <section aria-label={`Artigos da categoria ${selectedCategory.name}`} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleSelectCategory(null)}
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar para todas as categorias
            </Button>
            <Badge variant="primary">
              {categoryArticles.length}{" "}
              {categoryArticles.length === 1 ? "artigo disponível" : "artigos disponíveis"}
            </Badge>
          </div>

          <Card className="p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
                <HelpCategoryIcon name={selectedCategory.icon} className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#263445]">
                  {selectedCategory.name}
                </h2>
                <p className="mt-1 text-sm text-[#607286]">
                  {selectedCategory.description}
                </p>
              </div>
            </div>
          </Card>

          {categoryArticles.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[#8291A5]">
              Ainda não há artigos publicados nesta categoria.
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {categoryArticles.map((article, index) => (
                <Link
                  key={article.slug}
                  href={`/help/${article.slug}`}
                  className="group block"
                >
                  <Card className="p-4 sm:p-5 transition-all hover:border-[#64B5F6] hover:shadow-md">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E3F2FD] text-xs font-bold text-[#1976D2]">
                          {index + 1}
                        </span>
                        <div className="space-y-1 min-w-0">
                          <h3 className="text-sm sm:text-base font-semibold text-[#263445] group-hover:text-[#1976D2] transition-colors">
                            {article.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-[#607286] line-clamp-2">
                            {article.quickAnswer}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 shrink-0 text-[#8291A5] group-hover:text-[#2196F3]" />
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </section>
      ) : (
        /* Default Home: Featured Tutorials + All Categories Grid + Support Guidance */
        <>
          {/* Featured Tutorials */}
          {featuredArticles.length > 0 && (
            <section aria-label="Guias mais procurados" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-semibold text-[#263445]">
                  Guias e tutoriais em destaque
                </h2>
                <span className="text-xs text-[#8291A5]">
                  Passo a passo simples
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {featuredArticles.map((art) => {
                  const cat = categoryMap.get(art.categorySlug);
                  return (
                    <Link
                      key={art.slug}
                      href={`/help/${art.slug}`}
                      className="group block"
                    >
                      <Card className="h-full p-4 transition-all hover:border-[#64B5F6] hover:shadow-md">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1.5 min-w-0">
                            <Badge variant="primary">
                              {cat?.name ?? art.categorySlug}
                            </Badge>
                            <h3 className="text-sm font-semibold text-[#263445] group-hover:text-[#1976D2] transition-colors">
                              {art.title}
                            </h3>
                            <p className="text-xs text-[#607286] line-clamp-2">
                              {art.quickAnswer}
                            </p>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-[#2196F3] mt-1 transition-transform group-hover:translate-x-0.5" />
                        </div>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* Categories Grid */}
          <section aria-label="Categorias de ajuda por módulo" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-semibold text-[#263445]">
                Navegue por módulo ou assunto
              </h2>
              <span className="text-xs text-[#8291A5]">
                {categories.length} categorias • {articles.length} artigos
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((cat) => {
                const count = countByCategory.get(cat.slug) ?? 0;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => handleSelectCategory(cat.slug)}
                    className="group text-left cursor-pointer"
                  >
                    <Card className="h-full transition-all hover:border-[#64B5F6] hover:shadow-md">
                      <CardContent className="p-5 flex h-full flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2] group-hover:bg-[#2196F3] group-hover:text-white transition-colors">
                              <HelpCategoryIcon name={cat.icon} className="h-5 w-5" />
                            </div>
                            <Badge variant="neutral">
                              {count} {count === 1 ? "artigo" : "artigos"}
                            </Badge>
                          </div>
                          <div>
                            <h3 className="text-base font-semibold text-[#263445] group-hover:text-[#1976D2] transition-colors">
                              {cat.name}
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-[#607286]">
                              {cat.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 text-xs font-semibold text-[#1976D2]">
                          <span>Ver perguntas</span>
                          <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </div>
                      </CardContent>
                    </Card>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Support & Knowledge Base Guidance */}
          <section
            aria-label="Canais complementares de orientação"
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            <Card className="p-5">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-[#263445]">
                    Procurando manuais internos da sua empresa?
                  </h3>
                  <p className="text-xs leading-relaxed text-[#607286]">
                    Procedimentos internos criados pela sua própria equipe ficam na Base de Conhecimento da organização.
                  </p>
                  <Link
                    href="/knowledge"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1976D2] hover:underline pt-1"
                  >
                    Ir para Base de Conhecimento
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
                  <LifeBuoy className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-[#263445]">
                    Não conseguiu resolver sua dúvida?
                  </h3>
                  <p className="text-xs leading-relaxed text-[#607286]">
                    Se precisar de permissões, novo convite ou apoio técnico específico, procure o Administrador ou Proprietário da sua organização, ou registre um chamado em Incidentes.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <Link
                      href="/help/como-entrar-em-contato-com-administrador"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1976D2] hover:underline"
                    >
                      Como falar com o administrador
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href="/incidents"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1976D2] hover:underline"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Abrir Incidentes
                    </Link>
                  </div>
                </div>
              </div>
            </Card>
          </section>
        </>
      )}
    </div>
  );
}
