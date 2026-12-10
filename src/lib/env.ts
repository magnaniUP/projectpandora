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
