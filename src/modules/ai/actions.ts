"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { checkIsPlatformAdmin } from "@/lib/settings/security";
import { recordAuditLog } from "@/lib/audit";
import { getAiAdapter } from "@/lib/ai/gateway";
import type { AiProviderId } from "@/lib/ai/types";
import type { Database } from "@/types/database";
import { encryptAiCredential, recordAiGovernanceAlert, resolveProviderCredential } from "./service";

async function requireAiAdminContext(scope: "global" | "organization") {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_platform_admin")
    .eq("id", ctx.user.id)
    .maybeSingle();

  const isGlobal = checkIsPlatformAdmin(profile?.is_platform_admin, ctx.user.email);

  if (scope === "global" && !isGlobal) {
    return {
      ok: false as const,
      error: "Apenas Administradores Globais podem alterar configurações globais de IA.",
    };
  }

  if (scope === "organization" && !hasPermission(ctx.activeOrganization.role, "ai:manage")) {
    return {
      ok: false as const,
      error: "Sem permissão para gerenciar configurações de IA desta organização.",
    };
  }

  return { ok: true as const, ctx, isGlobal };
}

export async function saveAiProviderConfigAction(input: {
  scope: "global" | "organization";
  provider: AiProviderId;
  model: string;
  isActive: boolean;
  isDefault: boolean;
}) {
  const auth = await requireAiAdminContext(input.scope);
  if (!auth.ok) return auth;

  const adapter = getAiAdapter(input.provider);
  const supported = adapter.listModels().some((m) => m.id === input.model);
  if (!supported) {
    return { ok: false as const, error: "Modelo não suportado para este provedor." };
  }

  const orgId = auth.ctx.activeOrganization!.id;
  const targetOrgId = input.scope === "global" ? null : orgId;
  const admin = createSupabaseAdminClient();

  if (input.scope === "organization") {
    const { data: globalLim } = await admin
      .from("ai_usage_limits")
      .select("allowed_providers, allowed_models")
      .is("organization_id", null)
      .maybeSingle();

    if (
      Array.isArray(globalLim?.allowed_providers) &&
      globalLim.allowed_providers.length > 0 &&
      !globalLim.allowed_providers.includes(input.provider)
    ) {
      return {
        ok: false as const,
        error: `O provedor "${input.provider}" não está autorizado pela política global da plataforma.`,
      };
    }

    if (
      Array.isArray(globalLim?.allowed_models) &&
      globalLim.allowed_models.length > 0 &&
      !globalLim.allowed_models.includes(input.model)
    ) {
      return {
        ok: false as const,
        error: `O modelo "${input.model}" não está na lista de modelos permitidos pela política global.`,
      };
    }
  }

  if (input.isDefault) {
    const clearQuery = admin.from("ai_provider_settings").update({ is_default: false });
    if (targetOrgId === null) {
      await clearQuery.is("organization_id", null);
    } else {
      await clearQuery.eq("organization_id", targetOrgId);
    }
  }

  const existingQuery = admin
    .from("ai_provider_settings")
    .select("id")
    .eq("provider", input.provider);
  const { data: existing } =
    targetOrgId === null
      ? await existingQuery.is("organization_id", null).maybeSingle()
      : await existingQuery.eq("organization_id", targetOrgId).maybeSingle();

  if (existing) {
    const { error } = await admin
      .from("ai_provider_settings")
      .update({
        model: input.model,
        is_active: input.isActive,
        is_default: input.isDefault,
        updated_by: auth.ctx.user.id,
      })
      .eq("id", existing.id);
    if (error) return { ok: false as const, error: error.message };
  } else {
    const { error } = await admin.from("ai_provider_settings").insert({
      organization_id: targetOrgId,
      provider: input.provider,
      model: input.model,
      is_active: input.isActive,
      is_default: input.isDefault,
      updated_by: auth.ctx.user.id,
    });
    if (error) return { ok: false as const, error: error.message };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: auth.ctx.user.id,
    action: "AI_PROVIDER_CONFIG_SAVED",
    entityType: "ai_provider_settings",
    description: `Provedor ${input.provider} (${input.model}) configurado no escopo ${input.scope}.`,
  });

  revalidatePath("/settings");
  return { ok: true as const };
}

export async function saveAiProviderCredentialAction(input: {
  scope: "global" | "organization";
  provider: AiProviderId;
  apiKey: string;
}) {
  const auth = await requireAiAdminContext(input.scope);
  if (!auth.ok) return auth;

  const cleanKey = input.apiKey.trim();
  const adapter = getAiAdapter(input.provider);
  const valid = adapter.validateConfig(adapter.listModels()[0].id, cleanKey);
  if (!valid.ok) return valid;

  const orgId = auth.ctx.activeOrganization!.id;
  const targetOrgId = input.scope === "global" ? null : orgId;
  const encrypted = encryptAiCredential(cleanKey);
  const keyPrefix = `${cleanKey.slice(0, 8)}...`;
  const admin = createSupabaseAdminClient();

  const existingQuery = admin
    .from("ai_provider_credentials")
    .select("id")
    .eq("provider", input.provider);
  const { data: existing } =
    targetOrgId === null
      ? await existingQuery.is("organization_id", null).maybeSingle()
      : await existingQuery.eq("organization_id", targetOrgId).maybeSingle();

  if (existing) {
    const { error } = await admin
      .from("ai_provider_credentials")
      .update({
        key_prefix: keyPrefix,
        encrypted_api_key: encrypted,
        updated_by: auth.ctx.user.id,
      })
      .eq("id", existing.id);
    if (error) return { ok: false as const, error: error.message };
  } else {
    const { error } = await admin.from("ai_provider_credentials").insert({
      organization_id: targetOrgId,
      provider: input.provider,
      key_prefix: keyPrefix,
      encrypted_api_key: encrypted,
      updated_by: auth.ctx.user.id,
    });
    if (error) return { ok: false as const, error: error.message };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: auth.ctx.user.id,
    action: "AI_CREDENTIAL_UPDATED",
    entityType: "ai_provider_credentials",
    description: `Credencial criptografada do provedor ${input.provider} atualizada (${keyPrefix}).`,
  });

  revalidatePath("/settings");
  return { ok: true as const };
}

export async function testAiProviderConnectionAction(input: {
  provider: AiProviderId;
  model: string;
}) {
  const auth = await requireAiAdminContext("organization");
  if (!auth.ok) return auth;

  const orgId = auth.ctx.activeOrganization!.id;
  const cred = await resolveProviderCredential(orgId, input.provider);
  const admin = createSupabaseAdminClient();

  if (!cred.apiKey) {
    await admin
      .from("ai_provider_health")
      .upsert(
        {
          organization_id: orgId,
          provider: input.provider,
          model: input.model,
          status: "unconfigured",
          latency_ms: null,
          last_checked_at: new Date().toISOString(),
          last_error: "Nenhuma chave de API configurada.",
        },
        { onConflict: "organization_id,provider" }
      );
    revalidatePath("/settings");
    return {
      ok: false as const,
      error: `Credencial ausente para ${input.provider}. Configure a chave antes de testar.`,
    };
  }

  const adapter = getAiAdapter(input.provider);
  const health = await adapter.checkHealth(cred.apiKey, input.model);

  const { data: existingHealth } = await admin
    .from("ai_provider_health")
    .select("id")
    .eq("organization_id", orgId)
    .eq("provider", input.provider)
    .maybeSingle();

  if (existingHealth) {
    await admin
      .from("ai_provider_health")
      .update({
        model: input.model,
        status: health.status,
        latency_ms: health.latencyMs,
        last_checked_at: new Date().toISOString(),
        last_error: health.error ?? null,
      })
      .eq("id", existingHealth.id);
  } else {
    await admin.from("ai_provider_health").insert({
      organization_id: orgId,
      provider: input.provider,
      model: input.model,
      status: health.status,
      latency_ms: health.latencyMs,
      last_checked_at: new Date().toISOString(),
      last_error: health.error ?? null,
    });
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: auth.ctx.user.id,
    action: "AI_HEALTH_CHECKED",
    entityType: "ai_provider_health",
    description: `Teste de conexão ${input.provider} (${input.model}): ${health.status} (${health.latencyMs} ms).`,
  });

  if (!health.ok) {
    await recordAiGovernanceAlert({
      organizationId: orgId,
      alertType:
        health.status === "error" &&
        (health.error ?? "").toLowerCase().match(/auth|key|401|403/)
          ? "auth_error"
          : "provider_unavailable",
      severity: "critical",
      title: `Falha no teste de conexão (${input.provider})`,
      description: health.error || `Status retornado: ${health.status}.`,
      provider: input.provider,
      model: input.model,
    });
  }

  revalidatePath("/settings");
  return health.ok
    ? { ok: true as const, status: health.status, latencyMs: health.latencyMs }
    : {
        ok: false as const,
        error: health.error || `Provedor ${input.provider} retornou ${health.status}.`,
      };
}

export async function saveAiUsageLimitsAction(input: {
  scope: "global" | "organization";
  monthlyTokenLimit: number;
  dailyTokenLimit: number | null;
  perRequestTokenLimit: number;
  perUserDailyTokenLimit: number | null;
  alertThresholdPercent: number;
  blockOnLimit: boolean;
  maxRequestsPerDay?: number | null;
  maxConcurrentOperations?: number;
  maxContextTokens?: number;
  allowedProviders?: string[] | null;
  allowedModels?: string[] | null;
  retentionDaysConversations?: number;
  retentionDaysUsageRecords?: number;
}) {
  const auth = await requireAiAdminContext(input.scope);
  if (!auth.ok) return auth;

  const orgId = auth.ctx.activeOrganization!.id;
  const targetOrgId = input.scope === "global" ? null : orgId;
  const admin = createSupabaseAdminClient();

  if (input.scope === "organization") {
    const { data: globalLim } = await admin
      .from("ai_usage_limits")
      .select("*")
      .is("organization_id", null)
      .maybeSingle();

    if (globalLim) {
      if (input.monthlyTokenLimit > globalLim.monthly_token_limit) {
        return {
          ok: false as const,
          error: `O limite mensal da organização não pode exceder o teto global (${globalLim.monthly_token_limit.toLocaleString("pt-BR")} tokens).`,
        };
      }
      if (
        globalLim.daily_token_limit !== null &&
        input.dailyTokenLimit !== null &&
        input.dailyTokenLimit > globalLim.daily_token_limit
      ) {
        return {
          ok: false as const,
          error: `O limite diário não pode exceder o teto global (${globalLim.daily_token_limit.toLocaleString("pt-BR")} tokens).`,
        };
      }
      if (input.perRequestTokenLimit > globalLim.per_request_token_limit) {
        return {
          ok: false as const,
          error: `O limite por solicitação não pode exceder o teto global (${globalLim.per_request_token_limit.toLocaleString("pt-BR")} tokens).`,
        };
      }
      if (
        input.maxConcurrentOperations !== undefined &&
        input.maxConcurrentOperations > globalLim.max_concurrent_operations
      ) {
        return {
          ok: false as const,
          error: `Concorrência máxima não pode exceder o teto global (${globalLim.max_concurrent_operations}).`,
        };
      }
      if (
        input.maxContextTokens !== undefined &&
        input.maxContextTokens > globalLim.max_context_tokens
      ) {
        return {
          ok: false as const,
          error: `Tamanho máximo de contexto não pode exceder o teto global (${globalLim.max_context_tokens.toLocaleString("pt-BR")} tokens).`,
        };
      }
      if (
        input.retentionDaysConversations !== undefined &&
        input.retentionDaysConversations > globalLim.retention_days_conversations
      ) {
        return {
          ok: false as const,
          error: `Retenção de conversas não pode exceder o teto global (${globalLim.retention_days_conversations} dias).`,
        };
      }
      if (
        input.retentionDaysUsageRecords !== undefined &&
        input.retentionDaysUsageRecords > globalLim.retention_days_usage_records
      ) {
        return {
          ok: false as const,
          error: `Retenção de métricas não pode exceder o teto global (${globalLim.retention_days_usage_records} dias).`,
        };
      }
      if (
        Array.isArray(input.allowedProviders) &&
        Array.isArray(globalLim.allowed_providers) &&
        globalLim.allowed_providers.length > 0 &&
        input.allowedProviders.some((p) => !globalLim.allowed_providers!.includes(p))
      ) {
        return {
          ok: false as const,
          error: "A organização não pode habilitar provedores bloqueados pela política global.",
        };
      }
    }
  }

  const existingQuery = admin.from("ai_usage_limits").select("id");
  const { data: existing } =
    targetOrgId === null
      ? await existingQuery.is("organization_id", null).maybeSingle()
      : await existingQuery.eq("organization_id", targetOrgId).maybeSingle();

  const payload: Database["public"]["Tables"]["ai_usage_limits"]["Update"] = {
    monthly_token_limit: Math.max(1000, input.monthlyTokenLimit),
    daily_token_limit:
      input.dailyTokenLimit && input.dailyTokenLimit >= 500
        ? input.dailyTokenLimit
        : null,
    per_request_token_limit: Math.max(256, input.perRequestTokenLimit),
    per_user_daily_token_limit:
      input.perUserDailyTokenLimit && input.perUserDailyTokenLimit >= 500
        ? input.perUserDailyTokenLimit
        : null,
    alert_threshold_percent: Math.max(10, Math.min(100, input.alertThresholdPercent)),
    block_on_limit: input.blockOnLimit,
    updated_by: auth.ctx.user.id,
  };

  if (input.maxRequestsPerDay !== undefined) {
    payload.max_requests_per_day =
      input.maxRequestsPerDay && input.maxRequestsPerDay >= 10
        ? input.maxRequestsPerDay
        : null;
  }
  if (input.maxConcurrentOperations !== undefined) {
    payload.max_concurrent_operations = Math.max(1, Math.min(50, input.maxConcurrentOperations));
  }
  if (input.maxContextTokens !== undefined) {
    payload.max_context_tokens = Math.max(1024, Math.min(1048576, input.maxContextTokens));
  }
  if (input.allowedProviders !== undefined) {
    payload.allowed_providers =
      input.allowedProviders && input.allowedProviders.length > 0
        ? input.allowedProviders
        : ["gemini", "openai"];
  }
  if (input.allowedModels !== undefined) {
    payload.allowed_models =
      input.allowedModels && input.allowedModels.length > 0 ? input.allowedModels : null;
  }
  if (input.retentionDaysConversations !== undefined) {
    payload.retention_days_conversations = Math.max(
      7,
      Math.min(3650, input.retentionDaysConversations)
    );
  }
  if (input.retentionDaysUsageRecords !== undefined) {
    payload.retention_days_usage_records = Math.max(
      30,
      Math.min(3650, input.retentionDaysUsageRecords)
    );
  }

  if (existing) {
    const { error } = await admin
      .from("ai_usage_limits")
      .update(payload)
      .eq("id", existing.id);
    if (error) return { ok: false as const, error: error.message };
  } else {
    const { error } = await admin.from("ai_usage_limits").insert({
      organization_id: targetOrgId,
      ...payload,
    });
    if (error) return { ok: false as const, error: error.message };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: auth.ctx.user.id,
    action: "AI_LIMITS_UPDATED",
    entityType: "ai_usage_limits",
    description: `Limites e políticas de IA (${input.scope}) atualizados: ${payload.monthly_token_limit} tokens/mês.`,
  });

  revalidatePath("/settings");
  return { ok: true as const };
}

export async function saveAiPricingRateAction(input: {
  provider: AiProviderId;
  modelPattern: string;
  inputCostPer1mUsd: number;
  outputCostPer1mUsd: number;
  cacheCostPer1mUsd: number | null;
  sourceNote: string;
}) {
  const auth = await requireAiAdminContext("global");
  if (!auth.ok) return auth;

  const modelPattern = input.modelPattern.trim();
  if (!modelPattern) {
    return { ok: false as const, error: "Informe o padrão/ID do modelo." };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("ai_pricing_rates").upsert(
    {
      provider: input.provider,
      model_pattern: modelPattern,
      input_cost_per_1m_usd: Math.max(0, input.inputCostPer1mUsd),
      output_cost_per_1m_usd: Math.max(0, input.outputCostPer1mUsd),
      cache_cost_per_1m_usd:
        input.cacheCostPer1mUsd !== null ? Math.max(0, input.cacheCostPer1mUsd) : null,
      source_note:
        input.sourceNote.trim() ||
        "Tarifa estimada em USD (não representa fatura oficial do provedor).",
      is_active: true,
      updated_by: auth.ctx.user.id,
    },
    { onConflict: "provider,model_pattern" }
  );

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: auth.ctx.activeOrganization!.id,
    userId: auth.ctx.user.id,
    action: "AI_PRICING_RATE_UPDATED",
    entityType: "ai_pricing_rates",
    description: `Tarifa de referência USD atualizada para ${input.provider}/${modelPattern}.`,
  });

  revalidatePath("/settings");
  return { ok: true as const };
}

export async function acknowledgeAiAlertAction(alertId: string) {
  const auth = await requireAiAdminContext("organization");
  if (!auth.ok) return auth;

  const admin = createSupabaseAdminClient();
  const { data: alert } = await admin
    .from("ai_governance_alerts")
    .select("id, organization_id, title")
    .eq("id", alertId)
    .maybeSingle();

  if (!alert) {
    return { ok: false as const, error: "Alerta não encontrado." };
  }

  if (alert.organization_id === null && !auth.isGlobal) {
    return { ok: false as const, error: "Apenas Administradores Globais podem tratar alertas globais." };
  }
  if (
    alert.organization_id !== null &&
    alert.organization_id !== auth.ctx.activeOrganization!.id
  ) {
    return { ok: false as const, error: "Acesso negado a alerta de outra organização." };
  }

  const { error } = await admin
    .from("ai_governance_alerts")
    .update({
      status: "acknowledged",
      acknowledged_by: auth.ctx.user.id,
      acknowledged_at: new Date().toISOString(),
    })
    .eq("id", alertId);

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: auth.ctx.activeOrganization!.id,
    userId: auth.ctx.user.id,
    action: "AI_ALERT_ACKNOWLEDGED",
    entityType: "ai_governance_alerts",
    entityId: alertId,
    description: `Alerta de IA reconhecido: ${alert.title}`,
  });

  revalidatePath("/settings");
  return { ok: true as const };
}

export async function applyAiRetentionPolicyAction() {
  const auth = await requireAiAdminContext("organization");
  if (!auth.ok) return auth;

  const orgId = auth.ctx.activeOrganization!.id;
  const admin = createSupabaseAdminClient();

  const { data: limits } = await admin
    .from("ai_usage_limits")
    .select("organization_id, retention_days_conversations, retention_days_usage_records")
    .or(`organization_id.is.null,organization_id.eq.${orgId}`);

  const globalLim = (limits ?? []).find((l) => l.organization_id === null);
  const orgLim = (limits ?? []).find((l) => l.organization_id === orgId);

  const convDays = Math.min(
    orgLim?.retention_days_conversations ?? globalLim?.retention_days_conversations ?? 180,
    globalLim?.retention_days_conversations ?? 180
  );
  const usageDays = Math.min(
    orgLim?.retention_days_usage_records ?? globalLim?.retention_days_usage_records ?? 365,
    globalLim?.retention_days_usage_records ?? 365
  );

  const convCutoff = new Date(Date.now() - convDays * 86400_000).toISOString();
  const usageCutoff = new Date(Date.now() - usageDays * 86400_000).toISOString();

  const { count: deletedConvs } = await admin
    .from("ai_conversations")
    .delete({ count: "exact" })
    .eq("organization_id", orgId)
    .lt("last_message_at", convCutoff);

  const { count: deletedUsage } = await admin
    .from("ai_usage_records")
    .delete({ count: "exact" })
    .eq("organization_id", orgId)
    .lt("created_at", usageCutoff);

  await recordAuditLog({
    organizationId: orgId,
    userId: auth.ctx.user.id,
    action: "AI_RETENTION_APPLIED",
    entityType: "ai_usage_limits",
    description: `Retenção aplicada na organização (conversas > ${convDays}d: ${deletedConvs ?? 0} removidas; métricas > ${usageDays}d: ${deletedUsage ?? 0} removidas; audit_logs preservado).`,
  });

  revalidatePath("/settings");
  return {
    ok: true as const,
    deletedConversations: deletedConvs ?? 0,
    deletedUsageRecords: deletedUsage ?? 0,
  };
}

export async function setAiAuthorizedUserAction(input: {
  targetUserId: string;
  canUseAssistant: boolean;
  canConfirmOperations: boolean;
}) {
  const auth = await requireAiAdminContext("organization");
  if (!auth.ok) return auth;

  const orgId = auth.ctx.activeOrganization!.id;
  const supabase = await createSupabaseServerClient();

  if (!input.canUseAssistant) {
    await supabase
      .from("ai_authorized_users")
      .delete()
      .eq("organization_id", orgId)
      .eq("user_id", input.targetUserId);
  } else {
    const { error } = await supabase.from("ai_authorized_users").upsert(
      {
        organization_id: orgId,
        user_id: input.targetUserId,
        can_use_assistant: true,
        can_confirm_operations: input.canConfirmOperations,
        granted_by: auth.ctx.user.id,
      },
      { onConflict: "organization_id,user_id" }
    );
    if (error) return { ok: false as const, error: error.message };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: auth.ctx.user.id,
    action: "AI_USER_ACCESS_UPDATED",
    entityType: "ai_authorized_users",
    entityId: input.targetUserId,
    description: input.canUseAssistant
      ? "Acesso explícito ao Enterprise AI concedido."
      : "Acesso explícito ao Enterprise AI revogado.",
  });

  revalidatePath("/settings");
  return { ok: true as const };
}
