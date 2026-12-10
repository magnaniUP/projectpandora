-- ============================================================================
-- Migration: 0020_platform_and_org_settings.sql
-- Descrição: Etapa Complementar — Configurações da Plataforma e por Organização
--   1. profiles.is_platform_admin + helper public.is_platform_admin()
--   2. platform_settings (configurações globais da plataforma)
--   3. organization_settings (preferências regionais, operacionais e visuais por tenant)
--   4. sla_calendars + extensão compatível de incident_sla_policies
--   5. notification_preferences (por organização e opcionalmente por usuário)
--   6. organization_api_keys (hash SHA-256, escopos, expiração, revogação)
--   7. organization_webhooks e organization_webhook_deliveries
--   8. Bucket de Storage organization-assets para logotipos por organização
-- ============================================================================

-- 1. Administrador global da plataforma
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_platform_admin BOOLEAN NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_platform_admin = true
      AND status = 'active'
  );
$$;

-- 2. Configurações Globais da Plataforma (singleton id = 'global')
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id TEXT PRIMARY KEY DEFAULT 'global' CHECK (id = 'global'),
  platform_display_name TEXT NOT NULL DEFAULT 'Enterprise CMDB',
  default_language TEXT NOT NULL DEFAULT 'pt-BR',
  default_date_format TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
  default_time_format TEXT NOT NULL DEFAULT '24h' CHECK (default_time_format IN ('24h', '12h')),
  default_timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  presentation_preferences JSONB NOT NULL DEFAULT '{"compactTables": false, "showBreadcrumbs": true}'::jsonb,
  operational_settings JSONB NOT NULL DEFAULT '{"allowSelfOrgCreation": false, "enforceSessionTimeoutMinutes": 480, "defaultSlaCalendarType": "business_hours"}'::jsonb,
  default_org_preferences JSONB NOT NULL DEFAULT '{"language": "pt-BR", "timezone": "America/Sao_Paulo", "dateFormat": "DD/MM/YYYY", "timeFormat": "24h"}'::jsonb,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.platform_settings (id)
VALUES ('global')
ON CONFLICT (id) DO NOTHING;

-- 3. Estender organization_settings existente (criada em 0001_initial_schema.sql)
ALTER TABLE public.organization_settings
  ADD COLUMN IF NOT EXISTS display_name TEXT,
  ADD COLUMN IF NOT EXISTS time_format TEXT NOT NULL DEFAULT '24h'
    CHECK (time_format IN ('24h', '12h')),
  ADD COLUMN IF NOT EXISTS logo_url TEXT,
  ADD COLUMN IF NOT EXISTS primary_color TEXT NOT NULL DEFAULT '#2196F3',
  ADD COLUMN IF NOT EXISTS secondary_color TEXT NOT NULL DEFAULT '#64B5F6',
  ADD COLUMN IF NOT EXISTS presentation_preferences JSONB NOT NULL DEFAULT '{"showOrgBadge": true, "compactDensity": false}'::jsonb,
  ADD COLUMN IF NOT EXISTS operational_params JSONB NOT NULL DEFAULT '{"autoAssignAgentCis": false, "requireApprovalForChanges": true, "defaultIncidentImpact": "medium"}'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 4. Calendários de Atendimento (SLA)
CREATE TABLE IF NOT EXISTS public.sla_calendars (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  business_days INT[] NOT NULL DEFAULT ARRAY[1,2,3,4,5],
  start_hour INT NOT NULL DEFAULT 8 CHECK (start_hour >= 0 AND start_hour <= 23),
  end_hour INT NOT NULL DEFAULT 18 CHECK (end_hour >= 1 AND end_hour <= 24),
  lunch_break JSONB,
  holidays JSONB NOT NULL DEFAULT '[]'::jsonb,
  exceptions JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_sla_calendar_hours CHECK (end_hour > start_hour)
);

-- Estender incident_sla_policies preservando registros e fluxos existentes
ALTER TABLE public.incident_sla_policies
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS calendar_id UUID REFERENCES public.sla_calendars(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS version INT NOT NULL DEFAULT 1;

-- 5. Preferências de Notificação (por organização e opcionalmente por usuário)
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  in_app_enabled BOOLEAN NOT NULL DEFAULT true,
  email_enabled BOOLEAN NOT NULL DEFAULT false,
  events JSONB NOT NULL DEFAULT '{
    "incident_created": true,
    "incident_assigned": true,
    "sla_at_risk": true,
    "sla_breached": true,
    "change_requested": true,
    "approval_pending": true,
    "problem_created": true,
    "admin_security": true
  }'::jsonb,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_notification_pref_org_default
  ON public.notification_preferences (organization_id)
  WHERE user_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_notification_pref_org_user
  ON public.notification_preferences (organization_id, user_id)
  WHERE user_id IS NOT NULL;

-- 6. API Keys por Organização
CREATE TABLE IF NOT EXISTS public.organization_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  scopes TEXT[] NOT NULL DEFAULT ARRAY['cmdb:read']::text[],
  expires_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Webhooks e Entregas por Organização
CREATE TABLE IF NOT EXISTS public.organization_webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  endpoint_url TEXT NOT NULL,
  events TEXT[] NOT NULL DEFAULT ARRAY['incident.created']::text[],
  secret_hash TEXT NOT NULL,
  secret_prefix TEXT NOT NULL,
  signing_secret_enc TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.organization_webhook_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  webhook_id UUID NOT NULL REFERENCES public.organization_webhooks(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('success', 'failed')),
  http_status INT,
  error_message TEXT,
  duration_ms INT,
  payload_preview JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Triggers updated_at
DROP TRIGGER IF EXISTS trg_platform_settings_updated_at ON public.platform_settings;
CREATE TRIGGER trg_platform_settings_updated_at
  BEFORE UPDATE ON public.platform_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_organization_settings_updated_at ON public.organization_settings;
CREATE TRIGGER trg_organization_settings_updated_at
  BEFORE UPDATE ON public.organization_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_sla_calendars_updated_at ON public.sla_calendars;
CREATE TRIGGER trg_sla_calendars_updated_at
  BEFORE UPDATE ON public.sla_calendars
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_notification_preferences_updated_at ON public.notification_preferences;
CREATE TRIGGER trg_notification_preferences_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_organization_webhooks_updated_at ON public.organization_webhooks;
CREATE TRIGGER trg_organization_webhooks_updated_at
  BEFORE UPDATE ON public.organization_webhooks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Índices
CREATE INDEX IF NOT EXISTS idx_sla_calendars_org ON public.sla_calendars(organization_id, is_active);
CREATE INDEX IF NOT EXISTS idx_org_api_keys_org ON public.organization_api_keys(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_org_webhooks_org ON public.organization_webhooks(organization_id, is_active);
CREATE INDEX IF NOT EXISTS idx_org_webhook_deliveries_wh ON public.organization_webhook_deliveries(webhook_id, created_at DESC);

-- RLS
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sla_calendars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_webhooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_webhook_deliveries ENABLE ROW LEVEL SECURITY;

-- Grants
GRANT SELECT, UPDATE ON TABLE public.platform_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organization_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sla_calendars TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.notification_preferences TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organization_api_keys TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organization_webhooks TO authenticated;
GRANT SELECT, INSERT ON TABLE public.organization_webhook_deliveries TO authenticated;

GRANT ALL ON TABLE public.platform_settings TO service_role;
GRANT ALL ON TABLE public.organization_settings TO service_role;
GRANT ALL ON TABLE public.sla_calendars TO service_role;
GRANT ALL ON TABLE public.notification_preferences TO service_role;
GRANT ALL ON TABLE public.organization_api_keys TO service_role;
GRANT ALL ON TABLE public.organization_webhooks TO service_role;
GRANT ALL ON TABLE public.organization_webhook_deliveries TO service_role;

-- Policies: platform_settings (leitura autenticada, escrita apenas is_platform_admin)
DROP POLICY IF EXISTS "platform_settings_select" ON public.platform_settings;
CREATE POLICY "platform_settings_select" ON public.platform_settings
  FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "platform_settings_update" ON public.platform_settings;
CREATE POLICY "platform_settings_update" ON public.platform_settings
  FOR UPDATE USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

-- Policies: organization_settings
DROP POLICY IF EXISTS "org_settings_select" ON public.organization_settings;
CREATE POLICY "org_settings_select" ON public.organization_settings
  FOR SELECT USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "org_settings_write" ON public.organization_settings;
CREATE POLICY "org_settings_write" ON public.organization_settings
  FOR ALL USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin']));

-- Policies: sla_calendars
DROP POLICY IF EXISTS "sla_calendars_select" ON public.sla_calendars;
CREATE POLICY "sla_calendars_select" ON public.sla_calendars
  FOR SELECT USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "sla_calendars_write" ON public.sla_calendars;
CREATE POLICY "sla_calendars_write" ON public.sla_calendars
  FOR ALL USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']));

-- Policies: notification_preferences
DROP POLICY IF EXISTS "notification_prefs_select" ON public.notification_preferences;
CREATE POLICY "notification_prefs_select" ON public.notification_preferences
  FOR SELECT USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "notification_prefs_write" ON public.notification_preferences;
CREATE POLICY "notification_prefs_write" ON public.notification_preferences
  FOR ALL USING (
    (user_id = auth.uid() AND public.is_organization_member(organization_id))
    OR public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
  )
  WITH CHECK (
    (user_id = auth.uid() AND public.is_organization_member(organization_id))
    OR public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
  );

-- Policies: organization_api_keys
DROP POLICY IF EXISTS "org_api_keys_select" ON public.organization_api_keys;
CREATE POLICY "org_api_keys_select" ON public.organization_api_keys
  FOR SELECT USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS "org_api_keys_write" ON public.organization_api_keys;
CREATE POLICY "org_api_keys_write" ON public.organization_api_keys
  FOR ALL USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin']));

-- Policies: organization_webhooks & deliveries
DROP POLICY IF EXISTS "org_webhooks_select" ON public.organization_webhooks;
CREATE POLICY "org_webhooks_select" ON public.organization_webhooks
  FOR SELECT USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS "org_webhooks_write" ON public.organization_webhooks;
CREATE POLICY "org_webhooks_write" ON public.organization_webhooks
  FOR ALL USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS "org_webhook_deliveries_select" ON public.organization_webhook_deliveries;
CREATE POLICY "org_webhook_deliveries_select" ON public.organization_webhook_deliveries
  FOR SELECT USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS "org_webhook_deliveries_insert" ON public.organization_webhook_deliveries;
CREATE POLICY "org_webhook_deliveries_insert" ON public.organization_webhook_deliveries
  FOR INSERT WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin']));

-- Bucket Storage para logotipos das organizações (leitura pública, upload controlado pelo backend)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'organization-assets',
  'organization-assets',
  true,
  1048576,
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;
