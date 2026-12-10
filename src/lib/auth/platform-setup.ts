import crypto from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export interface PlatformSetupStatus {
  initialized: boolean;
  secretConfigured: boolean;
  initializedAt: string | null;
}

export function isSetupSecretConfigured(): boolean {
  const secret = process.env.PLATFORM_SETUP_SECRET?.trim() ?? "";
  return secret.length >= 16;
}

export function verifyPlatformSetupSecret(provided: string): boolean {
  const expected = process.env.PLATFORM_SETUP_SECRET?.trim() ?? "";
  const candidate = provided.trim();
  if (expected.length < 16 || !candidate) {
    return false;
  }
  const hExpected = crypto.createHash("sha256").update(expected, "utf8").digest();
  const hCandidate = crypto.createHash("sha256").update(candidate, "utf8").digest();
  return crypto.timingSafeEqual(hExpected, hCandidate);
}

export function validateOwnerPassword(password: string): {
  ok: boolean;
  error?: string;
} {
  if (password.length < 8) {
    return { ok: false, error: "A senha deve ter no mínimo 8 caracteres." };
  }
  if (!/[A-Z]/.test(password)) {
    return { ok: false, error: "A senha deve conter ao menos uma letra maiúscula." };
  }
  if (!/[a-z]/.test(password)) {
    return { ok: false, error: "A senha deve conter ao menos uma letra minúscula." };
  }
  if (!/[0-9]/.test(password)) {
    return { ok: false, error: "A senha deve conter ao menos um número." };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return { ok: false, error: "A senha deve conter ao menos um caractere especial." };
  }
  return { ok: true };
}

export async function getPlatformSetupStatus(): Promise<PlatformSetupStatus> {
  const secretConfigured = isSetupSecretConfigured();
  const admin = createSupabaseAdminClient();

  let initialized = false;
  let initializedAt: string | null = null;

  const { data: ownerByGlobalRole, error: roleErr } = await admin
    .from("profiles")
    .select("id")
    .eq("global_role", "platform_owner")
    .limit(1)
    .maybeSingle();

  if (!roleErr && ownerByGlobalRole) {
    initialized = true;
  }

  const { data: platSettings, error: platErr } = await admin
    .from("platform_settings")
    .select("initialized_at")
    .eq("id", "global")
    .maybeSingle();

  if (!platErr && platSettings?.initialized_at) {
    initialized = true;
    initializedAt = platSettings.initialized_at;
  }

  return {
    initialized,
    secretConfigured,
    initializedAt,
  };
}
