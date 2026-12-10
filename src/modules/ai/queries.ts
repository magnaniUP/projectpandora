import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { checkIsPlatformAdmin } from "@/lib/settings/security";
import { hasPermission } from "@/lib/permissions";
import { AI_MODEL_CATALOG } from "@/lib/ai/catalog";
import type { AiModelCapabilities, AiProviderId } from "@/lib/ai/types";
import type { OrganizationRole } from "@/types/database";
import { checkUserAiAuthorization, resolveProviderCredential } from "./service";

export interface AiProviderStatusDto {
  provider: AiProviderId;
  displayName: string;
  scope: "global" | "organization";
  model: string;
  isActive: boolean;
  isDefault: boolean;
  hasCredential: boolean;
  credentialSource: "organization_db" | "global_db" | "env" | "none";
  credentialPrefix: string | null;
  healthStatus: "connected" | "unavailable" | "unconfigured" | "disabled" | "error";
  latencyMs: number | null;
  lastCheckedAt: string | null;
  lastError: string | null;
  availableModels: AiModelCapabilities[];
}

export async function getAiAdminOverview(
  organizationId: string,
  userId: string,
  userEmail: string,
  userRole: OrganizationRole
) {
  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();

  const [
    { data: profile },
    { data: settingRows },
    { data: healthRows },
    { data: limitRows },
    { data: pricingRows },
    { data: usageRows },
    { data: authUsersRows },
    { data: memberRows },
    { data: pendingOpsRows },
    { data: feedbackRows },
    { data: auditRows },
    alertsResult,
  ] = await Promise.all([
    supabase.from("profiles").select("is_platform_admin").eq("id", userId).maybeSingle(),
    supabase
      .from("ai_provider_settings")
      .select("*")
      .or(`organization_id.is.null,organization_id.eq.${organizationId}`),
    supabase
      .from("ai_provider_health")
      .select("*")
      .or(`organization_id.is.null,organization_id.eq.${organizationId}`),
    supabase
      .from("ai_usage_limits")
      .select("*")
      .or(`organization_id.is.null,organization_id.eq.${organizationId}`),
    supabase.from("ai_pricing_rates").select("*").order("provider", { ascending: true }),
    supabase
      .from("ai_usage_records")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(120),
    supabase
      .from("ai_authorized_users")
      .select("id, user_id, can_use_assistant, can_confirm_operations, created_at")
      .eq("organization_id", organizationId),
    admin
      .from("organization_members")
      .select("user_id, role, status, profiles(full_name, email)")
      .eq("organization_id", organizationId)
      .eq("status", "active"),
    supabase
      .from("ai_pending_operations")
      .select("id, status, module, operation_type, created_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("ai_message_feedback")
      .select("id, rating, created_at")
      .eq("organization_id", organizationId)
      .limit(200),
    supabase
      .from("audit_logs")
      .select("id, user_id, action, entity_type, description, created_at")
      .eq("organization_id", organizationId)
      .like("action", "AI_%")
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("ai_governance_alerts")
      .select("*")
      .or(`organization_id.is.null,organization_id.eq.${organizationId}`)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const isPlatformAdmin = checkIsPlatformAdmin(profile?.is_platform_admin, userEmail);
  const canManageAi = hasPermission(userRole, "ai:manage");
  const authCheck = await checkUserAiAuthorization(organizationId, userId, userRole);

  const providersList: AiProviderId[] = ["gemini", "openai"];
  const providers: AiProviderStatusDto[] = await Promise.all(
    providersList.map(async (provider) => {
      const orgSet = (settingRows ?? []).find(
        (s) => s.organization_id === organizationId && s.provider === provider
      );
      const globalSet = (settingRows ?? []).find(
        (s) => s.organization_id === null && s.provider === provider
      );
      const effectiveSet = orgSet ?? globalSet;

      const orgHealth = (healthRows ?? []).find(
        (h) => h.organization_id === organizationId && h.provider === provider
      );
      const globalHealth = (healthRows ?? []).find(
        (h) => h.organization_id === null && h.provider === provider
      );
      const effectiveHealth = orgHealth ?? globalHealth;

      const cred = await resolveProviderCredential(organizationId, provider);
      const isActive = effectiveSet?.is_active ?? false;
      const defaultModel = AI_MODEL_CATALOG[provider][0].id;

      let healthStatus: AiProviderStatusDto["healthStatus"] = "unconfigured";
      if (!cred.apiKey) {
        healthStatus = "unconfigured";
      } else if (!isActive) {
        healthStatus = "disabled";
      } else if (effectiveHealth) {
        healthStatus = effectiveHealth.status;
      } else {
        healthStatus = "unavailable";
      }

      return {
        provider,
        displayName: provider === "gemini" ? "Google Gemini" : "OpenAI",
        scope: orgSet ? "organization" : "global",
        model: effectiveSet?.model ?? defaultModel,
        isActive,
        isDefault: effectiveSet?.is_default ?? false,
        hasCredential: Boolean(cred.apiKey),
        credentialSource: cred.source,
        credentialPrefix: cred.prefix,
        healthStatus,
        latencyMs: effectiveHealth?.latency_ms ?? null,
        lastCheckedAt: effectiveHealth?.last_checked_at ?? null,
        lastError: effectiveHealth?.last_error ?? null,
        availableModels: AI_MODEL_CATALOG[provider],
      };
    })
  );

  const globalLimits = (limitRows ?? []).find((l) => l.organization_id === null) ?? null;
  const orgLimits =
    (limitRows ?? []).find((l) => l.organization_id === organizationId) ?? null;

  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const dayStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  const records = usageRows ?? [];
  const monthlyUsedTokens = records
    .filter(
      (r) =>
        (r.status === "completed" || r.status === "reserved") &&
        new Date(r.created_at) >= monthStart
    )
    .reduce((acc, r) => acc + r.total_tokens, 0);

  const dailyUsedTokens = records
    .filter(
      (r) =>
        (r.status === "completed" || r.status === "reserved") &&
        new Date(r.created_at) >= dayStart
    )
    .reduce((acc, r) => acc + r.total_tokens, 0);

  const monthlyCostUsd = records
    .filter((r) => r.status === "completed" && new Date(r.created_at) >= monthStart)
    .reduce((acc, r) => acc + Number(r.estimated_cost_usd ?? 0), 0);

  const completedCount = records.filter((r) => r.status === "completed").length;
  const failedCount = records.filter((r) => r.status === "failed").length;
  const blockedCount = records.filter((r) => r.status === "blocked").length;
  const totalMeasuredReqs = completedCount + failedCount;
  const successRatePct =
    totalMeasuredReqs > 0 ? Math.round((completedCount / totalMeasuredReqs) * 100) : 100;

  const latencies = records
    .map((r) => r.latency_ms)
    .filter((v): v is number => typeof v === "number" && v > 0);
  const avgLatencyMs =
    latencies.length > 0
      ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
      : null;

  const providerBreakdownMap = new Map<
    string,
    { provider: string; requests: number; tokens: number; costUsd: number; failures: number }
  >();
  const modelBreakdownMap = new Map<
    string,
    { provider: string; model: string; requests: number; tokens: number; costUsd: number }
  >();
  const userBreakdownMap = new Map<string, { userId: string; requests: number; tokens: number }>();

  for (const r of records) {
    const pEntry = providerBreakdownMap.get(r.provider) ?? {
      provider: r.provider,
      requests: 0,
      tokens: 0,
      costUsd: 0,
      failures: 0,
    };
    pEntry.requests += 1;
    pEntry.tokens += r.total_tokens;
    pEntry.costUsd += Number(r.estimated_cost_usd ?? 0);
    if (r.status === "failed") pEntry.failures += 1;
    providerBreakdownMap.set(r.provider, pEntry);

    const mKey = `${r.provider}::${r.model}`;
    const mEntry = modelBreakdownMap.get(mKey) ?? {
      provider: r.provider,
      model: r.model,
      requests: 0,
      tokens: 0,
      costUsd: 0,
    };
    mEntry.requests += 1;
    mEntry.tokens += r.total_tokens;
    mEntry.costUsd += Number(r.estimated_cost_usd ?? 0);
    modelBreakdownMap.set(mKey, mEntry);

    if (r.user_id) {
      const uEntry = userBreakdownMap.get(r.user_id) ?? {
        userId: r.user_id,
        requests: 0,
        tokens: 0,
      };
      uEntry.requests += 1;
      uEntry.tokens += r.total_tokens;
      userBreakdownMap.set(r.user_id, uEntry);
    }
  }

  const memberNameById = new Map<string, string>();
  for (const m of memberRows ?? []) {
    const p = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
    memberNameById.set(m.user_id, p?.full_name ?? p?.email ?? m.user_id);
  }

  const opsList = pendingOpsRows ?? [];
  const operationsSummary = {
    totalPrepared: opsList.length,
    completed: opsList.filter((o) => o.status === "completed").length,
    cancelled: opsList.filter((o) => o.status === "cancelled").length,
    failed: opsList.filter((o) => o.status === "failed").length,
    pending: opsList.filter((o) => o.status === "pending_confirmation").length,
  };

  const fbList = feedbackRows ?? [];
  const feedbackSummary = {
    positive: fbList.filter((f) => f.rating === "positive").length,
    negative: fbList.filter((f) => f.rating === "negative").length,
    total: fbList.length,
  };

  const alerts = (alertsResult.data ?? []).filter(
    (a) => a.organization_id === organizationId || (a.organization_id === null && isPlatformAdmin)
  );

  // Consolidado global ESTRITAMENTE restrito a Administradores Globais da Plataforma
  let globalConsolidated: {
    totalOrganizationsWithUsage: number;
    totalTokensMonth: number;
    totalCostUsdMonth: number;
    totalRequestsMonth: number;
    byOrganization: Array<{
      organizationId: string;
      organizationName: string;
      tokens: number;
      requests: number;
      costUsd: number;
      failures: number;
    }>;
  } | null = null;

  if (isPlatformAdmin) {
    const [{ data: globalUsage }, { data: orgNames }] = await Promise.all([
      admin
        .from("ai_usage_records")
        .select("organization_id, total_tokens, estimated_cost_usd, status, created_at")
        .gte("created_at", monthStart.toISOString())
        .limit(1000),
      admin.from("organizations").select("id, name"),
    ]);

    const nameMap = new Map((orgNames ?? []).map((o) => [o.id, o.name]));
    const orgAgg = new Map<
      string,
      {
        organizationId: string;
        organizationName: string;
        tokens: number;
        requests: number;
        costUsd: number;
        failures: number;
      }
    >();

    for (const row of globalUsage ?? []) {
      const entry = orgAgg.get(row.organization_id) ?? {
        organizationId: row.organization_id,
        organizationName: nameMap.get(row.organization_id) ?? row.organization_id,
        tokens: 0,
        requests: 0,
        costUsd: 0,
        failures: 0,
      };
      entry.requests += 1;
      if (row.status === "completed" || row.status === "reserved") {
        entry.tokens += row.total_tokens;
      }
      if (row.status === "completed") {
        entry.costUsd += Number(row.estimated_cost_usd ?? 0);
      }
      if (row.status === "failed") {
        entry.failures += 1;
      }
      orgAgg.set(row.organization_id, entry);
    }

    const byOrganization = Array.from(orgAgg.values()).sort((a, b) => b.tokens - a.tokens);
    globalConsolidated = {
      totalOrganizationsWithUsage: byOrganization.length,
      totalTokensMonth: byOrganization.reduce((s, o) => s + o.tokens, 0),
      totalCostUsdMonth: Number(
        byOrganization.reduce((s, o) => s + o.costUsd, 0).toFixed(6)
      ),
      totalRequestsMonth: byOrganization.reduce((s, o) => s + o.requests, 0),
      byOrganization,
    };
  }

  const members = (memberRows ?? []).map((m) => {
    const p = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
    const grant = (authUsersRows ?? []).find((a) => a.user_id === m.user_id);
    return {
      userId: m.user_id,
      fullName: p?.full_name ?? p?.email ?? m.user_id,
      email: p?.email ?? "",
      role: m.role,
      explicitGrant: Boolean(grant?.can_use_assistant),
      canConfirmOperations: Boolean(grant?.can_confirm_operations),
    };
  });

  return {
    isPlatformAdmin,
    canManageAi,
    canUseAi: authCheck.authorized,
    providers,
    globalLimits,
    orgLimits,
    pricingRates: pricingRows ?? [],
    usageSummary: {
      monthlyUsedTokens,
      dailyUsedTokens,
      monthlyCostUsd: Number(monthlyCostUsd.toFixed(6)),
      currency: "USD" as const,
      completedCount,
      failedCount,
      blockedCount,
      successRatePct,
      avgLatencyMs,
      byProvider: Array.from(providerBreakdownMap.values()),
      byModel: Array.from(modelBreakdownMap.values()),
      byUser: Array.from(userBreakdownMap.values()).map((u) => ({
        ...u,
        userName: memberNameById.get(u.userId) ?? u.userId,
      })),
      records: records.slice(0, 40),
    },
    operationsSummary,
    feedbackSummary,
    alerts,
    auditHistory: auditRows ?? [],
    globalConsolidated,
    members,
  };
}
