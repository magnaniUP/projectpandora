"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import {
  checkIsPlatformAdmin,
  decryptSecret,
  encryptSecret,
  validateBrandHexColor,
  validateWebhookUrl,
} from "@/lib/settings/security";
import type { IncidentPriority } from "@/types/database";

export async function savePlatformSettingsAction(input: {
  platformDisplayName: string;
  defaultLanguage: string;
  defaultDateFormat: string;
  defaultTimeFormat: "24h" | "12h";
  defaultTimezone: string;
  compactTables: boolean;
  showBreadcrumbs: boolean;
  allowSelfOrgCreation: boolean;
  enforceSessionTimeoutMinutes: number;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_platform_admin")
    .eq("id", ctx.user.id)
    .maybeSingle();

  if (!checkIsPlatformAdmin(profile?.is_platform_admin, ctx.user.email)) {
    return {
      ok: false as const,
      error: "Apenas Administradores Globais da Plataforma podem alterar configurações globais.",
    };
  }

  const displayName = input.platformDisplayName.trim();
  if (!displayName) {
    return { ok: false as const, error: "Nome de exibição da plataforma é obrigatório." };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("platform_settings")
    .update({
      platform_display_name: displayName.slice(0, 120),
      default_language: input.defaultLanguage,
      default_date_format: input.defaultDateFormat,
      default_time_format: input.defaultTimeFormat,
      default_timezone: input.defaultTimezone,
      presentation_preferences: {
        compactTables: input.compactTables,
        showBreadcrumbs: input.showBreadcrumbs,
      },
      operational_settings: {
        allowSelfOrgCreation: input.allowSelfOrgCreation,
        enforceSessionTimeoutMinutes: Math.max(
          15,
          Math.min(1440, input.enforceSessionTimeoutMinutes)
        ),
      },
      updated_by: ctx.user.id,
    })
    .eq("id", "global");

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: ctx.activeOrganization.id,
    userId: ctx.user.id,
    action: "PLATFORM_SETTINGS_UPDATED",
    entityType: "platform_settings",
    description: "Configurações globais da plataforma atualizadas.",
  });

  revalidatePath("/settings");
  return { ok: true as const };
}

export async function saveOrganizationSettingsAction(input: {
  displayName: string;
  language: string;
  timezone: string;
  dateFormat: string;
  timeFormat: "24h" | "12h";
  primaryColor: string;
  secondaryColor: string;
  showOrgBadge: boolean;
  compactDensity: boolean;
  autoAssignAgentCis: boolean;
  requireApprovalForChanges: boolean;
  defaultIncidentImpact: "high" | "medium" | "low";
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "settings:manage")) {
    return { ok: false as const, error: "Sem permissão para alterar configurações da organização." };
  }

  const primaryCheck = validateBrandHexColor(input.primaryColor);
  if (!primaryCheck.ok) return primaryCheck;

  const secondaryClean = input.secondaryColor.trim().toUpperCase();
  if (!/^#[0-9A-F]{6}$/.test(secondaryClean)) {
    return { ok: false as const, error: "Cor secundária hexadecimal inválida." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("organization_settings").upsert(
    {
      organization_id: orgId,
      display_name: input.displayName.trim().slice(0, 120) || ctx.activeOrganization.name,
      language: input.language,
      timezone: input.timezone,
      date_format: input.dateFormat,
      time_format: input.timeFormat,
      primary_color: primaryCheck.hex,
      secondary_color: secondaryClean,
      presentation_preferences: {
        showOrgBadge: input.showOrgBadge,
        compactDensity: input.compactDensity,
      },
      operational_params: {
        autoAssignAgentCis: input.autoAssignAgentCis,
        requireApprovalForChanges: input.requireApprovalForChanges,
        defaultIncidentImpact: input.defaultIncidentImpact,
      },
      updated_by: ctx.user.id,
    },
    { onConflict: "organization_id" }
  );

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "ORG_SETTINGS_UPDATED",
    entityType: "organization_settings",
    entityId: orgId,
    description: `Configurações da organização "${ctx.activeOrganization.name}" atualizadas.`,
  });

  revalidatePath("/settings");
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function resetOrganizationSettingsAction() {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "settings:manage")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("organization_settings").upsert(
    {
      organization_id: orgId,
      display_name: ctx.activeOrganization.name,
      language: "pt-BR",
      timezone: "America/Sao_Paulo",
      date_format: "DD/MM/YYYY",
      time_format: "24h",
      primary_color: "#2196F3",
      secondary_color: "#64B5F6",
      presentation_preferences: { showOrgBadge: true, compactDensity: false },
      operational_params: {
        autoAssignAgentCis: false,
        requireApprovalForChanges: true,
        defaultIncidentImpact: "medium",
      },
      updated_by: ctx.user.id,
    },
    { onConflict: "organization_id" }
  );

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "ORG_SETTINGS_RESET",
    entityType: "organization_settings",
    entityId: orgId,
    description: "Configurações da organização restauradas para o padrão.",
  });

  revalidatePath("/settings");
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function uploadOrganizationLogoAction(formData: FormData) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "settings:manage")) {
    return { ok: false as const, error: "Sem permissão para enviar logotipo." };
  }

  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false as const, error: "Selecione um arquivo de imagem." };
  }
  if (file.size > 1024 * 1024) {
    return { ok: false as const, error: "O logotipo deve ter no máximo 1 MB." };
  }

  const allowedTypes: Record<string, string> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
  };
  const ext = allowedTypes[file.type];
  if (!ext) {
    return { ok: false as const, error: "Formato inválido. Use PNG, JPEG ou WEBP." };
  }

  const orgId = ctx.activeOrganization.id;
  const admin = createSupabaseAdminClient();
  const storagePath = `${orgId}/logo-${Date.now()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadErr } = await admin.storage
    .from("organization-assets")
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadErr) {
    return { ok: false as const, error: `Falha no upload: ${uploadErr.message}` };
  }

  const { data: pubData } = admin.storage
    .from("organization-assets")
    .getPublicUrl(storagePath);

  const logoUrl = pubData.publicUrl;

  await Promise.all([
    admin.from("organization_settings").upsert(
      {
        organization_id: orgId,
        logo_url: logoUrl,
        updated_by: ctx.user.id,
      },
      { onConflict: "organization_id" }
    ),
    admin.from("organizations").update({ logo_url: logoUrl }).eq("id", orgId),
  ]);

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "ORG_LOGO_UPDATED",
    entityType: "organization_settings",
    entityId: orgId,
    description: "Logotipo da organização atualizado.",
  });

  revalidatePath("/settings");
  revalidatePath("/", "layout");
  return { ok: true as const, logoUrl };
}

export async function saveSlaCalendarAction(input: {
  id?: string;
  name: string;
  description?: string;
  timezone: string;
  businessDays: number[];
  startHour: number;
  endHour: number;
  lunchStart?: string;
  lunchEnd?: string;
  holidays: Array<{ date: string; name: string }>;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  const canSla =
    hasPermission(ctx.activeOrganization.role, "incidents:manage_sla") ||
    hasPermission(ctx.activeOrganization.role, "settings:manage");
  if (!canSla) {
    return { ok: false as const, error: "Sem permissão para gerenciar calendários de SLA." };
  }

  if (!input.name.trim()) {
    return { ok: false as const, error: "Nome do calendário é obrigatório." };
  }
  if (input.endHour <= input.startHour) {
    return { ok: false as const, error: "Hora de término deve ser maior que a de início." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const lunchBreak =
    input.lunchStart && input.lunchEnd
      ? { start: input.lunchStart, end: input.lunchEnd }
      : null;

  if (input.id) {
    const { error } = await supabase
      .from("sla_calendars")
      .update({
        name: input.name.trim(),
        description: input.description?.trim() || null,
        timezone: input.timezone,
        business_days: input.businessDays,
        start_hour: input.startHour,
        end_hour: input.endHour,
        lunch_break: lunchBreak,
        holidays: input.holidays,
        updated_by: ctx.user.id,
      })
      .eq("id", input.id)
      .eq("organization_id", orgId);

    if (error) return { ok: false as const, error: error.message };
  } else {
    const { error } = await supabase.from("sla_calendars").insert({
      organization_id: orgId,
      name: input.name.trim(),
      description: input.description?.trim() || null,
      timezone: input.timezone,
      business_days: input.businessDays,
      start_hour: input.startHour,
      end_hour: input.endHour,
      lunch_break: lunchBreak,
      holidays: input.holidays,
      created_by: ctx.user.id,
      updated_by: ctx.user.id,
    });

    if (error) return { ok: false as const, error: error.message };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: input.id ? "SLA_CALENDAR_UPDATED" : "SLA_CALENDAR_CREATED",
    entityType: "sla_calendar",
    entityId: input.id,
    description: `Calendário de atendimento "${input.name.trim()}" salvo.`,
  });

  revalidatePath("/settings");
  return { ok: true as const };
}

export async function toggleSlaCalendarAction(calendarId: string, isActive: boolean) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  const canSla =
    hasPermission(ctx.activeOrganization.role, "incidents:manage_sla") ||
    hasPermission(ctx.activeOrganization.role, "settings:manage");
  if (!canSla) return { ok: false as const, error: "Sem permissão." };

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("sla_calendars")
    .update({ is_active: isActive, updated_by: ctx.user.id })
    .eq("id", calendarId)
    .eq("organization_id", orgId);

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "SLA_CALENDAR_TOGGLED",
    entityType: "sla_calendar",
    entityId: calendarId,
    description: `Calendário ${isActive ? "ativado" : "desativado"}.`,
  });

  revalidatePath("/settings");
  return { ok: true as const };
}

export async function saveSlaPolicyAction(input: {
  id?: string;
  name: string;
  description?: string;
  priority: IncidentPriority;
  firstResponseMinutes: number;
  resolutionMinutes: number;
  calendarType: "24x7" | "business_hours";
  calendarId?: string | null;
  businessStartHour: number;
  businessEndHour: number;
  businessDays: number[];
  isActive: boolean;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  const canSla =
    hasPermission(ctx.activeOrganization.role, "incidents:manage_sla") ||
    hasPermission(ctx.activeOrganization.role, "settings:manage");
  if (!canSla) return { ok: false as const, error: "Sem permissão para gerenciar SLA." };

  if (!input.name.trim()) {
    return { ok: false as const, error: "Nome da política de SLA é obrigatório." };
  }
  if (input.firstResponseMinutes < 1 || input.resolutionMinutes < input.firstResponseMinutes) {
    return {
      ok: false as const,
      error: "Tempo de resolução deve ser maior ou igual ao de primeira resposta.",
    };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  if (input.id) {
    const { data: current } = await supabase
      .from("incident_sla_policies")
      .select("version")
      .eq("id", input.id)
      .eq("organization_id", orgId)
      .maybeSingle();

    const nextVersion = (current?.version ?? 1) + 1;
    const { error } = await supabase
      .from("incident_sla_policies")
      .update({
        name: input.name.trim(),
        description: input.description?.trim() || null,
        priority: input.priority,
        first_response_minutes: input.firstResponseMinutes,
        resolution_minutes: input.resolutionMinutes,
        calendar_type: input.calendarType,
        calendar_id: input.calendarId || null,
        business_start_hour: input.businessStartHour,
        business_end_hour: input.businessEndHour,
        business_days: input.businessDays,
        version: nextVersion,
        is_active: input.isActive,
      })
      .eq("id", input.id)
      .eq("organization_id", orgId);

    if (error) return { ok: false as const, error: error.message };
  } else {
    const { error } = await supabase.from("incident_sla_policies").insert({
      organization_id: orgId,
      name: input.name.trim(),
      description: input.description?.trim() || null,
      priority: input.priority,
      first_response_minutes: input.firstResponseMinutes,
      resolution_minutes: input.resolutionMinutes,
      calendar_type: input.calendarType,
      calendar_id: input.calendarId || null,
      business_start_hour: input.businessStartHour,
      business_end_hour: input.businessEndHour,
      business_days: input.businessDays,
      is_active: input.isActive,
      created_by: ctx.user.id,
    });

    if (error) return { ok: false as const, error: error.message };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: input.id ? "SLA_POLICY_UPDATED" : "SLA_POLICY_CREATED",
    entityType: "incident_sla_policy",
    entityId: input.id,
    description: `Política de SLA "${input.name.trim()}" (${input.priority}) salva. SLAs históricos preservados.`,
  });

  revalidatePath("/settings");
  revalidatePath("/incidents");
  return { ok: true as const };
}

export async function saveNotificationPreferencesAction(input: {
  scope: "organization" | "user";
  inAppEnabled: boolean;
  emailEnabled: boolean;
  events: Record<string, boolean>;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }

  const orgId = ctx.activeOrganization.id;
  if (input.scope === "organization" && !hasPermission(ctx.activeOrganization.role, "settings:manage")) {
    return {
      ok: false as const,
      error: "Sem permissão para alterar preferências globais de notificação da organização.",
    };
  }

  const emailProviderConfigured = Boolean(
    process.env.SMTP_HOST?.trim() || process.env.RESEND_API_KEY?.trim()
  );
  if (input.emailEnabled && !emailProviderConfigured) {
    return {
      ok: false as const,
      error:
        "Provedor de e-mail não configurado no servidor (SMTP_HOST / RESEND_API_KEY ausente).",
    };
  }

  const supabase = await createSupabaseServerClient();
  const userId = input.scope === "user" ? ctx.user.id : null;

  const existingQuery = supabase
    .from("notification_preferences")
    .select("id")
    .eq("organization_id", orgId);

  const { data: existing } = userId
    ? await existingQuery.eq("user_id", userId).maybeSingle()
    : await existingQuery.is("user_id", null).maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("notification_preferences")
      .update({
        in_app_enabled: input.inAppEnabled,
        email_enabled: input.emailEnabled,
        events: input.events,
        updated_by: ctx.user.id,
      })
      .eq("id", existing.id);
    if (error) return { ok: false as const, error: error.message };
  } else {
    const { error } = await supabase.from("notification_preferences").insert({
      organization_id: orgId,
      user_id: userId,
      in_app_enabled: input.inAppEnabled,
      email_enabled: input.emailEnabled,
      events: input.events,
      updated_by: ctx.user.id,
    });
    if (error) return { ok: false as const, error: error.message };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "NOTIFICATION_PREFS_UPDATED",
    entityType: "notification_preferences",
    description: `Preferências de notificação (${input.scope}) atualizadas.`,
  });

  revalidatePath("/settings");
  return { ok: true as const };
}

export async function createApiKeyAction(input: {
  name: string;
  description?: string;
  scopes: string[];
  expiresDays: number | null;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "settings:manage")) {
    return { ok: false as const, error: "Sem permissão para gerar API Keys." };
  }

  const name = input.name.trim();
  if (!name) return { ok: false as const, error: "Nome da API Key é obrigatório." };

  const rawKey = `ecmdb_key_${crypto.randomBytes(24).toString("hex")}`;
  const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");
  const keyPrefix = rawKey.slice(0, 16);
  const expiresAt =
    input.expiresDays && input.expiresDays > 0
      ? new Date(Date.now() + Math.min(365, input.expiresDays) * 86400000).toISOString()
      : null;

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("organization_api_keys")
    .insert({
      organization_id: orgId,
      name,
      description: input.description?.trim() || null,
      key_prefix: keyPrefix,
      key_hash: keyHash,
      scopes: input.scopes.length > 0 ? input.scopes : ["cmdb:read"],
      expires_at: expiresAt,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    return { ok: false as const, error: error?.message ?? "Erro ao criar API Key." };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "API_KEY_CREATED",
    entityType: "organization_api_key",
    entityId: created.id,
    description: `API Key "${name}" (${keyPrefix}...) criada.`,
  });

  revalidatePath("/settings");
  return { ok: true as const, rawKey, expiresAt };
}

export async function revokeApiKeyAction(keyId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "settings:manage")) {
    return { ok: false as const, error: "Sem permissão para revogar API Keys." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("organization_api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", keyId)
    .eq("organization_id", orgId)
    .is("revoked_at", null);

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "API_KEY_REVOKED",
    entityType: "organization_api_key",
    entityId: keyId,
    description: "API Key revogada administrativamente.",
  });

  revalidatePath("/settings");
  return { ok: true as const };
}

export async function createWebhookAction(input: {
  name: string;
  description?: string;
  endpointUrl: string;
  events: string[];
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "settings:manage")) {
    return { ok: false as const, error: "Sem permissão para cadastrar webhooks." };
  }

  const name = input.name.trim();
  if (!name) return { ok: false as const, error: "Nome do webhook é obrigatório." };

  const urlCheck = validateWebhookUrl(input.endpointUrl);
  if (!urlCheck.ok) return urlCheck;

  const rawSecret = `whsec_${crypto.randomBytes(24).toString("hex")}`;
  const secretHash = crypto.createHash("sha256").update(rawSecret).digest("hex");
  const secretPrefix = rawSecret.slice(0, 12);
  const signingSecretEnc = encryptSecret(rawSecret);

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("organization_webhooks")
    .insert({
      organization_id: orgId,
      name,
      description: input.description?.trim() || null,
      endpoint_url: urlCheck.url,
      events: input.events.length > 0 ? input.events : ["incident.created"],
      secret_hash: secretHash,
      secret_prefix: secretPrefix,
      signing_secret_enc: signingSecretEnc,
      is_active: true,
      created_by: ctx.user.id,
      updated_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    return { ok: false as const, error: error?.message ?? "Erro ao criar webhook." };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "WEBHOOK_CREATED",
    entityType: "organization_webhook",
    entityId: created.id,
    description: `Webhook "${name}" cadastrado.`,
  });

  revalidatePath("/settings");
  return { ok: true as const, rawSecret };
}

export async function toggleWebhookAction(webhookId: string, isActive: boolean) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "settings:manage")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("organization_webhooks")
    .update({ is_active: isActive, updated_by: ctx.user.id })
    .eq("id", webhookId)
    .eq("organization_id", orgId);

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "WEBHOOK_TOGGLED",
    entityType: "organization_webhook",
    entityId: webhookId,
    description: `Webhook ${isActive ? "ativado" : "desativado"}.`,
  });

  revalidatePath("/settings");
  return { ok: true as const };
}

export async function testWebhookDeliveryAction(webhookId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "settings:manage")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const { data: wh } = await supabase
    .from("organization_webhooks")
    .select("id, endpoint_url, signing_secret_enc, is_active")
    .eq("id", webhookId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!wh) return { ok: false as const, error: "Webhook não encontrado." };

  const urlCheck = validateWebhookUrl(wh.endpoint_url);
  if (!urlCheck.ok) return urlCheck;

  const payload = {
    event: "webhook.test",
    organization_id: orgId,
    timestamp: new Date().toISOString(),
  };
  const payloadJson = JSON.stringify(payload);
  const secret = decryptSecret(wh.signing_secret_enc);
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payloadJson, "utf8")
    .digest("hex");

  const startMs = Date.now();
  let status: "success" | "failed" = "failed";
  let httpStatus: number | null = null;
  let errorMessage: string | null = null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const resp = await fetch(urlCheck.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-ECMDB-Event": "webhook.test",
        "X-ECMDB-Signature": `sha256=${sig}`,
      },
      body: payloadJson,
      signal: controller.signal,
    });
    clearTimeout(timer);
    httpStatus = resp.status;
    status = resp.ok ? "success" : "failed";
    if (!resp.ok) {
      errorMessage = `Endpoint retornou HTTP ${resp.status}.`;
    }
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : "Falha de conexão.";
  }

  const durationMs = Date.now() - startMs;

  await supabase.from("organization_webhook_deliveries").insert({
    organization_id: orgId,
    webhook_id: wh.id,
    event_type: "webhook.test",
    status,
    http_status: httpStatus,
    error_message: errorMessage,
    duration_ms: durationMs,
    payload_preview: payload,
  });

  revalidatePath("/settings");
  return {
    ok: true as const,
    deliveryStatus: status,
    httpStatus,
    errorMessage,
    durationMs,
  };
}
