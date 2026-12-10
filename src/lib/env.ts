/**
 * Configuração e validação centralizada de variáveis de ambiente.
 *
 * Regras de segurança:
 * - Apenas variáveis prefixadas com NEXT_PUBLIC_ podem ser expostas ao cliente.
 * - Chaves privadas (ex.: SUPABASE_SERVICE_ROLE_KEY) são acessadas exclusivamente no servidor.
 */

export interface PublicEnv {
  appUrl: string;
  appName: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export interface ServerEnv extends PublicEnv {
  supabaseServiceRoleKey: string;
  nodeEnv: "development" | "production" | "test";
}

function readOptionalEnv(value: string | undefined, fallback = ""): string {
  return value?.trim() || fallback;
}

export const env: PublicEnv = {
  appUrl: readOptionalEnv(process.env.NEXT_PUBLIC_APP_URL),
  appName: readOptionalEnv(process.env.NEXT_PUBLIC_APP_NAME, "Enterprise CMDB"),
  supabaseUrl: readOptionalEnv(process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: readOptionalEnv(
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ),
};

export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error(
      "getServerEnv() não pode ser executado no navegador. Utilize apenas `env` para variáveis públicas."
    );
  }

  const rawNodeEnv = process.env.NODE_ENV;
  const nodeEnv: ServerEnv["nodeEnv"] =
    rawNodeEnv === "production" || rawNodeEnv === "test"
      ? rawNodeEnv
      : "development";

  return {
    ...env,
    supabaseServiceRoleKey: readOptionalEnv(process.env.SUPABASE_SERVICE_ROLE_KEY),
    nodeEnv,
  };
}

export interface EnvValidationResult {
  isConfiguredForIntegrations: boolean;
  missingPublicKeys: string[];
  missingServerKeys: string[];
}

export function normalizeAppUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  const parsed = new URL(trimmed);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("NEXT_PUBLIC_APP_URL deve utilizar protocolo http:// ou https://.");
  }
  return `${parsed.protocol}//${parsed.host}`;
}

function isLocalHostname(urlStr: string): boolean {
  try {
    const host = new URL(urlStr).hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return false;
  }
}

/**
 * Resolve a URL pública da aplicação de forma centralizada para servidor e navegador.
 * Em produção (NODE_ENV === "production"), exige NEXT_PUBLIC_APP_URL válida e proíbe localhost.
 */
export function tryGetPublicAppUrl():
  | { ok: true; url: string }
  | { ok: false; error: string } {
  const isProd = process.env.NODE_ENV === "production";
  const configured = env.appUrl;

  if (configured) {
    try {
      const normalized = normalizeAppUrl(configured);
      if (isProd && isLocalHostname(normalized)) {
        return {
          ok: false,
          error:
            "Configuração inválida: NEXT_PUBLIC_APP_URL não pode apontar para localhost em produção.",
        };
      }
      return { ok: true, url: normalized };
    } catch {
      return {
        ok: false,
        error: "Configuração inválida: NEXT_PUBLIC_APP_URL deve ser uma URL HTTP/HTTPS válida.",
      };
    }
  }

  if (isProd) {
    return {
      ok: false,
      error:
        "NEXT_PUBLIC_APP_URL não configurada no ambiente de produção (ex.: https://projectpandora.vercel.app).",
    };
  }

  if (typeof window !== "undefined" && window.location?.origin) {
    return { ok: true, url: normalizeAppUrl(window.location.origin) };
  }

  return { ok: true, url: "http://localhost:3000" };
}

export function getPublicAppUrl(): string {
  const res = tryGetPublicAppUrl();
  if (!res.ok) {
    throw new Error(res.error);
  }
  return res.url;
}

export function buildAppUrl(path: string): string {
  const base = getPublicAppUrl();
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${cleanPath}`;
}

/**
 * Valida quais variáveis futuras ainda não foram preenchidas.
 * Não bloqueia a execução enquanto as integrações não estiverem ativas.
 */
export function validateFutureEnv(): EnvValidationResult {
  const missingPublicKeys: string[] = [];
  const missingServerKeys: string[] = [];

  if (!env.appUrl) missingPublicKeys.push("NEXT_PUBLIC_APP_URL");
  if (!env.supabaseUrl) missingPublicKeys.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!env.supabaseAnonKey) missingPublicKeys.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");

  if (typeof window === "undefined") {
    const server = getServerEnv();
    if (!server.supabaseServiceRoleKey) {
      missingServerKeys.push("SUPABASE_SERVICE_ROLE_KEY");
    }
  }

  return {
    isConfiguredForIntegrations:
      missingPublicKeys.length === 0 && missingServerKeys.length === 0,
    missingPublicKeys,
    missingServerKeys,
  };
}
