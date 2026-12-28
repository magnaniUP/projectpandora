import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/agents/rate-limit";
import { recordSecurityEvent } from "@/lib/audit";
import {
  getPlatformSetupStatus,
  isSetupSecretConfigured,
  validateOwnerPassword,
  verifyPlatformSetupSecret,
} from "@/lib/auth/platform-setup";
import type { Database } from "@/types/database";

let setupInFlight = false;

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rl = checkRateLimit(`platform_setup:${clientIp}`, 5, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error:
          "Muitas tentativas de inicialização em sequência. Aguarde alguns minutos.",
      },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  if (!isSetupSecretConfigured()) {
    return NextResponse.json(
      {
        error:
          "Inicialização bloqueada: configure a variável PLATFORM_SETUP_SECRET (mínimo 16 caracteres) no ambiente do servidor.",
      },
      { status: 503 }
    );
  }

  if (setupInFlight) {
    return NextResponse.json(
      {
        error:
          "Já existe uma solicitação de inicialização em processamento. Aguarde.",
      },
      { status: 409 }
    );
  }

  let body: {
    fullName?: unknown;
    email?: unknown;
    password?: unknown;
    confirmPassword?: unknown;
    setupSecret?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Payload JSON inválido." }, { status: 400 });
  }

  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword =
    typeof body.confirmPassword === "string" ? body.confirmPassword : "";
  const setupSecret =
    typeof body.setupSecret === "string" ? body.setupSecret : "";

  if (!fullName || fullName.length < 3) {
    return NextResponse.json(
      { error: "Informe o nome completo do proprietário (mínimo 3 caracteres)." },
      { status: 400 }
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Informe um endereço de e-mail válido." },
      { status: 400 }
    );
  }

  const passCheck = validateOwnerPassword(password);
  if (!passCheck.ok) {
    return NextResponse.json({ error: passCheck.error }, { status: 400 });
  }

  if (password !== confirmPassword) {
    return NextResponse.json(
      { error: "A confirmação de senha não confere." },
      { status: 400 }
    );
  }

  setupInFlight = true;
  const admin = createSupabaseAdminClient();

  try {
    const status = await getPlatformSetupStatus();
    if (status.initialized) {
      await recordSecurityEvent({
        action: "SEC_SETUP_BLOCKED",
        entityType: "platform_settings",
        entityId: "global",
        description: "Tentativa de acesso ao cadastro inicial após a plataforma já estar inicializada.",
        severity: "medium",
        category: "platform_owner",
        result: "blocked",
        source: `api/setup:${clientIp}`,
      });
      return NextResponse.json(
        {
          error:
            "A plataforma já foi inicializada e possui um Platform Owner cadastrado.",
        },
        { status: 409 }
      );
    }

    if (!verifyPlatformSetupSecret(setupSecret)) {
      await recordSecurityEvent({
        action: "SEC_SETUP_INVALID_SECRET",
        entityType: "platform_settings",
        entityId: "global",
        description: "Tentativa de inicialização da plataforma com código inválido.",
        severity: "high",
        category: "platform_owner",
        result: "denied",
        source: `api/setup:${clientIp}`,
      });
      return NextResponse.json(
        { error: "Código de inicialização da plataforma inválido." },
        { status: 403 }
      );
    }

    // Utiliza o fluxo padrão do Supabase Auth (respeitando confirmação de e-mail se exigida)
    const cookieStore = await cookies();
    const cookiesToApply: Array<{
      name: string;
      value: string;
      options?: Record<string, unknown>;
    }> = [];

    const authClient = createServerClient<Database>(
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
            });
          },
        },
      }
    );

    const requireEmailConfirm = process.env.SETUP_REQUIRE_EMAIL_CONFIRM === "true";
    let userId: string | null = null;
    let hasSession = false;

    if (requireEmailConfirm) {
      const { data: signUpData, error: signUpErr } = await authClient.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
        },
      });

      if (signUpErr || !signUpData.user) {
        return NextResponse.json(
          {
            error:
              signUpErr?.message ||
              "Não foi possível criar o usuário no Supabase Auth.",
          },
          { status: 400 }
        );
      }

      if (
        Array.isArray(signUpData.user.identities) &&
        signUpData.user.identities.length === 0
      ) {
        return NextResponse.json(
          {
            error:
              "Este e-mail já está cadastrado na autenticação. Utilize outro e-mail ou recupere sua senha.",
          },
          { status: 409 }
        );
      }

      userId = signUpData.user.id;
      hasSession = Boolean(signUpData.session);
    } else {
      const { data: createdData, error: createErr } =
        await admin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name: fullName },
        });

      if (createErr || !createdData.user) {
        const already =
          createErr?.message?.toLowerCase().includes("already") ||
          createErr?.message?.toLowerCase().includes("registered");
        return NextResponse.json(
          {
            error: already
              ? "Este e-mail já está cadastrado na autenticação. Utilize outro e-mail."
              : createErr?.message ||
                "Não foi possível criar o usuário no Supabase Auth.",
          },
          { status: already ? 409 : 400 }
        );
      }

      userId = createdData.user.id;
    }

    // Garante registro de perfil e vínculo exclusivo em platform_owners (sem organização)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const adminUntyped = admin as unknown as { from: (table: string) => any };
    await adminUntyped.from("profiles").upsert(
      {
        id: userId,
        email,
        full_name: fullName,
        status: "active",
      },
      { onConflict: "id" }
    );

    const { error: ownerErr } = await adminUntyped
      .from("platform_owners")
      .upsert(
        {
          user_id: userId,
          is_active: true,
          notes: "Platform Owner inicializado via /api/setup",
        },
        { onConflict: "user_id" }
      );

    const claimed = !ownerErr;
    if (!claimed) {
      await admin.auth.admin.deleteUser(userId).catch(() => {});
      return NextResponse.json(
        {
          error:
            "A plataforma já foi inicializada por outra solicitação simultânea.",
        },
        { status: 409 }
      );
    }

    await adminUntyped.from("platform_settings").upsert(
      {
        id: "global",
        initialized_at: new Date().toISOString(),
        initialized_by: userId,
      },
      { onConflict: "id" }
    );

    await adminUntyped.from("audit_logs").insert({
      actor_user_id: userId,
      actor_type: "platform_owner",
      action: "PLATFORM_INITIALIZED",
      module: "platform_settings",
      resource_id: "global",
      new_values: { email, requiresEmailConfirmation: requireEmailConfirm && !hasSession },
    });

    if (!requireEmailConfirm) {
      const { data: signInData } = await authClient.auth.signInWithPassword({
        email,
        password,
      });
      hasSession = Boolean(signInData?.session);
    }

    const requiresEmailConfirmation = requireEmailConfirm && !hasSession;
    const response = NextResponse.json({
      ok: true,
      requiresEmailConfirmation,
      redirectTo: requiresEmailConfirmation ? "/login" : "/dashboard",
      message: requiresEmailConfirmation
        ? "Platform Owner cadastrado. Confirme seu e-mail antes de acessar o painel."
        : "Platform Owner cadastrado e autenticado com sucesso.",
    });

    for (const c of cookiesToApply) {
      response.cookies.set(c.name, c.value, c.options);
    }

    return response;
  } finally {
    setupInFlight = false;
  }
}
