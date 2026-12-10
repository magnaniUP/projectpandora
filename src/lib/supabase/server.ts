import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { env, getServerEnv } from "@/lib/env";
import { Database } from "@/types/database";

class NoopWebSocket {}

const node18RealtimeFallback =
  typeof globalThis.WebSocket === "undefined"
    ? { transport: NoopWebSocket as unknown as typeof WebSocket }
    : undefined;

/**
 * Cria o cliente Supabase para Server Components, Route Handlers e Server Actions,
 * mantendo a sessão via cookies HTTP sem expor chaves privadas.
 */
export async function createSupabaseServerClient() {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    throw new Error(
      "Variáveis públicas do Supabase não configuradas (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY)."
    );
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
    ...(node18RealtimeFallback ? { realtime: node18RealtimeFallback } : {}),
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Ignorado quando chamado a partir de um Server Component somente leitura.
          // A atualização dos cookies será tratada pelo middleware em etapas futuras.
        }
      },
    },
  });
}

/**
 * Cliente administrativo exclusivo do servidor (ignora RLS).
 * Usar apenas em rotinas confiáveis de backend. Nunca importar no frontend.
 */
export function createSupabaseAdminClient() {
  const serverEnv = getServerEnv();

  if (!serverEnv.supabaseUrl || !serverEnv.supabaseServiceRoleKey) {
    throw new Error(
      "Credenciais administrativas do Supabase não configuradas (SUPABASE_SERVICE_ROLE_KEY)."
    );
  }

  return createClient<Database>(
    serverEnv.supabaseUrl,
    serverEnv.supabaseServiceRoleKey,
    {
      ...(node18RealtimeFallback ? { realtime: node18RealtimeFallback } : {}),
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
