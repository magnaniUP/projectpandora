"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Bot,
  Building2,
  Clock,
  Globe,
  Palette,
  Plug,
  RotateCcw,
  Save,
  ShieldCheck,
  Upload,
} from "lucide-react";
import type {
  ApiKeyDto,
  NotificationPreferenceDto,
  OrganizationSettingsDto,
  PlatformSettingsDto,
  SlaCalendarDto,
  SlaPolicyDto,
  WebhookDeliveryDto,
  WebhookDto,
} from "@/modules/settings/queries";
import {
  resetOrganizationSettingsAction,
  saveNotificationPreferencesAction,
  saveOrganizationSettingsAction,
  savePlatformSettingsAction,
  uploadOrganizationLogoAction,
} from "@/modules/settings/actions";
import { SettingsSlaTab } from "./settings-sla-tab";
import { SettingsIntegrationsTab } from "./settings-integrations-tab";
import { SettingsAiTab } from "./settings-ai-tab";
import type { getAiAdminOverview } from "@/modules/ai/queries";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

type SettingsTab =
  | "general"
  | "organization"
  | "sla"
  | "notifications"
  | "appearance"
  | "integrations"
  | "ai"
  | "security";

interface AuditItem {
  id: string;
  action: string;
  entity_type: string;
  description: string | null;
  created_at: string;
}

export function SettingsManager({
  organizationName,
  userRole,
  isPlatformAdmin,
  canManageOrg,
  canManageSla,
  platformSettings,
  orgSettings,
  slaCalendars,
  slaPolicies,
  orgNotifications,
  userNotifications,
  emailProviderConfigured,
  apiKeys,
  webhooks,
  webhookDeliveries,
  recentAudits,
  aiOverview,
}: {
  organizationName: string;
  userRole: string;
  isPlatformAdmin: boolean;
  canManageOrg: boolean;
  canManageSla: boolean;
  platformSettings: PlatformSettingsDto;
  orgSettings: OrganizationSettingsDto;
  slaCalendars: SlaCalendarDto[];
  slaPolicies: SlaPolicyDto[];
  orgNotifications: NotificationPreferenceDto;
  userNotifications: NotificationPreferenceDto | null;
  emailProviderConfigured: boolean;
  apiKeys: ApiKeyDto[];
  webhooks: WebhookDto[];
  webhookDeliveries: WebhookDeliveryDto[];
  recentAudits: AuditItem[];
  aiOverview: Awaited<ReturnType<typeof getAiAdminOverview>>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<SettingsTab>("organization");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [auditFilterText, setAuditFilterText] = useState("");
  const [auditFilterCategory, setAuditFilterCategory] = useState<"all" | "SEC_" | "AI_" | "AGENT_" | "PLATFORM_">("all");
  const [auditFilterDays, setAuditFilterDays] = useState<number>(0);

  const filteredAudits = recentAudits.filter((au) => {
    if (auditFilterCategory !== "all" && !au.action.startsWith(auditFilterCategory)) {
      return false;
    }
    if (auditFilterDays > 0) {
      const cutoff = Date.now() - auditFilterDays * 86400_000;
      if (new Date(au.created_at).getTime() < cutoff) return false;
    }
    if (auditFilterText.trim()) {
      const q = auditFilterText.trim().toLowerCase();
      return (
        au.action.toLowerCase().includes(q) ||
        (au.description ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  // 1. Global Platform state
  const [platName, setPlatName] = useState(platformSettings.platformDisplayName);
  const [platLang, setPlatLang] = useState(platformSettings.defaultLanguage);
  const [platDateFmt, setPlatDateFmt] = useState(platformSettings.defaultDateFormat);
  const [platTimeFmt, setPlatTimeFmt] = useState<"24h" | "12h">(platformSettings.defaultTimeFormat);
  const [platTz, setPlatTz] = useState(platformSettings.defaultTimezone);
  const [platCompact, setPlatCompact] = useState(platformSettings.compactTables);
  const [platBreadcrumbs, setPlatBreadcrumbs] = useState(platformSettings.showBreadcrumbs);
  const [platSelfOrg, setPlatSelfOrg] = useState(platformSettings.allowSelfOrgCreation);
  const [platSessionMin, setPlatSessionMin] = useState(
    platformSettings.enforceSessionTimeoutMinutes
  );

  // 2. Org & Appearance state
  const [orgDisplayName, setOrgDisplayName] = useState(orgSettings.displayName);
  const [orgLang, setOrgLang] = useState(orgSettings.language);
  const [orgTz, setOrgTz] = useState(orgSettings.timezone);
  const [orgDateFmt, setOrgDateFmt] = useState(orgSettings.dateFormat);
  const [orgTimeFmt, setOrgTimeFmt] = useState<"24h" | "12h">(orgSettings.timeFormat);
  const [orgPrimary, setOrgPrimary] = useState(orgSettings.primaryColor);
  const [orgSecondary, setOrgSecondary] = useState(orgSettings.secondaryColor);
  const [showOrgBadge, setShowOrgBadge] = useState(orgSettings.showOrgBadge);
  const [compactDensity, setCompactDensity] = useState(orgSettings.compactDensity);
  const [autoAssignCis, setAutoAssignCis] = useState(orgSettings.autoAssignAgentCis);
  const [requireChangeApproval, setRequireChangeApproval] = useState(
    orgSettings.requireApprovalForChanges
  );
  const [defaultImpact, setDefaultImpact] = useState<"high" | "medium" | "low">(
    orgSettings.defaultIncidentImpact
  );
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(orgSettings.logoUrl);

  // 4. Notifications state
  const [notifScope, setNotifScope] = useState<"organization" | "user">("organization");
  const currentNotif =
    notifScope === "user" && userNotifications ? userNotifications : orgNotifications;
  const [inAppEnabled, setInAppEnabled] = useState(currentNotif.inAppEnabled);
  const [emailEnabled, setEmailEnabled] = useState(currentNotif.emailEnabled);
  const [notifEvents, setNotifEvents] = useState<Record<string, boolean>>(currentNotif.events);

  function switchNotifScope(scope: "organization" | "user") {
    setNotifScope(scope);
    const src = scope === "user" && userNotifications ? userNotifications : orgNotifications;
    setInAppEnabled(src.inAppEnabled);
    setEmailEnabled(src.emailEnabled);
    setNotifEvents(src.events);
  }

  function handleSavePlatform(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await savePlatformSettingsAction({
        platformDisplayName: platName,
        defaultLanguage: platLang,
        defaultDateFormat: platDateFmt,
        defaultTimeFormat: platTimeFmt,
        defaultTimezone: platTz,
        compactTables: platCompact,
        showBreadcrumbs: platBreadcrumbs,
        allowSelfOrgCreation: platSelfOrg,
        enforceSessionTimeoutMinutes: platSessionMin,
      });
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setFeedback({ type: "success", message: "Configurações globais da plataforma salvas." });
      router.refresh();
    });
  }

  function handleSaveOrg(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await saveOrganizationSettingsAction({
        displayName: orgDisplayName,
        language: orgLang,
        timezone: orgTz,
        dateFormat: orgDateFmt,
        timeFormat: orgTimeFmt,
        primaryColor: orgPrimary,
        secondaryColor: orgSecondary,
        showOrgBadge,
        compactDensity,
        autoAssignAgentCis: autoAssignCis,
        requireApprovalForChanges: requireChangeApproval,
        defaultIncidentImpact: defaultImpact,
      });
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setFeedback({
        type: "success",
        message: `Configurações da organização "${organizationName}" salvas.`,
      });
      router.refresh();
    });
  }

  function handleResetOrg() {
    setFeedback(null);
    startTransition(async () => {
      const res = await resetOrganizationSettingsAction();
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setOrgPrimary("#2196F3");
      setOrgSecondary("#64B5F6");
      setFeedback({
        type: "success",
        message: "Configurações da organização restauradas para o padrão.",
      });
      router.refresh();
    });
  }

  function handleLogoUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await uploadOrganizationLogoAction(formData);
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setLogoPreviewUrl(res.logoUrl);
      setFeedback({ type: "success", message: "Logotipo da organização atualizado." });
      router.refresh();
    });
  }

  function handleSaveNotifications(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await saveNotificationPreferencesAction({
        scope: notifScope,
        inAppEnabled,
        emailEnabled,
        events: notifEvents,
      });
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setFeedback({ type: "success", message: "Preferências de notificação salvas." });
      router.refresh();
    });
  }

  const tabs: Array<{ id: SettingsTab; label: string; icon: React.ReactNode }> = [
    { id: "general", label: "Geral (Global)", icon: <Globe className="h-4 w-4" /> },
    { id: "organization", label: "Organização", icon: <Building2 className="h-4 w-4" /> },
    { id: "sla", label: "SLA e Horários", icon: <Clock className="h-4 w-4" /> },
    { id: "notifications", label: "Notificações", icon: <Bell className="h-4 w-4" /> },
    { id: "appearance", label: "Aparência", icon: <Palette className="h-4 w-4" /> },
    { id: "integrations", label: "Integrações & API", icon: <Plug className="h-4 w-4" /> },
    { id: "ai", label: "Enterprise AI", icon: <Bot className="h-4 w-4" /> },
    { id: "security", label: "Segurança & Auditoria", icon: <ShieldCheck className="h-4 w-4" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Real Status Strip */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#263445]">
            Configurações da Plataforma
          </h1>
          <p className="mt-1 text-sm text-[#607286]">
            Administre preferências globais, organização ativa (<strong>{organizationName}</strong>), SLAs, notificações, identidade visual e integrações.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="info">Organização: {organizationName}</Badge>
          <Badge variant={isPlatformAdmin ? "success" : "neutral"}>
            {isPlatformAdmin ? "Admin Global" : `Papel na Org: ${userRole}`}
          </Badge>
        </div>
      </div>

      {/* Real Status Panel (replaces old Etapa 01 placeholder) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="border border-[#E3EAF2] bg-white p-3.5">
          <div className="text-xs text-[#607286]">Configuração da Organização</div>
          <div className="mt-1 text-sm font-bold text-[#263445]">
            {orgSettings.updatedAt ? "Persistida" : "Padrão Inicial"}
          </div>
          <div className="text-[11px] text-[#7A8CA0]">
            {orgSettings.updatedAt
              ? new Date(orgSettings.updatedAt).toLocaleString("pt-BR")
              : "Sem customizações salvas"}
          </div>
        </Card>
        <Card className="border border-[#E3EAF2] bg-white p-3.5">
          <div className="text-xs text-[#607286]">SLA &amp; Calendários</div>
          <div className="mt-1 text-sm font-bold text-[#263445]">
            {slaPolicies.filter((p) => p.isActive).length} política(s) •{" "}
            {slaCalendars.filter((c) => c.isActive).length} calendário(s)
          </div>
          <div className="text-[11px] text-[#7A8CA0]">Integrado a Incidentes</div>
        </Card>
        <Card className="border border-[#E3EAF2] bg-white p-3.5">
          <div className="text-xs text-[#607286]">Provedor de E-mail</div>
          <div className="mt-1 text-sm font-bold text-[#263445]">
            {emailProviderConfigured ? "Configurado" : "Não configurado"}
          </div>
          <div className="text-[11px] text-[#7A8CA0]">
            {emailProviderConfigured ? "SMTP/Resend ativo" : "SMTP_HOST / RESEND_API_KEY ausente"}
          </div>
        </Card>
        <Card className="border border-[#E3EAF2] bg-white p-3.5">
          <div className="text-xs text-[#607286]">Integrações Ativas</div>
          <div className="mt-1 text-sm font-bold text-[#263445]">
            {apiKeys.filter((k) => !k.revokedAt).length} API Key(s) •{" "}
            {webhooks.filter((w) => w.isActive).length} Webhook(s)
          </div>
          <div className="text-[11px] text-[#7A8CA0]">Escopo Multi-Tenant</div>
        </Card>
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.type} message={feedback.message} />
      )}

      <Card className="border border-[#E3EAF2] bg-white">
        <div className="flex flex-wrap gap-1 border-b border-[#E3EAF2] px-4 pt-3">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-t-lg px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-b-2 border-[#2196F3] text-[#1976D2] bg-[#F5F9FF]"
                    : "text-[#607286] hover:text-[#263445] hover:bg-[#F8FBFF]"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5">
          {/* 1. GERAL (GLOBAL) */}
          {activeTab === "general" && (
            <form onSubmit={handleSavePlatform} className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[#263445]">
                    Configurações Globais da Plataforma
                  </h2>
                  <p className="text-xs text-[#607286]">
                    Aplicadas como padrão global. Somente Administradores Globais da Plataforma podem editar.
                  </p>
                </div>
                <Badge variant={isPlatformAdmin ? "success" : "warning"}>
                  {isPlatformAdmin ? "Edição liberada (Admin Global)" : "Somente leitura"}
                </Badge>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                <div>
                  <label className="block font-medium text-[#4D5E73]">Nome da Plataforma</label>
                  <input
                    type="text"
                    disabled={!isPlatformAdmin}
                    value={platName}
                    onChange={(e) => setPlatName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-3 py-2 disabled:bg-[#F5F7FA]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4D5E73]">Idioma Padrão</label>
                  <select
                    disabled={!isPlatformAdmin}
                    value={platLang}
                    onChange={(e) => setPlatLang(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-3 py-2 disabled:bg-[#F5F7FA]"
                  >
                    <option value="pt-BR">Português (Brasil)</option>
                    <option value="en-US">English (US)</option>
                    <option value="es-ES">Español</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#4D5E73]">Fuso Horário Padrão</label>
                  <select
                    disabled={!isPlatformAdmin}
                    value={platTz}
                    onChange={(e) => setPlatTz(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-3 py-2 disabled:bg-[#F5F7FA]"
                  >
                    <option value="America/Sao_Paulo">America/Sao_Paulo</option>
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">America/New_York</option>
                    <option value="Europe/Lisbon">Europe/Lisbon</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#4D5E73]">Formato de Data</label>
                  <select
                    disabled={!isPlatformAdmin}
                    value={platDateFmt}
                    onChange={(e) => setPlatDateFmt(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-3 py-2 disabled:bg-[#F5F7FA]"
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#4D5E73]">Formato de Hora</label>
                  <select
                    disabled={!isPlatformAdmin}
                    value={platTimeFmt}
                    onChange={(e) => setPlatTimeFmt(e.target.value as "24h" | "12h")}
                    className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-3 py-2 disabled:bg-[#F5F7FA]"
                  >
                    <option value="24h">24 horas</option>
                    <option value="12h">12 horas (AM/PM)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#4D5E73]">Timeout de Sessão (min)</label>
                  <input
                    type="number"
                    min={15}
                    max={1440}
                    disabled={!isPlatformAdmin}
                    value={platSessionMin}
                    onChange={(e) => setPlatSessionMin(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-3 py-2 disabled:bg-[#F5F7FA]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-xs">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    disabled={!isPlatformAdmin}
                    checked={platCompact}
                    onChange={(e) => setPlatCompact(e.target.checked)}
                  />
                  Tabelas compactas por padrão
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    disabled={!isPlatformAdmin}
                    checked={platBreadcrumbs}
                    onChange={(e) => setPlatBreadcrumbs(e.target.checked)}
                  />
                  Exibir trilha de navegação
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    disabled={!isPlatformAdmin}
                    checked={platSelfOrg}
                    onChange={(e) => setPlatSelfOrg(e.target.checked)}
                  />
                  Permitir autoatendimento de nova organização
                </label>
              </div>

              {isPlatformAdmin && (
                <div className="flex justify-end">
                  <Button type="submit" disabled={isPending} className="gap-1.5">
                    <Save className="h-4 w-4" />
                    Salvar Configurações Globais
                  </Button>
                </div>
              )}
            </form>
          )}

          {/* 2. ORGANIZAÇÃO */}
          {activeTab === "organization" && (
            <form onSubmit={handleSaveOrg} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#263445]">
                    Configurações da Organização ({organizationName})
                  </h2>
                  <p className="text-xs text-[#607286]">
                    Preferências regionais e operacionais isoladas exclusivamente para esta organização.
                  </p>
                </div>
                <Badge variant="info">Escopo: Tenant Atual</Badge>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                <div>
                  <label className="block font-medium text-[#4D5E73]">Idioma</label>
                  <select
                    disabled={!canManageOrg}
                    value={orgLang}
                    onChange={(e) => setOrgLang(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-3 py-2 disabled:bg-[#F5F7FA]"
                  >
                    <option value="pt-BR">Português (Brasil)</option>
                    <option value="en-US">English (US)</option>
                    <option value="es-ES">Español</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#4D5E73]">Fuso Horário</label>
                  <select
                    disabled={!canManageOrg}
                    value={orgTz}
                    onChange={(e) => setOrgTz(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-3 py-2 disabled:bg-[#F5F7FA]"
                  >
                    <option value="America/Sao_Paulo">America/Sao_Paulo</option>
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">America/New_York</option>
                    <option value="Europe/Lisbon">Europe/Lisbon</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#4D5E73]">Formato de Data</label>
                  <select
                    disabled={!canManageOrg}
                    value={orgDateFmt}
                    onChange={(e) => setOrgDateFmt(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-3 py-2 disabled:bg-[#F5F7FA]"
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#4D5E73]">Formato de Hora</label>
                  <select
                    disabled={!canManageOrg}
                    value={orgTimeFmt}
                    onChange={(e) => setOrgTimeFmt(e.target.value as "24h" | "12h")}
                    className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-3 py-2 disabled:bg-[#F5F7FA]"
                  >
                    <option value="24h">24 horas</option>
                    <option value="12h">12 horas</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#4D5E73]">
                    Impacto Padrão de Incidentes
                  </label>
                  <select
                    disabled={!canManageOrg}
                    value={defaultImpact}
                    onChange={(e) =>
                      setDefaultImpact(e.target.value as "high" | "medium" | "low")
                    }
                    className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-3 py-2 disabled:bg-[#F5F7FA]"
                  >
                    <option value="high">Alto</option>
                    <option value="medium">Médio</option>
                    <option value="low">Baixo</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-xs">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    disabled={!canManageOrg}
                    checked={autoAssignCis}
                    onChange={(e) => setAutoAssignCis(e.target.checked)}
                  />
                  Vincular automaticamente CIs já reconciliados pelo Agente
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    disabled={!canManageOrg}
                    checked={requireChangeApproval}
                    onChange={(e) => setRequireChangeApproval(e.target.checked)}
                  />
                  Exigir aprovação CAB para mudanças normais
                </label>
              </div>

              {canManageOrg && (
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isPending}
                    onClick={handleResetOrg}
                    className="gap-1.5"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Restaurar Padrões
                  </Button>
                  <Button type="submit" disabled={isPending} className="gap-1.5">
                    <Save className="h-4 w-4" />
                    Salvar Organização
                  </Button>
                </div>
              )}
            </form>
          )}

          {/* 3. SLA E HORÁRIOS */}
          {activeTab === "sla" && (
            <SettingsSlaTab
              calendars={slaCalendars}
              policies={slaPolicies}
              canManageSla={canManageSla}
              onFeedback={setFeedback}
            />
          )}

          {/* 4. NOTIFICAÇÕES */}
          {activeTab === "notifications" && (
            <form onSubmit={handleSaveNotifications} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#263445]">
                    Preferências de Notificação
                  </h2>
                  <p className="text-xs text-[#607286]">
                    Configure alertas internos da plataforma e status real de envio por e-mail.
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={notifScope === "organization" ? "primary" : "secondary"}
                    onClick={() => switchNotifScope("organization")}
                  >
                    Organização
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={notifScope === "user" ? "primary" : "secondary"}
                    onClick={() => switchNotifScope("user")}
                  >
                    Meu Usuário
                  </Button>
                </div>
              </div>

              {!emailProviderConfigured && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
                  <strong>Provedor de E-mail não configurado no servidor:</strong> variáveis{" "}
                  <code>SMTP_HOST</code> ou <code>RESEND_API_KEY</code> não estão definidas. O envio de e-mails permanece desabilitado para evitar falsas confirmações; alertas dentro da plataforma funcionam normalmente.
                </div>
              )}

              <div className="flex flex-wrap gap-6 text-xs">
                <label className="flex items-center gap-2 font-medium text-[#263445]">
                  <input
                    type="checkbox"
                    checked={inAppEnabled}
                    onChange={(e) => setInAppEnabled(e.target.checked)}
                  />
                  Notificações dentro da plataforma (In-App)
                </label>
                <label className="flex items-center gap-2 font-medium text-[#263445]">
                  <input
                    type="checkbox"
                    disabled={!emailProviderConfigured}
                    checked={emailEnabled}
                    onChange={(e) => setEmailEnabled(e.target.checked)}
                  />
                  Notificações por E-mail {!emailProviderConfigured && "(requer SMTP/Resend)"}
                </label>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs rounded-xl border border-[#E3EAF2] bg-[#F8FBFF] p-4">
                {[
                  ["incident_created", "Abertura de novos incidentes"],
                  ["incident_assigned", "Atribuição de incidentes"],
                  ["sla_at_risk", "Alertas de SLA próximo do vencimento"],
                  ["sla_breached", "Alertas de SLA violado"],
                  ["change_requested", "Notificações de mudanças (CAB)"],
                  ["approval_pending", "Aprovações pendentes"],
                  ["problem_created", "Registro de novos problemas / KEDB"],
                  ["admin_security", "Eventos administrativos e segurança"],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(notifEvents[key])}
                      onChange={(e) =>
                        setNotifEvents((prev) => ({
                          ...prev,
                          [key]: e.target.checked,
                        }))
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>

              {(notifScope === "user" || canManageOrg) && (
                <div className="flex justify-end">
                  <Button type="submit" disabled={isPending} className="gap-1.5">
                    <Save className="h-4 w-4" />
                    Salvar Notificações
                  </Button>
                </div>
              )}
            </form>
          )}

          {/* 5. APARÊNCIA E PERSONALIZAÇÃO */}
          {activeTab === "appearance" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <form onSubmit={handleSaveOrg} className="space-y-4 text-xs">
                  <h2 className="text-sm font-semibold text-[#263445]">
                    Identidade Visual da Organização
                  </h2>
                  <div>
                    <label className="block font-medium text-[#4D5E73]">
                      Nome de Exibição na Sidebar
                    </label>
                    <input
                      type="text"
                      disabled={!canManageOrg}
                      value={orgDisplayName}
                      onChange={(e) => setOrgDisplayName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-3 py-2"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-[#4D5E73]">
                        Cor Principal (#RRGGBB)
                      </label>
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="color"
                          disabled={!canManageOrg}
                          value={orgPrimary}
                          onChange={(e) => setOrgPrimary(e.target.value)}
                          className="h-9 w-12 rounded border border-[#D4DFEC]"
                        />
                        <input
                          type="text"
                          disabled={!canManageOrg}
                          value={orgPrimary}
                          onChange={(e) => setOrgPrimary(e.target.value)}
                          className="w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-medium text-[#4D5E73]">
                        Cor Secundária (#RRGGBB)
                      </label>
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="color"
                          disabled={!canManageOrg}
                          value={orgSecondary}
                          onChange={(e) => setOrgSecondary(e.target.value)}
                          className="h-9 w-12 rounded border border-[#D4DFEC]"
                        />
                        <input
                          type="text"
                          disabled={!canManageOrg}
                          value={orgSecondary}
                          onChange={(e) => setOrgSecondary(e.target.value)}
                          className="w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        disabled={!canManageOrg}
                        checked={showOrgBadge}
                        onChange={(e) => setShowOrgBadge(e.target.checked)}
                      />
                      Exibir identificação da organização
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        disabled={!canManageOrg}
                        checked={compactDensity}
                        onChange={(e) => setCompactDensity(e.target.checked)}
                      />
                      Densidade compacta
                    </label>
                  </div>
                  {canManageOrg && (
                    <Button type="submit" disabled={isPending} className="gap-1.5">
                      <Save className="h-4 w-4" />
                      Aplicar Aparência
                    </Button>
                  )}
                </form>

                {/* Live Preview + Logo Upload */}
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#E3EAF2] bg-[#F8FBFF] p-4">
                    <div className="text-xs font-semibold text-[#263445] mb-2">
                      Prévia Visual (somente organização {organizationName})
                    </div>
                    <div
                      style={{
                        background: `linear-gradient(to bottom, ${orgPrimary}, #1976D2)`,
                      }}
                      className="flex items-center gap-3 rounded-xl p-3 text-white shadow-sm"
                    >
                      <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-white text-[#1976D2]">
                        {logoPreviewUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={logoPreviewUrl}
                            alt="Prévia logo"
                            className="h-full w-full object-contain p-0.5"
                          />
                        ) : (
                          <Building2 className="h-5 w-5" />
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-bold">{orgDisplayName || organizationName}</div>
                        <div className="text-[11px] opacity-90">ITSM &amp; CMDB Multi-Tenant</div>
                      </div>
                    </div>
                  </div>

                  {canManageOrg && (
                    <form
                      onSubmit={handleLogoUpload}
                      className="rounded-xl border border-[#E3EAF2] bg-white p-4 space-y-3 text-xs"
                    >
                      <div className="font-semibold text-[#263445]">
                        Upload de Logotipo (PNG, JPEG ou WEBP — máx. 1 MB)
                      </div>
                      <input
                        type="file"
                        name="logo"
                        accept="image/png,image/jpeg,image/webp"
                        required
                        className="block w-full text-xs text-[#607286]"
                      />
                      <Button type="submit" size="sm" disabled={isPending} className="gap-1.5">
                        <Upload className="h-3.5 w-3.5" />
                        Enviar Logotipo
                      </Button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 6. INTEGRAÇÕES & WEBHOOKS */}
          {activeTab === "integrations" && (
            <SettingsIntegrationsTab
              apiKeys={apiKeys}
              webhooks={webhooks}
              deliveries={webhookDeliveries}
              canManage={canManageOrg}
              onFeedback={setFeedback}
            />
          )}

          {/* 6.5 ENTERPRISE AI */}
          {activeTab === "ai" && (
            <SettingsAiTab
              isPlatformAdmin={isPlatformAdmin}
              canManageAi={aiOverview.canManageAi}
              providers={aiOverview.providers}
              globalLimits={aiOverview.globalLimits}
              orgLimits={aiOverview.orgLimits}
              pricingRates={aiOverview.pricingRates}
              usageSummary={aiOverview.usageSummary}
              operationsSummary={aiOverview.operationsSummary}
              feedbackSummary={aiOverview.feedbackSummary}
              alerts={aiOverview.alerts}
              auditHistory={aiOverview.auditHistory}
              globalConsolidated={aiOverview.globalConsolidated}
              members={aiOverview.members}
              onFeedback={setFeedback}
            />
          )}

          {/* 7. SEGURANÇA E AUDITORIA */}
          {activeTab === "security" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                <div className="rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] p-3.5">
                  <div className="font-semibold text-[#1976D2]">Headers HTTP & CSP</div>
                  <div className="mt-1 font-bold text-[#263445]">Ativos no Servidor</div>
                  <p className="mt-1 text-[11px] text-[#607286]">
                    <code>X-Frame-Options: DENY</code>, <code>nosniff</code>, <code>Referrer-Policy</code>, <code>Permissions-Policy</code> e <code>CSP</code>.
                  </p>
                </div>
                <div className="rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] p-3.5">
                  <div className="font-semibold text-[#1976D2]">Multi-Tenant & Auditoria</div>
                  <div className="mt-1 font-bold text-[#263445]">RLS + Append-Only</div>
                  <p className="mt-1 text-[11px] text-[#607286]">
                    <code>audit_logs</code> permite apenas <code>SELECT</code> e <code>INSERT</code> para autenticados, com sanitização de segredos.
                  </p>
                </div>
                <div className="rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] p-3.5">
                  <div className="font-semibold text-[#1976D2]">Agentes & Enterprise AI</div>
                  <div className="mt-1 font-bold text-[#263445]">Anti-Replay + Hash</div>
                  <p className="mt-1 text-[11px] text-[#607286]">
                    Agentes validam Bearer SHA-256 + timestamp/nonce. Escritas de IA exigem confirmação com hash e uso único.
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                  <div className="font-semibold text-amber-900">Dependências (npm audit)</div>
                  <div className="mt-1 font-bold text-amber-950">2 achados transitivos</div>
                  <p className="mt-1 text-[11px] text-amber-800">
                    <code>postcss &lt;= 8.5.22</code> via <code>next@15.5.29</code> (1 high, 1 moderate). Correção requer upgrade major Next 16.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                <div className="rounded-xl border border-[#E3EAF2] bg-[#F8FBFF] p-4">
                  <div className="font-semibold text-[#263445]">
                    Controle de Acesso e Isolamento Multi-Tenant
                  </div>
                  <ul className="mt-2 space-y-1 text-[#607286] list-disc pl-4">
                    <li>
                      <strong>Platform Owner / Admin Global:</strong> único perfil autorizado a alterar{" "}
                      <code>platform_settings</code> (protegido via RLS e trigger único no banco).
                    </li>
                    <li>
                      <strong>Owner / Admin da Organização:</strong> gerenciam preferências, aparência, notificações, API Keys e Webhooks do tenant ativo.
                    </li>
                    <li>
                      <strong>Manager:</strong> leitura de configurações e gestão de SLA/calendários.
                    </li>
                    <li>
                      <strong>Demais papéis:</strong> sem acesso administrativo de escrita; RLS bloqueia acesso cruzado entre organizações.
                    </li>
                  </ul>
                </div>
                <div className="rounded-xl border border-[#E3EAF2] bg-[#F8FBFF] p-4">
                  <div className="font-semibold text-[#263445]">
                    Proteção de Segredos e Voz
                  </div>
                  <p className="mt-2 text-[#607286]">
                    API Keys, credenciais de IA e segredos de Webhooks são protegidos por SHA-256 / AES-256-GCM exclusivamente no servidor. Áudio de voz é transcrito em memória sem armazenamento permanente.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#263445]">
                    Trilha de Auditoria e Eventos de Segurança ({filteredAudits.length})
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <input
                      type="search"
                      value={auditFilterText}
                      onChange={(e) => setAuditFilterText(e.target.value)}
                      placeholder="Buscar ação ou descrição..."
                      className="rounded-lg border border-[#D4DFEC] bg-white px-2.5 py-1 text-xs"
                    />
                    <select
                      value={auditFilterCategory}
                      onChange={(e) =>
                        setAuditFilterCategory(
                          e.target.value as "all" | "SEC_" | "AI_" | "AGENT_" | "PLATFORM_"
                        )
                      }
                      className="rounded-lg border border-[#D4DFEC] bg-white px-2 py-1 text-xs"
                    >
                      <option value="all">Todas categorias</option>
                      <option value="SEC_">Segurança (SEC_)</option>
                      <option value="AI_">Enterprise AI (AI_)</option>
                      <option value="AGENT_">Agentes (AGENT_)</option>
                      <option value="PLATFORM_">Plataforma (PLATFORM_)</option>
                    </select>
                    <select
                      value={auditFilterDays}
                      onChange={(e) => setAuditFilterDays(Number(e.target.value))}
                      className="rounded-lg border border-[#D4DFEC] bg-white px-2 py-1 text-xs"
                    >
                      <option value={0}>Todo o histórico</option>
                      <option value={1}>Últimas 24h</option>
                      <option value={7}>Últimos 7 dias</option>
                      <option value={30}>Últimos 30 dias</option>
                    </select>
                  </div>
                </div>
                {filteredAudits.length === 0 ? (
                  <p className="text-xs text-[#7A8CA0]">
                    Nenhum evento encontrado para os filtros aplicados.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {filteredAudits.map((au) => (
                      <div
                        key={au.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E3EAF2] bg-[#F8FBFF] px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-mono font-semibold text-[#1976D2]">
                            {au.action}
                          </span>{" "}
                          <span className="text-[#263445]">{au.description}</span>
                        </div>
                        <span className="text-[11px] text-[#7A8CA0]">
                          {new Date(au.created_at).toLocaleString("pt-BR")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
