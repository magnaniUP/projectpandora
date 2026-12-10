import crypto from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { decryptSecret, encryptSecret } from "@/lib/settings/security";
import { hasPermission } from "@/lib/permissions";
import type { AiProviderId, AiUsageMetadata } from "@/lib/ai/types";
import type { OrganizationRole } from "@/types/database";

function getAiKeySeed(): Buffer {
  const seed =
    process.env.AI_CREDENTIALS_MASTER_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "ecmdb-ai-dev-fallback";
  return crypto.createHash("sha256").update(seed, "utf8").digest();
}

export function encryptAiCredential(rawKey: string): string {
  if (process.env.AI_CREDENTIALS_MASTER_KEY?.trim()) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", getAiKeySeed(), iv);
    const enc = Buffer.concat([cipher.update(rawKey, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `ai1:${iv.toString("hex")}:${tag.toString("hex")}:${enc.toString("hex")}`;
  }
  return `sec1:${encryptSecret(rawKey)}`;
}

export function decryptAiCredential(packed: string): string {
  if (packed.startsWith("ai1:")) {
    const [, ivHex, tagHex, encHex] = packed.split(":");
    if (!ivHex || !tagHex || !encHex) {
      throw new Error("Formato de credencial IA inválido.");
    }
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      getAiKeySeed(),
      Buffer.from(ivHex, "hex")
    );
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    return Buffer.concat([
      decipher.update(Buffer.from(encHex, "hex")),
      decipher.final(),
    ]).toString("utf8");
  }
  if (packed.startsWith("sec1:")) {
    return decryptSecret(packed.slice(5));
  }
  return decryptSecret(packed);
}

export async function resolveProviderCredential(
  organizationId: string,
  provider: AiProviderId
): Promise<{
  apiKey: string | null;
  source: "organization_db" | "global_db" | "env" | "none";
  prefix: string | null;
}> {
  const admin = createSupabaseAdminClient();

  const { data: orgCred } = await admin
    .from("ai_provider_credentials")
    .select("encrypted_api_key, key_prefix")
    .eq("organization_id", organizationId)
    .eq("provider", provider)
    .maybeSingle();

  if (orgCred) {
    return {
      apiKey: decryptAiCredential(orgCred.encrypted_api_key),
      source: "organization_db",
      prefix: orgCred.key_prefix,
    };
  }

  const { data: globalCred } = await admin
    .from("ai_provider_credentials")
    .select("encrypted_api_key, key_prefix")
    .is("organization_id", null)
    .eq("provider", provider)
    .maybeSingle();

  if (globalCred) {
    return {
      apiKey: decryptAiCredential(globalCred.encrypted_api_key),
      source: "global_db",
      prefix: globalCred.key_prefix,
    };
  }

  const envKey =
    provider === "gemini"
      ? process.env.GEMINI_API_KEY?.trim()
      : process.env.OPENAI_API_KEY?.trim();

  if (envKey) {
    return {
      apiKey: envKey,
      source: "env",
      prefix: `${envKey.slice(0, 8)}...`,
    };
  }

  return { apiKey: null, source: "none", prefix: null };
}

export async function checkUserAiAuthorization(
  organizationId: string,
  userId: string,
  role: OrganizationRole
): Promise<{
  authorized: boolean;
  canConfirmOperations: boolean;
  reason: string;
}> {
  if (hasPermission(role, "ai:use")) {
    return {
      authorized: true,
      canConfirmOperations: true,
      reason: "role_permission",
    };
  }

  if (role === "technician") {
    const admin = createSupabaseAdminClient();
    const { data: authRow } = await admin
      .from("ai_authorized_users")
      .select("can_use_assistant, can_confirm_operations")
      .eq("organization_id", organizationId)
      .eq("user_id", userId)
      .maybeSingle();

    if (authRow?.can_use_assistant) {
      return {
        authorized: true,
        canConfirmOperations: authRow.can_confirm_operations,
        reason: "explicit_technician_grant",
      };
    }
  }

  return {
    authorized: false,
    canConfirmOperations: false,
    reason: "Usuário não autorizado para acessar o Enterprise AI Assistant.",
  };
}

export async function calculateEstimatedCostUsd(
  provider: AiProviderId,
  model: string,
  usage: AiUsageMetadata
): Promise<number | null> {
  const admin = createSupabaseAdminClient();
  const { data: rates } = await admin
    .from("ai_pricing_rates")
    .select("model_pattern, input_cost_per_1m_usd, output_cost_per_1m_usd, cache_cost_per_1m_usd")
    .eq("provider", provider)
    .eq("is_active", true);

  const matched = (rates ?? []).find(
    (r) =>
      r.model_pattern === model ||
      model.startsWith(r.model_pattern.replace(/\*$/, ""))
  );

  if (
    !matched ||
    matched.input_cost_per_1m_usd === null ||
    matched.output_cost_per_1m_usd === null
  ) {
    return null;
  }

  const inputCost = (usage.inputTokens / 1_000_000) * Number(matched.input_cost_per_1m_usd);
  const outputCost = (usage.outputTokens / 1_000_000) * Number(matched.output_cost_per_1m_usd);
  const cacheCost =
    matched.cache_cost_per_1m_usd !== null
      ? (usage.cachedTokens / 1_000_000) * Number(matched.cache_cost_per_1m_usd)
      : 0;

  return Number((inputCost + outputCost + cacheCost).toFixed(6));
}

export async function reserveAndFinalizeAiUsage<T extends { ok: boolean }>(params: {
  organizationId: string;
  userId: string;
  requestId: string;
  provider: AiProviderId;
  model: string;
  operationType: string;
  estimatedTokens: number;
  run: () => Promise<
    T & {
      usage?: AiUsageMetadata;
      latencyMs?: number;
      code?: string;
    }
  >;
}) {
  const admin = createSupabaseAdminClient();
  const { data: reserveRows, error: reserveErr } = await admin.rpc(
    "reserve_ai_usage_quota",
    {
      p_org_id: params.organizationId,
      p_user_id: params.userId,
      p_request_id: params.requestId,
      p_provider: params.provider,
      p_model: params.model,
      p_operation_type: params.operationType,
      p_estimated_tokens: Math.max(1, params.estimatedTokens),
    }
  );

  const reservation = Array.isArray(reserveRows) ? reserveRows[0] : null;
  if (reserveErr || !reservation || !reservation.allowed) {
    const blockReason =
      reservation?.reason ?? reserveErr?.message ?? "Limite de consumo atingido.";
    await recordAiGovernanceAlert({
      organizationId: params.organizationId,
      alertType: "quota_reached",
      severity: "critical",
      title: "Limite ou concorrência de IA atingido",
      description: blockReason,
      provider: params.provider,
      model: params.model,
      metadata: {
        operationType: params.operationType,
        monthlyUsed: reservation?.monthly_used ?? null,
        monthlyLimit: reservation?.monthly_limit ?? null,
      },
    });
    return {
      ok: false as const,
      blocked: true,
      error: blockReason,
    };
  }

  const result = await params.run();
  if (!result.ok) {
    const errorCategory = classifyAiError(result.code);
    if (reservation.record_id) {
      await admin
        .from("ai_usage_records")
        .update({
          status: "failed",
          total_tokens: 0,
          latency_ms: result.latencyMs ?? null,
          error_code: `${errorCategory}:${result.code ?? "provider_error"}`,
        })
        .eq("id", reservation.record_id);
    }

    if (errorCategory === "auth_error") {
      await recordAiGovernanceAlert({
        organizationId: params.organizationId,
        alertType: "auth_error",
        severity: "critical",
        title: `Falha de autenticação no provedor ${params.provider}`,
        description: `Erro de credencial ou permissão ao chamar ${params.model}. Verifique e rotacione a chave.`,
        provider: params.provider,
        model: params.model,
      });
    } else {
      const { data: recentRows } = await admin
        .from("ai_usage_records")
        .select("status")
        .eq("organization_id", params.organizationId)
        .eq("provider", params.provider)
        .order("created_at", { ascending: false })
        .limit(3);
      if (
        recentRows &&
        recentRows.length >= 3 &&
        recentRows.every((r) => r.status === "failed")
      ) {
        await recordAiGovernanceAlert({
          organizationId: params.organizationId,
          alertType: "consecutive_failures",
          severity: "critical",
          title: `Falhas consecutivas no provedor ${params.provider}`,
          description: `3 ou mais falhas seguidas detectadas para ${params.provider} (${params.model}).`,
          provider: params.provider,
          model: params.model,
        });
      }
    }

    return { ok: false as const, blocked: false, result };
  }

  const usage: AiUsageMetadata = result.usage ?? {
    inputTokens: 0,
    outputTokens: 0,
    cachedTokens: 0,
    totalTokens: params.estimatedTokens,
    source: "internal_estimate",
  };
  const costUsd = await calculateEstimatedCostUsd(
    params.provider,
    params.model,
    usage
  );

  if (reservation.record_id) {
    await admin
      .from("ai_usage_records")
      .update({
        input_tokens: usage.inputTokens,
        output_tokens: usage.outputTokens,
        cached_tokens: usage.cachedTokens,
        total_tokens: usage.totalTokens,
        token_accounting_source: usage.source,
        estimated_cost_usd: costUsd,
        status: "completed",
        latency_ms: result.latencyMs ?? null,
      })
      .eq("id", reservation.record_id);
  }

  if (result.latencyMs && result.latencyMs >= 5000) {
    await recordAiGovernanceAlert({
      organizationId: params.organizationId,
      alertType: "high_latency",
      severity: "warning",
      title: `Latência elevada em ${params.provider} (${result.latencyMs} ms)`,
      description: `Resposta de ${params.model} levou ${result.latencyMs} ms (acima do limiar de 5.000 ms).`,
      provider: params.provider,
      model: params.model,
      metadata: { latencyMs: result.latencyMs },
    });
  }

  const monthlyUsedAfter = Number(reservation.monthly_used ?? 0) + usage.totalTokens;
  const monthlyLimit = Number(reservation.monthly_limit ?? 0);
  if (monthlyLimit > 0) {
    const { data: lim } = await admin
      .from("ai_usage_limits")
      .select("alert_threshold_percent")
      .eq("organization_id", params.organizationId)
      .maybeSingle();
    const threshold = lim?.alert_threshold_percent ?? 80;
    const pct = Math.round((monthlyUsedAfter / monthlyLimit) * 100);
    if (pct >= threshold) {
      await recordAiGovernanceAlert({
        organizationId: params.organizationId,
        alertType: "quota_near_limit",
        severity: pct >= 95 ? "critical" : "warning",
        title: `Consumo mensal em ${pct}% do limite`,
        description: `Uso acumulado estimado: ${monthlyUsedAfter.toLocaleString("pt-BR")} / ${monthlyLimit.toLocaleString("pt-BR")} tokens.`,
        provider: params.provider,
        model: params.model,
        metadata: { percent: pct, monthlyUsedAfter, monthlyLimit },
      });
    }
  }

  return { ok: true as const, result, costUsd };
}

export function classifyAiError(
  code?: string | null
):
  | "auth_error"
  | "quota_limit"
  | "communication_timeout"
  | "validation"
  | "external_provider"
  | "internal_gateway" {
  const c = (code ?? "").toLowerCase();
  if (c.includes("auth") || c.includes("401") || c.includes("403") || c.includes("key")) {
    return "auth_error";
  }
  if (c.includes("quota") || c.includes("rate") || c.includes("429") || c.includes("limit")) {
    return "quota_limit";
  }
  if (c.includes("timeout") || c.includes("network") || c.includes("fetch") || c.includes("abort")) {
    return "communication_timeout";
  }
  if (c.includes("valid") || c.includes("400")) {
    return "validation";
  }
  if (c.includes("internal") || c.includes("gateway")) {
    return "internal_gateway";
  }
  return "external_provider";
}

export async function recordAiGovernanceAlert(input: {
  organizationId: string | null;
  alertType:
    | "quota_near_limit"
    | "quota_reached"
    | "unusual_usage_spike"
    | "provider_unavailable"
    | "consecutive_failures"
    | "high_latency"
    | "auth_error"
    | "incomplete_config"
    | "unauthorized_attempt";
  severity: "info" | "warning" | "critical";
  title: string;
  description: string;
  provider?: string | null;
  model?: string | null;
  metadata?: Record<string, unknown>;
}) {
  try {
    const admin = createSupabaseAdminClient();
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const existingQuery = admin
      .from("ai_governance_alerts")
      .select("id")
      .eq("alert_type", input.alertType)
      .eq("status", "open")
      .gte("created_at", twoHoursAgo);

    const { data: existing } = input.organizationId
      ? await existingQuery.eq("organization_id", input.organizationId).limit(1).maybeSingle()
      : await existingQuery.is("organization_id", null).limit(1).maybeSingle();

    if (existing) return;

    await admin.from("ai_governance_alerts").insert({
      organization_id: input.organizationId,
      alert_type: input.alertType,
      severity: input.severity,
      title: input.title,
      description: input.description,
      provider: input.provider ?? null,
      model: input.model ?? null,
      metadata: (input.metadata ?? {}) as Record<string, never>,
      status: "open",
    });
  } catch {
    // Falha silenciosa caso migration 0024 ainda não tenha sido aplicada
  }
}
