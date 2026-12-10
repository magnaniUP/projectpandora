import { validateWebhookUrl } from "@/lib/settings/security";

export type ExternalSourceReliability =
  | "official_security_advisory"
  | "official_lifecycle"
  | "official_documentation"
  | "secondary_reference";

export interface ExternalResearchSource {
  title: string;
  domain: string;
  url: string;
  publishedAt: string | null;
  queriedAt: string;
  excerpt: string;
  reliability: ExternalSourceReliability;
}

export interface ExternalResearchResult {
  ok: boolean;
  query: string;
  queriedAt: string;
  sources: ExternalResearchSource[];
  warnings: string[];
  error?: string;
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchJsonSafe(
  url: string,
  init?: RequestInit,
  timeoutMs = 7000
): Promise<{ ok: boolean; status: number; data: unknown }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      ...init,
      redirect: "manual",
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) {
      return { ok: false, status: resp.status, data: null };
    }
    const data = await resp.json().catch(() => null);
    return { ok: true, status: resp.status, data };
  } catch {
    clearTimeout(timer);
    return { ok: false, status: 0, data: null };
  }
}

async function queryEndOfLifeApi(
  productSlug: string,
  queriedAt: string
): Promise<ExternalResearchSource[]> {
  const cleanSlug = productSlug
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 50);
  if (!cleanSlug) return [];

  const res = await fetchJsonSafe(
    `https://endoflife.date/api/${encodeURIComponent(cleanSlug)}.json`
  );
  if (!res.ok || !Array.isArray(res.data) || res.data.length === 0) return [];

  const topCycles = (res.data as Array<Record<string, unknown>>).slice(0, 5);
  const summaryLines = topCycles.map((c) => {
    const cycle = String(c.cycle ?? "?");
    const lts = c.lts ? ` (LTS: ${c.lts})` : "";
    const eol = c.eol ? `EOL: ${c.eol}` : "EOL: ativo";
    const latest = c.latest ? `Última: ${c.latest}` : "";
    return `Ciclo ${cycle}${lts} — ${latest}, ${eol}`;
  });

  return [
    {
      title: `Ciclo de Vida e Suporte: ${cleanSlug} (endoflife.date)`,
      domain: "endoflife.date",
      url: `https://endoflife.date/${encodeURIComponent(cleanSlug)}`,
      publishedAt: String(topCycles[0]?.releaseDate ?? "") || null,
      queriedAt,
      excerpt: summaryLines.join(" | ").slice(0, 800),
      reliability: "official_lifecycle",
    },
  ];
}

async function queryOsvVulnerabilities(
  packageName: string,
  ecosystem?: string | null,
  queriedAt = new Date().toISOString()
): Promise<ExternalResearchSource[]> {
  const cleanName = packageName.trim().slice(0, 80);
  if (!cleanName) return [];

  const body: Record<string, unknown> = {
    package: {
      name: cleanName,
      ...(ecosystem ? { ecosystem } : {}),
    },
  };

  const res = await fetchJsonSafe("https://api.osv.dev/v1/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok || !res.data || typeof res.data !== "object") return [];
  const vulns = (res.data as { vulns?: Array<Record<string, unknown>> }).vulns;
  if (!Array.isArray(vulns) || vulns.length === 0) return [];

  return vulns.slice(0, 4).map((v) => {
    const id = String(v.id ?? "OSV");
    const summary = String(v.summary ?? v.details ?? "Aviso de vulnerabilidade").slice(0, 350);
    const published = typeof v.published === "string" ? v.published : null;
    return {
      title: `OSV Security Advisory: ${id}`,
      domain: "osv.dev",
      url: `https://osv.dev/vulnerability/${encodeURIComponent(id)}`,
      publishedAt: published,
      queriedAt,
      excerpt: summary,
      reliability: "official_security_advisory",
    };
  });
}

async function queryWikipediaReference(
  query: string,
  queriedAt: string
): Promise<ExternalResearchSource[]> {
  const url = `https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    query.slice(0, 120)
  )}&srlimit=3&utf8=1&format=json`;
  const res = await fetchJsonSafe(url);
  if (!res.ok || !res.data || typeof res.data !== "object") return [];

  const search = (
    res.data as { query?: { search?: Array<{ title?: string; snippet?: string; timestamp?: string }> } }
  ).query?.search;
  if (!Array.isArray(search)) return [];

  return search.slice(0, 3).map((item) => {
    const title = String(item.title ?? "Referência");
    return {
      title,
      domain: "pt.wikipedia.org",
      url: `https://pt.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`,
      publishedAt: item.timestamp ?? null,
      queriedAt,
      excerpt: stripHtml(String(item.snippet ?? "")).slice(0, 400),
      reliability: "secondary_reference",
    };
  });
}

export async function fetchOfficialDocumentationUrl(
  rawUrl: string
): Promise<{ ok: true; source: ExternalResearchSource } | { ok: false; error: string }> {
  const urlCheck = validateWebhookUrl(rawUrl);
  if (!urlCheck.ok) {
    return { ok: false, error: urlCheck.error };
  }

  const queriedAt = new Date().toISOString();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const resp = await fetch(urlCheck.url, {
      method: "GET",
      redirect: "manual",
      headers: {
        "User-Agent": "EnterpriseCMDB-Research/1.0",
        Accept: "text/html,application/json,text/plain",
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (resp.status >= 300 && resp.status < 400) {
      return {
        ok: false,
        error: "Redirecionamento bloqueado por política de segurança de URLs externas.",
      };
    }

    if (!resp.ok) {
      return { ok: false, error: `Fonte externa retornou HTTP ${resp.status}.` };
    }

    const ctype = (resp.headers.get("content-type") ?? "").toLowerCase();
    if (
      !ctype.includes("text/html") &&
      !ctype.includes("text/plain") &&
      !ctype.includes("application/json")
    ) {
      return { ok: false, error: `Formato não suportado (${ctype || "desconhecido"}).` };
    }

    const rawText = (await resp.text()).slice(0, 32768);
    const titleMatch = rawText.match(/<title[^>]*>([^<]+)<\/title>/i);
    const parsedUrl = new URL(urlCheck.url);

    return {
      ok: true,
      source: {
        title: titleMatch?.[1]?.trim() || parsedUrl.hostname,
        domain: parsedUrl.hostname,
        url: urlCheck.url,
        publishedAt: resp.headers.get("last-modified") || null,
        queriedAt,
        excerpt: stripHtml(rawText).slice(0, 900),
        reliability: "official_documentation",
      },
    };
  } catch (err) {
    clearTimeout(timer);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Falha ao consultar URL externa.",
    };
  }
}

export async function runExternalResearch(input: {
  query: string;
  productLifecycleSlug?: string | null;
  vulnerabilityPackage?: string | null;
  vulnerabilityEcosystem?: string | null;
  officialUrl?: string | null;
}): Promise<ExternalResearchResult> {
  const queriedAt = new Date().toISOString();
  const sources: ExternalResearchSource[] = [];
  const warnings: string[] = [];

  if (input.officialUrl) {
    const docRes = await fetchOfficialDocumentationUrl(input.officialUrl);
    if (docRes.ok) {
      sources.push(docRes.source);
    } else {
      warnings.push(`URL oficial indisponível/bloqueada: ${docRes.error}`);
    }
  }

  const tasks: Array<Promise<ExternalResearchSource[]>> = [];
  if (input.productLifecycleSlug) {
    tasks.push(queryEndOfLifeApi(input.productLifecycleSlug, queriedAt));
  }
  if (input.vulnerabilityPackage) {
    tasks.push(
      queryOsvVulnerabilities(
        input.vulnerabilityPackage,
        input.vulnerabilityEcosystem,
        queriedAt
      )
    );
  }
  if (sources.length === 0 && !input.productLifecycleSlug && !input.vulnerabilityPackage) {
    tasks.push(queryWikipediaReference(input.query, queriedAt));
  }

  const settled = await Promise.all(tasks);
  for (const list of settled) {
    sources.push(...list);
  }

  if (sources.length === 0) {
    warnings.push(
      "Nenhuma evidência externa verificável foi encontrada para os parâmetros informados."
    );
  }

  return {
    ok: true,
    query: input.query,
    queriedAt,
    sources: sources.slice(0, 8),
    warnings,
  };
}
