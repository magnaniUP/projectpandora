"use client";

import { createBrowserClient } from "@supabase/ssr";
import { env } from "@/lib/env";
import { Database } from "@/types/database";

/**
 * Cria o cliente Supabase para uso no navegador (Client Components).
 * Utiliza exclusivamente variáveis públicas (NEXT_PUBLIC_*).
 */
export function createSupabaseBrowserClient() {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    throw new Error(
      "Variáveis públicas do Supabase não configuradas (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY)."
    );
  }

  return createBrowserClient<Database>(env.supabaseUrl, env.supabaseAnonKey);
}
