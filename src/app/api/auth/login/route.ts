import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/agents/rate-limit";
import { recordSecurityEvent } from "@/lib/audit";
import type { Database } from "@/types/database";

function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("email not confirmed")) {
    return "Seu endereço de e-mail ainda não foi confirmado. Verifique sua caixa de entrada e clique no link de confirmação.";
  }
  if (lower.includes("invalid login credentials")) {
    return "E-mail ou senha incorretos. Verifique seus dados e tente novamente.";
  }
  if (lower.includes("too many requests")) {
    return "Muitas tentativas seguidas. Aguarde alguns instantes antes de tentar novamente.";
  }
  return "Não foi possível entrar no momento. Verifique suas credenciais e tente novamente.";
}

function sanitizeRedirect(raw: unknown): string {
  if (
    typeof raw === "string" &&
    raw.startsWith("/") &&
    !raw.startsWith("//") &&
    !raw.startsWith("/login")
  ) {
    return raw;
  }
  return "/dashboard";
}

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rl = checkRateLimit(`auth_login:${clientIp}`, 20, 60 * 1000);
  if (!rl.allowed) {
    await recordSecurityEvent({
      action: "SEC_AUTH_RATE_LIMITED",
      entityType: "auth",
      description: "Limite de tentativas de login atingido (proteção contra brute force).",
      severity: "high",
      category: "auth",
      result: "blocked",
      source: `api/auth/login:${clientIp}`,
    });
    return NextResponse.json(
      { error: "Muitas tentativas seguidas. Aguarde alguns instantes." },
      { status: 429 }
    );
  }

  let body: { email?: unknown; password?: unknown; redirectTo?: unknown };
  try {
    body = (await request.json()) as {
      email?: unknown;
      password?: unknown;
      redirectTo?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Payload inválido." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const redirectTo = sanitizeRedirect(body.redirectTo);

  if (!email || !password) {
    return NextResponse.json(
      { error: "Informe seu e-mail corporativo e senha." },
      { status: 400 }
    );
  }

  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    return NextResponse.json(
      { error: "Configuração do Supabase ausente no servidor." },
      { status: 500 }
    );
  }

  const cookieStore = await cookies();
  const cookiesToApply: Array<{
    name: string;
    value: string;
    options?: Record<string, unknown>;
  }> = [];

  const supabase = createServerClient<Database>(
    env.supabaseUrl,
    env.supabaseAnonKey,
    {
      ...(typeof globalThis.WebSocket === "undefined"
        ? {
            realtime: {
              transport: class NoopWebSocket {} as unknown as typeof WebSocket,
            },
          }
        : {}),
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookiesToApply.push({
              name,
              value,
              options: options as Record<string, unknown> | undefined,
            });
            try {
              cookieStore.set(name, value, options);
            } catch {
              // Em Route Handlers os cookies também serão gravados no NextResponse
            }
          });
        },
      },
    }
  );

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.session) {
    await recordSecurityEvent({
      action: "SEC_AUTH_LOGIN_FAILED",
      entityType: "auth",
      description: "Tentativa de autenticação recusada pelo Supabase Auth.",
      severity: "low",
      category: "auth",
      result: "denied",
      source: `api/auth/login:${clientIp}`,
    });
    return NextResponse.json(
      { error: mapAuthError(error?.message ?? "invalid login credentials") },
      { status: 401 }
    );
  }

  const response = NextResponse.json({
    ok: true,
    redirectTo,
  });

  for (const c of cookiesToApply) {
    response.cookies.set(c.name, c.value, c.options);
  }

  return response;
}
