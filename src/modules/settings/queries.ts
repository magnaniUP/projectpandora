import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkIsPlatformAdmin } from "@/lib/settings/security";
import type { IncidentPriority } from "@/types/database";

export interface PlatformSettingsDto {
  platformDisplayName: string;
  defaultLanguage: string;
  defaultDateFormat: string;
  defaultTimeFormat: "24h" | "12h";
  defaultTimezone: string;
  compactTables: boolean;
  showBreadcrumbs: boolean;
  allowSelfOrgCreation: boolean;
  enforceSessionTimeoutMinutes: number;
  updatedAt: string | null;
}

export interface OrganizationSettingsDto {
  organizationId: string;
  displayName: string;
  language: string;
  timezone: string;
  dateFormat: string;
  timeFormat: "24h" | "12h";
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  showOrgBadge: boolean;
  compactDensity: boolean;
  autoAssignAgentCis: boolean;
  requireApprovalForChanges: boolean;
  defaultIncidentImpact: "high" | "medium" | "low";
  updatedAt: string | null;
}

export interface SlaCalendarDto {
  id: string;
  name: string;
  description: string | null;
  timezone: string;
  businessDays: number[];
  startHour: number;
  endHour: number;
  lunchBreak: { start: string; end: string } | null;
  holidays: Array<{ date: string; name: string }>;
  exceptions: Array<{ date: string; label: string; isWorkingDay: boolean }>;
  isActive: boolean;
  updatedAt: string;
}

export interface SlaPolicyDto {
  id: string;
  name: string;
  description: string | null;
  priority: IncidentPriority;
  firstResponseMinutes: number;
  resolutionMinutes: number;
  calendarType: "24x7" | "business_hours";
  calendarId: string | null;
  businessStartHour: number;
  businessEndHour: number;
  businessDays: number[];
  version: number;
  isActive: boolean;
  updatedAt: string;
}

export interface NotificationPreferenceDto {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  events: {
    incident_created: boolean;
    incident_assigned: boolean;
    sla_at_risk: boolean;
    sla_breached: boolean;
    change_requested: boolean;
    approval_pending: boolean;
    problem_created: boolean;
    admin_security: boolean;
  };
  updatedAt: string | null;
}

export interface ApiKeyDto {
  id: string;
  name: string;
  description: string | null;
  keyPrefix: string;
  scopes: string[];
  expiresAt: string | null;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface WebhookDto {
  id: string;
  name: string;
  description: string | null;
  endpointUrl: string;
  events: string[];
  secretPrefix: string;
  isActive: boolean;
  updatedAt: string;
}

export interface WebhookDeliveryDto {
  id: string;
  webhookId: string;
  eventType: string;
  status: "success" | "failed";
  httpStatus: number | null;
  errorMessage: string | null;
  durationMs: number | null;
  createdAt: string;
}

const DEFAULT_EVENTS = {
  incident_created: true,
  incident_assigned: true,
  sla_at_risk: true,
  sla_breached: true,
  change_requested: true,
  approval_pending: true,
  problem_created: true,
  admin_security: true,
};

function asObj(val: unknown): Record<string, unknown> {
  return val && typeof val === "object" && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : {};
}

export async function getSettingsOverviewData(
  organizationId: string,
  organizationName: string,
  userId: string,
  userEmail: string
) {
  const supabase = await createSupabaseServerClient();

  const [
    { data: profile },
    { data: platformRow },
    { data: orgRow },
    { data: orgSettingsRow },
    { data: calendarRows },
    { data: policyRows },
    { data: orgNotifRow },
    { data: userNotifRow },
    { data: apiKeyRows },
    { data: webhookRows },
    { data: deliveryRows },
    { data: auditRows },
  ] = await Promise.all([
    supabase.from("profiles").select("is_platform_admin").eq("id", userId).maybeSingle(),
    supabase.from("platform_settings").select("*").eq("id", "global").maybeSingle(),
    supabase.from("organizations").select("name, logo_url").eq("id", organizationId).maybeSingle(),
    supabase
      .from("organization_settings")
      .select("*")
      .eq("organization_id", organizationId)
      .maybeSingle(),
    supabase
      .from("sla_calendars")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("incident_sla_policies")
      .select("*")
      .eq("organization_id", organizationId)
      .order("priority", { ascending: true }),
    supabase
      .from("notification_preferences")
      .select("*")
      .eq("organization_id", organizationId)
      .is("user_id", null)
      .maybeSingle(),
    supabase
      .from("notification_preferences")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("organization_api_keys")
      .select("id, name, description, key_prefix, scopes, expires_at, last_used_at, revoked_at, created_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("organization_webhooks")
      .select("id, name, description, endpoint_url, events, secret_prefix, is_active, updated_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("organization_webhook_deliveries")
      .select("id, webhook_id, event_type, status, http_status, error_message, duration_ms, created_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("audit_logs")
      .select("id, action, entity_type, description, created_at, user_id")
      .eq("organization_id", organizationId)
      .in("entity_type", [
        "platform_settings",
        "organization_settings",
        "sla_calendar",
        "incident_sla_policy",
        "notification_preferences",
        "organization_api_key",
        "organization_webhook",
      ])
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  const isPlatformAdmin = checkIsPlatformAdmin(profile?.is_platform_admin, userEmail);

  const platPres = asObj(platformRow?.presentation_preferences);
  const platOps = asObj(platformRow?.operational_settings);

  const platformSettings: PlatformSettingsDto = {
    platformDisplayName: platformRow?.platform_display_name ?? "Enterprise CMDB",
    defaultLanguage: platformRow?.default_language ?? "pt-BR",
    defaultDateFormat: platformRow?.default_date_format ?? "DD/MM/YYYY",
    defaultTimeFormat: platformRow?.default_time_format ?? "24h",
    defaultTimezone: platformRow?.default_timezone ?? "America/Sao_Paulo",
    compactTables: Boolean(platPres.compactTables),
    showBreadcrumbs: platPres.showBreadcrumbs !== false,
    allowSelfOrgCreation: Boolean(platOps.allowSelfOrgCreation),
    enforceSessionTimeoutMinutes:
      typeof platOps.enforceSessionTimeoutMinutes === "number"
        ? platOps.enforceSessionTimeoutMinutes
        : 480,
    updatedAt: platformRow?.updated_at ?? null,
  };

  const orgPres = asObj(orgSettingsRow?.presentation_preferences);
  const orgOps = asObj(orgSettingsRow?.operational_params);

  const orgSettings: OrganizationSettingsDto = {
    organizationId,
    displayName: orgSettingsRow?.display_name ?? orgRow?.name ?? organizationName,
    language: orgSettingsRow?.language ?? platformSettings.defaultLanguage,
    timezone: orgSettingsRow?.timezone ?? platformSettings.defaultTimezone,
    dateFormat: orgSettingsRow?.date_format ?? platformSettings.defaultDateFormat,
    timeFormat: orgSettingsRow?.time_format ?? platformSettings.defaultTimeFormat,
    logoUrl: orgSettingsRow?.logo_url ?? orgRow?.logo_url ?? null,
    primaryColor: orgSettingsRow?.primary_color ?? "#2196F3",
    secondaryColor: orgSettingsRow?.secondary_color ?? "#64B5F6",
    showOrgBadge: orgPres.showOrgBadge !== false,
    compactDensity: Boolean(orgPres.compactDensity),
    autoAssignAgentCis: Boolean(orgOps.autoAssignAgentCis),
    requireApprovalForChanges: orgOps.requireApprovalForChanges !== false,
    defaultIncidentImpact:
      orgOps.defaultIncidentImpact === "high" || orgOps.defaultIncidentImpact === "low"
        ? orgOps.defaultIncidentImpact
        : "medium",
    updatedAt: orgSettingsRow?.updated_at ?? null,
  };

  const slaCalendars: SlaCalendarDto[] = (calendarRows ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    timezone: c.timezone,
    businessDays: c.business_days ?? [1, 2, 3, 4, 5],
    startHour: c.start_hour,
    endHour: c.end_hour,
    lunchBreak:
      c.lunch_break && typeof c.lunch_break === "object" && !Array.isArray(c.lunch_break)
        ? (c.lunch_break as { start: string; end: string })
        : null,
    holidays: Array.isArray(c.holidays)
      ? (c.holidays as Array<{ date: string; name: string }>)
      : [],
    exceptions: Array.isArray(c.exceptions)
      ? (c.exceptions as Array<{ date: string; label: string; isWorkingDay: boolean }>)
      : [],
    isActive: c.is_active,
    updatedAt: c.updated_at,
  }));

  const slaPolicies: SlaPolicyDto[] = (policyRows ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description ?? null,
    priority: p.priority,
    firstResponseMinutes: p.first_response_minutes,
    resolutionMinutes: p.resolution_minutes,
    calendarType: p.calendar_type,
    calendarId: p.calendar_id ?? null,
    businessStartHour: p.business_start_hour,
    businessEndHour: p.business_end_hour,
    businessDays: p.business_days ?? [1, 2, 3, 4, 5],
    version: p.version ?? 1,
    isActive: p.is_active,
    updatedAt: p.updated_at,
  }));

  const mapNotif = (row: typeof orgNotifRow): NotificationPreferenceDto => {
    const ev = asObj(row?.events);
    return {
      inAppEnabled: row ? row.in_app_enabled : true,
      emailEnabled: row ? row.email_enabled : false,
      events: {
        incident_created: ev.incident_created !== false,
        incident_assigned: ev.incident_assigned !== false,
        sla_at_risk: ev.sla_at_risk !== false,
        sla_breached: ev.sla_breached !== false,
        change_requested: ev.change_requested !== false,
        approval_pending: ev.approval_pending !== false,
        problem_created: ev.problem_created !== false,
        admin_security: ev.admin_security !== false,
      },
      updatedAt: row?.updated_at ?? null,
    };
  };

  const emailProviderConfigured = Boolean(
    process.env.SMTP_HOST?.trim() || process.env.RESEND_API_KEY?.trim()
  );

  const apiKeys: ApiKeyDto[] = (apiKeyRows ?? []).map((k) => ({
    id: k.id,
    name: k.name,
    description: k.description,
    keyPrefix: k.key_prefix,
    scopes: k.scopes ?? [],
    expiresAt: k.expires_at,
    lastUsedAt: k.last_used_at,
    revokedAt: k.revoked_at,
    createdAt: k.created_at,
  }));

  const webhooks: WebhookDto[] = (webhookRows ?? []).map((w) => ({
    id: w.id,
    name: w.name,
    description: w.description,
    endpointUrl: w.endpoint_url,
    events: w.events ?? [],
    secretPrefix: w.secret_prefix,
    isActive: w.is_active,
    updatedAt: w.updated_at,
  }));

  const webhookDeliveries: WebhookDeliveryDto[] = (deliveryRows ?? []).map((d) => ({
    id: d.id,
    webhookId: d.webhook_id,
    eventType: d.event_type,
    status: d.status,
    httpStatus: d.http_status,
    errorMessage: d.error_message,
    durationMs: d.duration_ms,
    createdAt: d.created_at,
  }));

  return {
    isPlatformAdmin,
    platformSettings,
    orgSettings,
    slaCalendars,
    slaPolicies,
    orgNotifications: mapNotif(orgNotifRow),
    userNotifications: userNotifRow ? mapNotif(userNotifRow) : null,
    defaultNotificationEvents: DEFAULT_EVENTS,
    emailProviderConfigured,
    apiKeys,
    webhooks,
    webhookDeliveries,
    recentAudits: auditRows ?? [],
  };
}
