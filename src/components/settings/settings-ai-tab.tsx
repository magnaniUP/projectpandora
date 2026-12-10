"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Coins,
  Database,
  Gauge,
  History,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  Users,
} from "lucide-react";
import type { AiProviderStatusDto, getAiAdminOverview } from "@/modules/ai/queries";
import {
  acknowledgeAiAlertAction,
  applyAiRetentionPolicyAction,
  saveAiPricingRateAction,
  saveAiProviderConfigAction,
  saveAiProviderCredentialAction,
  saveAiUsageLimitsAction,
  setAiAuthorizedUserAction,
  testAiProviderConnectionAction,
} from "@/modules/ai/actions";
import type { AiProviderId } from "@/lib/ai/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function healthBadge(status: AiProviderStatusDto["healthStatus"]) {
  switch (status) {
    case "connected":
      return <Badge variant="success">Conectado</Badge>;
    case "disabled":
      return <Badge variant="neutral">Desativado</Badge>;
    case "unconfigured":
      return <Badge variant="warning">Credencial ausente</Badge>;
    case "unavailable":
      return <Badge variant="danger">Indisponível</Badge>;
    default:
      return <Badge variant="danger">Erro de conexão</Badge>;
  }
}

type AiOverviewType = Awaited<ReturnType<typeof getAiAdminOverview>>;

export function SettingsAiTab({
  isPlatformAdmin,
  canManageAi,
  providers,
  globalLimits,
  orgLimits,
  pricingRates,
  usageSummary,
  operationsSummary,
  feedbackSummary,
  alerts,
  auditHistory,
  globalConsolidated,
  members,
  onFeedback,
}: {
  isPlatformAdmin: boolean;
  canManageAi: boolean;
  providers: AiProviderStatusDto[];
  globalLimits: AiOverviewType["globalLimits"];
  orgLimits: AiOverviewType["orgLimits"];
  pricingRates: AiOverviewType["pricingRates"];
  usageSummary: AiOverviewType["usageSummary"];
  operationsSummary: AiOverviewType["operationsSummary"];
  feedbackSummary: AiOverviewType["feedbackSummary"];
  alerts: AiOverviewType["alerts"];
  auditHistory: AiOverviewType["auditHistory"];
  globalConsolidated: AiOverviewType["globalConsolidated"];
  members: AiOverviewType["members"];
  onFeedback: (fb: { type: "success" | "error"; message: string } | null) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [scope, setScope] = useState<"organization" | "global">("organization");
  const [selectedModels, setSelectedModels] = useState<Record<AiProviderId, string>>({
    gemini: providers.find((p) => p.provider === "gemini")?.model ?? "gemini-2.5-flash",
    openai: providers.find((p) => p.provider === "openai")?.model ?? "gpt-4o-mini",
  });
  const [apiKeyInputs, setApiKeyInputs] = useState<Record<AiProviderId, string>>({
    gemini: "",
    openai: "",
  });

  const activeLimits =
    scope === "global" ? globalLimits : orgLimits ?? globalLimits;
  const [monthlyLimit, setMonthlyLimit] = useState(
    activeLimits?.monthly_token_limit ?? 500000
  );
  const [dailyLimit, setDailyLimit] = useState<string>(
    activeLimits?.daily_token_limit ? String(activeLimits.daily_token_limit) : ""
  );
  const [perRequestLimit, setPerRequestLimit] = useState(
    activeLimits?.per_request_token_limit ?? 8192
  );
  const [perUserDailyLimit, setPerUserDailyLimit] = useState<string>(
    activeLimits?.per_user_daily_token_limit
      ? String(activeLimits.per_user_daily_token_limit)
      : ""
  );
  const [alertThreshold, setAlertThreshold] = useState(
    activeLimits?.alert_threshold_percent ?? 80
  );
  const [blockOnLimit, setBlockOnLimit] = useState(
    activeLimits?.block_on_limit ?? true
  );
  const [maxRequestsPerDay, setMaxRequestsPerDay] = useState<string>(
    activeLimits?.max_requests_per_day ? String(activeLimits.max_requests_per_day) : ""
  );
  const [maxConcurrentOps, setMaxConcurrentOps] = useState<number>(
    activeLimits?.max_concurrent_operations ?? 5
  );
  const [maxContextTokens, setMaxContextTokens] = useState<number>(
    activeLimits?.max_context_tokens ?? 32768
  );
  const [retentionConvsDays, setRetentionConvsDays] = useState<number>(
    activeLimits?.retention_days_conversations ?? 180
  );
  const [retentionUsageDays, setRetentionUsageDays] = useState<number>(
    activeLimits?.retention_days_usage_records ?? 365
  );
  const [rateProvider, setRateProvider] = useState<AiProviderId>("gemini");
  const [rateModel, setRateModel] = useState("gemini-3.5-flash-lite");
  const [rateInUsd, setRateInUsd] = useState("0.075");
  const [rateOutUsd, setRateOutUsd] = useState("0.30");
  const [rateNote, setRateNote] = useState(
    "Tarifa estimada em USD (não representa fatura oficial)."
  );

  const effectiveMonthlyLimit =
    orgLimits?.monthly_token_limit ?? globalLimits?.monthly_token_limit ?? 500000;

  function handleSaveProvider(
    p: AiProviderStatusDto,
    nextActive: boolean,
    nextDefault: boolean
  ) {
    onFeedback(null);
    startTransition(async () => {
      const res = await saveAiProviderConfigAction({
        scope,
        provider: p.provider,
        model: selectedModels[p.provider],
        isActive: nextActive,
        isDefault: nextDefault,
      });
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      onFeedback({
        type: "success",
        message: `Configuração de ${p.displayName} salva (${scope}).`,
      });
      router.refresh();
    });
  }

  function handleSaveCredential(provider: AiProviderId) {
    const key = apiKeyInputs[provider];
    if (!key.trim()) return;
    onFeedback(null);
    startTransition(async () => {
      const res = await saveAiProviderCredentialAction({
        scope,
        provider,
        apiKey: key,
      });
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      setApiKeyInputs((prev) => ({ ...prev, [provider]: "" }));
      onFeedback({
        type: "success",
        message: `Credencial criptografada de ${provider} atualizada no servidor.`,
      });
      router.refresh();
    });
  }

  function handleTestConnection(provider: AiProviderId) {
    onFeedback(null);
    startTransition(async () => {
      const res = await testAiProviderConnectionAction({
        provider,
        model: selectedModels[provider],
      });
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      onFeedback({
        type: "success",
        message: `Conexão real verificada com ${provider} (${res.latencyMs} ms).`,
      });
      router.refresh();
    });
  }

  function handleSaveLimits(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null);
    startTransition(async () => {
      const res = await saveAiUsageLimitsAction({
        scope,
        monthlyTokenLimit: monthlyLimit,
        dailyTokenLimit: dailyLimit ? Number(dailyLimit) : null,
        perRequestTokenLimit: perRequestLimit,
        perUserDailyTokenLimit: perUserDailyLimit ? Number(perUserDailyLimit) : null,
        alertThresholdPercent: alertThreshold,
        blockOnLimit,
        maxRequestsPerDay: maxRequestsPerDay ? Number(maxRequestsPerDay) : null,
        maxConcurrentOperations: maxConcurrentOps,
        maxContextTokens,
        retentionDaysConversations: retentionConvsDays,
        retentionDaysUsageRecords: retentionUsageDays,
      });
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      onFeedback({
        type: "success",
        message: `Limites, políticas e retenção (${scope}) salvos com controle atômico.`,
      });
      router.refresh();
    });
  }

  function handleSavePricingRate(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null);
    startTransition(async () => {
      const res = await saveAiPricingRateAction({
        provider: rateProvider,
        modelPattern: rateModel,
        inputCostPer1mUsd: Number(rateInUsd) || 0,
        outputCostPer1mUsd: Number(rateOutUsd) || 0,
        cacheCostPer1mUsd: null,
        sourceNote: rateNote,
      });
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      onFeedback({
        type: "success",
        message: `Tarifa de referência USD salva para ${rateProvider}/${rateModel}.`,
      });
      router.refresh();
    });
  }

  function handleAcknowledgeAlert(alertId: string) {
    onFeedback(null);
    startTransition(async () => {
      const res = await acknowledgeAiAlertAction(alertId);
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      onFeedback({ type: "success", message: "Alerta de governança reconhecido." });
      router.refresh();
    });
  }

  function handleApplyRetention() {
    onFeedback(null);
    startTransition(async () => {
      const res = await applyAiRetentionPolicyAction();
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      onFeedback({
        type: "success",
        message: `Retenção aplicada: ${res.deletedConversations} conversa(s) e ${res.deletedUsageRecords} métrica(s) expirada(s) removidas (audit_logs preservado).`,
      });
      router.refresh();
    });
  }

  function handleToggleTechnician(userId: string, grant: boolean, confirm: boolean) {
    onFeedback(null);
    startTransition(async () => {
      const res = await setAiAuthorizedUserAction({
        targetUserId: userId,
        canUseAssistant: grant,
        canConfirmOperations: confirm,
      });
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      onFeedback({
        type: "success",
        message: "Autorização de acesso ao Enterprise AI atualizada.",
      });
      router.refresh();
    });
  }

  const canEditCurrentScope =
    scope === "global" ? isPlatformAdmin : canManageAi;

  return (
    <div className="space-y-6">
      {/* Scope Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] p-4">
        <div>
          <h2 className="text-sm font-semibold text-[#263445] flex items-center gap-1.5">
            <Bot className="h-4 w-4 text-[#2196F3]" />
            Enterprise AI Assistant — Governança e Provedores
          </h2>
          <p className="mt-0.5 text-xs text-[#607286]">
            Gateway independente de provedores, credenciais cifradas AES-256-GCM e controle de cota Multi-Tenant.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={scope === "organization" ? "primary" : "secondary"}
            onClick={() => setScope("organization")}
          >
            Organização Atual
          </Button>
          <Button
            type="button"
            size="sm"
            variant={scope === "global" ? "primary" : "secondary"}
            onClick={() => setScope("global")}
          >
            Padrão Global {isPlatformAdmin ? "" : "(Leitura)"}
          </Button>
        </div>
      </div>

      {/* Provedores */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {providers.map((p) => (
          <div
            key={p.provider}
            className="rounded-xl border border-[#E3EAF2] bg-white p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#263445]">{p.displayName}</span>
                  {p.isDefault && <Badge variant="info">Padrão</Badge>}
                </div>
                <div className="mt-0.5 text-[11px] text-[#607286]">
                  Escopo efetivo: {p.scope === "organization" ? "Organização" : "Global"} •{" "}
                  Credencial:{" "}
                  {p.hasCredential
                    ? `${p.credentialPrefix ?? "Configurada"} (${p.credentialSource})`
                    : "Ausente"}
                </div>
              </div>
              {healthBadge(p.healthStatus)}
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <label className="block font-medium text-[#4D5E73]">Modelo</label>
                <select
                  disabled={!canEditCurrentScope}
                  value={selectedModels[p.provider]}
                  onChange={(e) =>
                    setSelectedModels((prev) => ({
                      ...prev,
                      [p.provider]: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5"
                >
                  {p.availableModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label} ({Math.round(m.maxContextTokens / 1000)}k ctx)
                    </option>
                  ))}
                </select>
              </div>

              {canEditCurrentScope && (
                <div className="flex gap-2 items-end">
                  <div className="flex-1">
                    <label className="block font-medium text-[#4D5E73]">
                      Atualizar Chave de API (nunca exibida após salvar)
                    </label>
                    <input
                      type="password"
                      autoComplete="new-password"
                      placeholder={p.provider === "openai" ? "sk-..." : "AIza..."}
                      value={apiKeyInputs[p.provider]}
                      onChange={(e) =>
                        setApiKeyInputs((prev) => ({
                          ...prev,
                          [p.provider]: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 font-mono"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={isPending || !apiKeyInputs[p.provider].trim()}
                    onClick={() => handleSaveCredential(p.provider)}
                    className="gap-1"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Salvar Chave
                  </Button>
                </div>
              )}
            </div>

            {p.lastError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-[11px] text-rose-700">
                Último erro ({p.lastCheckedAt ? new Date(p.lastCheckedAt).toLocaleString("pt-BR") : "—"}):{" "}
                {p.lastError}
              </div>
            )}
            {p.healthStatus === "connected" && p.latencyMs !== null && (
              <div className="text-[11px] text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Conectado ({p.latencyMs} ms) • Verificado em{" "}
                {p.lastCheckedAt ? new Date(p.lastCheckedAt).toLocaleString("pt-BR") : "—"}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EEF3F9]">
              {canManageAi && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={isPending}
                  onClick={() => handleTestConnection(p.provider)}
                  className="gap-1 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Testar Conexão
                </Button>
              )}
              {canEditCurrentScope && (
                <div className="flex gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => handleSaveProvider(p, !p.isActive, p.isDefault)}
                    className="text-xs"
                  >
                    {p.isActive ? "Desativar" : "Ativar"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleSaveProvider(p, true, true)}
                    className="text-xs"
                  >
                    Definir Padrão
                  </Button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Consumo & Limites */}
      <div className="rounded-xl border border-[#E3EAF2] bg-[#F8FBFF] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#263445] flex items-center gap-1.5">
            <Activity className="h-4 w-4 text-[#2196F3]" />
            Consumo e Limites da Organização
          </h3>
          <div className="text-xs text-[#607286]">
            Mês atual: <strong>{usageSummary.monthlyUsedTokens.toLocaleString("pt-BR")}</strong> /{" "}
            {effectiveMonthlyLimit.toLocaleString("pt-BR")} tokens • Hoje:{" "}
            <strong>{usageSummary.dailyUsedTokens.toLocaleString("pt-BR")}</strong> • Custo est.:{" "}
            <strong>US$ {usageSummary.monthlyCostUsd.toFixed(4)}</strong>
          </div>
        </div>

        <form onSubmit={handleSaveLimits} className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6 items-end rounded-lg bg-white p-4 border border-[#E3EAF2] text-xs">
          <div>
            <label className="block font-medium text-[#4D5E73]">Limite Mensal (tokens)</label>
            <input
              type="number"
              min={1000}
              disabled={!canEditCurrentScope}
              value={monthlyLimit}
              onChange={(e) => setMonthlyLimit(Number(e.target.value))}
              className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1.5"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4D5E73]">Limite Diário (opc.)</label>
            <input
              type="number"
              min={500}
              disabled={!canEditCurrentScope}
              value={dailyLimit}
              onChange={(e) => setDailyLimit(e.target.value)}
              placeholder="Sem limite diário"
              className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1.5"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4D5E73]">Máx. por Solicitação</label>
            <input
              type="number"
              min={256}
              disabled={!canEditCurrentScope}
              value={perRequestLimit}
              onChange={(e) => setPerRequestLimit(Number(e.target.value))}
              className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1.5"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4D5E73]">Diário p/ Usuário (opc.)</label>
            <input
              type="number"
              min={500}
              disabled={!canEditCurrentScope}
              value={perUserDailyLimit}
              onChange={(e) => setPerUserDailyLimit(e.target.value)}
              placeholder="Sem limite"
              className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1.5"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4D5E73]">Alerta (%) / Bloqueio</label>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="number"
                min={10}
                max={100}
                disabled={!canEditCurrentScope}
                value={alertThreshold}
                onChange={(e) => setAlertThreshold(Number(e.target.value))}
                className="w-16 rounded border border-[#D4DFEC] px-2 py-1.5"
              />
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  disabled={!canEditCurrentScope}
                  checked={blockOnLimit}
                  onChange={(e) => setBlockOnLimit(e.target.checked)}
                />
                Bloquear
              </label>
            </div>
          </div>
              {canEditCurrentScope && (
                <Button type="submit" size="sm" disabled={isPending}>
                  Salvar Limites e Políticas
                </Button>
              )}
              <div className="col-span-full grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 pt-2 border-t border-[#E3EAF2]">
                <div>
                  <label className="block font-medium text-[#4D5E73]">Máx. Requisições/Dia</label>
                  <input
                    type="number"
                    min={10}
                    disabled={!canEditCurrentScope}
                    value={maxRequestsPerDay}
                    onChange={(e) => setMaxRequestsPerDay(e.target.value)}
                    placeholder="Sem limite"
                    className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4D5E73]">Concorrência Máx.</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    disabled={!canEditCurrentScope}
                    value={maxConcurrentOps}
                    onChange={(e) => setMaxConcurrentOps(Number(e.target.value))}
                    className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4D5E73]">Contexto Máx. (tokens)</label>
                  <input
                    type="number"
                    min={1024}
                    max={1048576}
                    disabled={!canEditCurrentScope}
                    value={maxContextTokens}
                    onChange={(e) => setMaxContextTokens(Number(e.target.value))}
                    className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4D5E73]">Retenção Conversas (dias)</label>
                  <input
                    type="number"
                    min={7}
                    max={3650}
                    disabled={!canEditCurrentScope}
                    value={retentionConvsDays}
                    onChange={(e) => setRetentionConvsDays(Number(e.target.value))}
                    className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4D5E73]">Retenção Métricas (dias)</label>
                  <input
                    type="number"
                    min={30}
                    max={3650}
                    disabled={!canEditCurrentScope}
                    value={retentionUsageDays}
                    onChange={(e) => setRetentionUsageDays(Number(e.target.value))}
                    className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1.5"
                  />
                </div>
              </div>
            </form>

            {canManageAi && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DCE6F2] bg-white px-3.5 py-2.5 text-xs">
                <div className="text-[#607286]">
                  <strong>Privacidade e Retenção:</strong> aplica limpeza de conversas e métricas acima do prazo configurado (respeitando o teto global).{" "}
                  <strong>Registros de auditoria (`audit_logs`) são preservados integralmente</strong>; não há exclusão automática de backups externos.
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isPending}
                  onClick={handleApplyRetention}
                  className="gap-1.5 shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Aplicar Retenção Agora
                </Button>
              </div>
            )}
          </div>

      {/* KPIs de Desempenho, Custos e Qualidade */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E3EAF2] bg-white p-3.5">
          <div className="text-[11px] font-semibold uppercase text-[#607286] flex items-center gap-1">
            <Gauge className="h-3.5 w-3.5 text-[#2196F3]" /> Disponibilidade / Sucesso
          </div>
          <div className="mt-1 text-lg font-bold text-[#1976D2]">
            {usageSummary.successRatePct}%
          </div>
          <div className="text-[11px] text-[#607286]">
            {usageSummary.completedCount} ok • {usageSummary.failedCount} falhas • {usageSummary.blockedCount} bloqueios
          </div>
        </div>
        <div className="rounded-xl border border-[#E3EAF2] bg-white p-3.5">
          <div className="text-[11px] font-semibold uppercase text-[#607286] flex items-center gap-1">
            <Activity className="h-3.5 w-3.5 text-[#2196F3]" /> Latência Média
          </div>
          <div className="mt-1 text-lg font-bold text-[#263445]">
            {usageSummary.avgLatencyMs !== null ? `${usageSummary.avgLatencyMs} ms` : "—"}
          </div>
          <div className="text-[11px] text-[#607286]">
            Baseado nas chamadas medidas
          </div>
        </div>
        <div className="rounded-xl border border-[#E3EAF2] bg-white p-3.5">
          <div className="text-[11px] font-semibold uppercase text-[#607286] flex items-center gap-1">
            <Coins className="h-3.5 w-3.5 text-[#2196F3]" /> Custo Estimado ({usageSummary.currency})
          </div>
          <div className="mt-1 text-lg font-bold text-[#263445]">
            US$ {usageSummary.monthlyCostUsd.toFixed(4)}
          </div>
          <div className="text-[11px] text-[#607286]">
            Estimativa interna (não é fatura oficial)
          </div>
        </div>
        <div className="rounded-xl border border-[#E3EAF2] bg-white p-3.5">
          <div className="text-[11px] font-semibold uppercase text-[#607286] flex items-center gap-1">
            <ThumbsUp className="h-3.5 w-3.5 text-[#2196F3]" /> Operações & Feedback
          </div>
          <div className="mt-1 text-lg font-bold text-[#263445]">
            {operationsSummary.completed}/{operationsSummary.totalPrepared} ops
          </div>
          <div className="text-[11px] text-[#607286]">
            Feedback: 👍 {feedbackSummary.positive} • 👎 {feedbackSummary.negative}
          </div>
        </div>
      </div>

      {/* Comparativo por Provedor e Usuário */}
      {(usageSummary.byProvider.length > 0 || usageSummary.byUser.length > 0) && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[#E3EAF2] bg-white p-4 space-y-2 text-xs">
            <h4 className="font-semibold text-[#263445]">Consumo por Provedor e Modelo</h4>
            {usageSummary.byModel.map((m) => (
              <div key={`${m.provider}-${m.model}`} className="flex items-center justify-between border-b border-[#EEF3F9] pb-1.5">
                <span className="font-medium text-[#263445]">{m.provider} / {m.model}</span>
                <span className="text-[#4D5E73]">
                  {m.requests} reqs • <strong>{m.tokens.toLocaleString("pt-BR")}</strong> tok • US$ {m.costUsd.toFixed(4)}
                </span>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-[#E3EAF2] bg-white p-4 space-y-2 text-xs">
            <h4 className="font-semibold text-[#263445]">Consumo por Usuário (Organização)</h4>
            {usageSummary.byUser.slice(0, 6).map((u) => (
              <div key={u.userId} className="flex items-center justify-between border-b border-[#EEF3F9] pb-1.5">
                <span className="font-medium text-[#263445] truncate">{u.userName}</span>
                <span className="text-[#4D5E73]">
                  {u.requests} reqs • <strong>{u.tokens.toLocaleString("pt-BR")}</strong> tokens
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Alertas de Governança */}
      <div className="rounded-xl border border-[#E3EAF2] bg-white p-4 space-y-2">
        <h3 className="text-sm font-semibold text-[#263445] flex items-center gap-1.5">
          <AlertTriangle className="h-4 w-4 text-[#2196F3]" />
          Alertas de Governança e Monitoramento ({alerts.length})
        </h3>
        {alerts.length === 0 ? (
          <p className="text-xs text-[#7A8CA0]">Nenhum alerta registrado para esta organização.</p>
        ) : (
          <div className="space-y-2">
            {alerts.slice(0, 10).map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E3EAF2] bg-[#F8FBFF] px-3 py-2 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        a.severity === "critical"
                          ? "danger"
                          : a.severity === "warning"
                          ? "warning"
                          : "info"
                      }
                    >
                      {a.severity}
                    </Badge>
                    <span className="font-semibold text-[#263445]">{a.title}</span>
                    <span className="text-[11px] text-[#7A8CA0]">
                      {new Date(a.created_at).toLocaleString("pt-BR")}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#4D5E73] mt-0.5">{a.description}</div>
                </div>
                {a.status === "open" && canManageAi ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => handleAcknowledgeAlert(a.id)}
                  >
                    Reconhecer
                  </Button>
                ) : (
                  <Badge variant="neutral">{a.status}</Badge>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Painel Global Exclusivo para Admin da Plataforma */}
      {isPlatformAdmin && globalConsolidated && (
        <div className="rounded-xl border border-[#2196F3]/40 bg-[#F5F9FF] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#1976D2] flex items-center gap-1.5">
              <Database className="h-4 w-4" />
              Governança Global Consolidada (Acesso Restrito a Admin Global)
            </h3>
            <div className="text-xs text-[#263445]">
              Orgs ativas no mês: <strong>{globalConsolidated.totalOrganizationsWithUsage}</strong> • Total:{" "}
              <strong>{globalConsolidated.totalTokensMonth.toLocaleString("pt-BR")}</strong> tokens • Est.:{" "}
              <strong>US$ {globalConsolidated.totalCostUsdMonth.toFixed(4)}</strong>
            </div>
          </div>

          {globalConsolidated.byOrganization.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-[#DCE6F2] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FBFF] text-[#607286]">
                  <tr>
                    <th className="px-3 py-2">Organização</th>
                    <th className="px-3 py-2">Requisições (Mês)</th>
                    <th className="px-3 py-2">Tokens (Mês)</th>
                    <th className="px-3 py-2">Custo Est. (USD)</th>
                    <th className="px-3 py-2">Falhas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F9]">
                  {globalConsolidated.byOrganization.map((o) => (
                    <tr key={o.organizationId}>
                      <td className="px-3 py-2 font-medium text-[#263445]">{o.organizationName}</td>
                      <td className="px-3 py-2">{o.requests}</td>
                      <td className="px-3 py-2">{o.tokens.toLocaleString("pt-BR")}</td>
                      <td className="px-3 py-2">US$ {o.costUsd.toFixed(4)}</td>
                      <td className="px-3 py-2">{o.failures}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <form onSubmit={handleSavePricingRate} className="grid grid-cols-1 gap-2 sm:grid-cols-6 items-end rounded-lg border border-[#DCE6F2] bg-white p-3 text-xs">
            <div>
              <label className="block font-medium text-[#4D5E73]">Provedor (Tarifa USD)</label>
              <select
                value={rateProvider}
                onChange={(e) => setRateProvider(e.target.value as AiProviderId)}
                className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1.5"
              >
                <option value="gemini">gemini</option>
                <option value="openai">openai</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-[#4D5E73]">Modelo</label>
              <input
                value={rateModel}
                onChange={(e) => setRateModel(e.target.value)}
                className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1.5"
              />
            </div>
            <div>
              <label className="block font-medium text-[#4D5E73]">Entrada / 1M (USD)</label>
              <input
                type="number"
                step="0.0001"
                value={rateInUsd}
                onChange={(e) => setRateInUsd(e.target.value)}
                className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1.5"
              />
            </div>
            <div>
              <label className="block font-medium text-[#4D5E73]">Saída / 1M (USD)</label>
              <input
                type="number"
                step="0.0001"
                value={rateOutUsd}
                onChange={(e) => setRateOutUsd(e.target.value)}
                className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1.5"
              />
            </div>
            <div>
              <label className="block font-medium text-[#4D5E73]">Nota ({pricingRates.length} tarifas)</label>
              <input
                value={rateNote}
                onChange={(e) => setRateNote(e.target.value)}
                className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1.5"
              />
            </div>
            <Button type="submit" size="sm" disabled={isPending}>
              Salvar Tarifa USD
            </Button>
          </form>
        </div>
      )}

      {/* Controle de Acesso (Técnicos Autorizados) */}
      <div className="rounded-xl border border-[#E3EAF2] bg-white p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#263445] flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#2196F3]" />
              Controle de Acesso ao Enterprise AI
            </h3>
            <p className="text-xs text-[#607286]">
              Proprietários e Administradores têm acesso nativo. Técnicos exigem autorização explícita; usuários comuns não têm acesso.
            </p>
          </div>
          <Badge variant="info" className="gap-1">
            <ShieldCheck className="h-3 w-3" />
            Confirmação obrigatória em mutações
          </Badge>
        </div>

        <div className="space-y-1.5">
          {members.map((m) => {
            const isAdminRole = m.role === "owner" || m.role === "admin";
            const isTechnician = m.role === "technician";
            return (
              <div
                key={m.userId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E3EAF2] bg-[#F8FBFF] px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#263445]">{m.fullName}</span>{" "}
                  <span className="text-[#7A8CA0]">({m.email})</span>{" "}
                  <Badge variant="neutral">{m.role}</Badge>
                </div>
                <div>
                  {isAdminRole ? (
                    <Badge variant="success">Acesso Administrativo Nativo</Badge>
                  ) : isTechnician ? (
                    canManageAi ? (
                      <Button
                        size="sm"
                        variant={m.explicitGrant ? "outline" : "secondary"}
                        disabled={isPending}
                        onClick={() =>
                          handleToggleTechnician(m.userId, !m.explicitGrant, true)
                        }
                        className="text-xs"
                      >
                        {m.explicitGrant ? "Revogar Acesso IA" : "Autorizar Técnico"}
                      </Button>
                    ) : (
                      <Badge variant={m.explicitGrant ? "success" : "neutral"}>
                        {m.explicitGrant ? "Autorizado" : "Não autorizado"}
                      </Badge>
                    )
                  ) : (
                    <Badge variant="neutral">Sem acesso (usuário padrão)</Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Histórico de Utilização */}
      <div>
        <h3 className="text-sm font-semibold text-[#263445] mb-2">
          Histórico de Utilização ({usageSummary.records.length})
        </h3>
        {usageSummary.records.length === 0 ? (
          <p className="text-xs text-[#7A8CA0]">
            Nenhuma solicitação contabilizada para esta organização ainda.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3EAF2] text-[#607286]">
                  <th className="py-2 pr-3">Data</th>
                  <th className="py-2 pr-3">Provedor / Modelo</th>
                  <th className="py-2 pr-3">Operação</th>
                  <th className="py-2 pr-3">Tokens (In/Out/Total)</th>
                  <th className="py-2 pr-3">Origem / Latência</th>
                  <th className="py-2 pr-3">Custo Est. (USD)</th>
                  <th className="py-2 pr-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F9]">
                {usageSummary.records.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3 text-[#607286]">
                      {new Date(r.created_at).toLocaleString("pt-BR")}
                    </td>
                    <td className="py-2 pr-3 font-medium text-[#263445]">
                      {r.provider} / {r.model}
                    </td>
                    <td className="py-2 pr-3 text-[#4D5E73]">{r.operation_type}</td>
                    <td className="py-2 pr-3 text-[#4D5E73]">
                      {r.input_tokens} / {r.output_tokens} / <strong>{r.total_tokens}</strong>
                    </td>
                    <td className="py-2 pr-3 text-[#4D5E73]">
                      <span className="text-[11px]">
                        {r.token_accounting_source === "provider_reported"
                          ? "Real (provedor)"
                          : "Estimativa"}
                      </span>
                      {r.latency_ms ? ` • ${r.latency_ms} ms` : ""}
                    </td>
                    <td className="py-2 pr-3 text-[#4D5E73]">
                      {r.estimated_cost_usd !== null
                        ? `US$ ${Number(r.estimated_cost_usd).toFixed(6)}`
                        : "—"}
                    </td>
                    <td className="py-2 pr-3">
                      <Badge
                        variant={
                          r.status === "completed"
                            ? "success"
                            : r.status === "failed" || r.status === "blocked"
                            ? "danger"
                            : "warning"
                        }
                      >
                        {r.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Histórico de Auditoria Administrativa de IA */}
      <div className="rounded-xl border border-[#E3EAF2] bg-white p-4 space-y-2">
        <h3 className="text-sm font-semibold text-[#263445] flex items-center gap-1.5">
          <History className="h-4 w-4 text-[#2196F3]" />
          Histórico de Governança e Auditoria de IA ({auditHistory.length})
        </h3>
        {auditHistory.length === 0 ? (
          <p className="text-xs text-[#7A8CA0]">Nenhum evento administrativo de IA registrado ainda.</p>
        ) : (
          <div className="space-y-1.5 text-xs">
            {auditHistory.slice(0, 15).map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF3F9] pb-1.5"
              >
                <div>
                  <Badge variant="info" className="mr-2">{ev.action}</Badge>
                  <span className="text-[#263445]">{ev.description}</span>
                </div>
                <span className="text-[11px] text-[#7A8CA0]">
                  {new Date(ev.created_at).toLocaleString("pt-BR")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
