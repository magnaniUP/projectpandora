-- ============================================================================
-- Migration: 0026_discovery_credentials.sql
-- Descrição: Cofre de credenciais criptografadas para conectores de Discovery
--   (SNMP v2c/v3, SSH, WMI, WinRM, API de Virtualização, Cloud API,
--    API de Inventário Externa) + vínculo opcional em configurações e jobs.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.discovery_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  connector_type TEXT NOT NULL CHECK (
    connector_type IN (
      'snmp',
      'ssh',
      'wmi',
      'winrm',
      'virtualization_api',
      'cloud_api',
      'external_inventory_api'
    )
  ),
  name TEXT NOT NULL,
  description TEXT,
  config_public JSONB NOT NULL DEFAULT '{}'::jsonb,
  encrypted_secrets TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.discovery_configurations
  ADD COLUMN IF NOT EXISTS credential_id UUID REFERENCES public.discovery_credentials(id) ON DELETE SET NULL;

ALTER TABLE public.discovery_jobs
  ADD COLUMN IF NOT EXISTS credential_id UUID REFERENCES public.discovery_credentials(id) ON DELETE SET NULL;

DROP TRIGGER IF EXISTS trg_discovery_credentials_updated_at ON public.discovery_credentials;
CREATE TRIGGER trg_discovery_credentials_updated_at
  BEFORE UPDATE ON public.discovery_credentials
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_discovery_credentials_org_connector
  ON public.discovery_credentials (organization_id, connector_type, is_active, created_at DESC);

ALTER TABLE public.discovery_credentials ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.discovery_credentials TO authenticated;
GRANT ALL ON TABLE public.discovery_credentials TO service_role;

DROP POLICY IF EXISTS "discovery_credentials_select" ON public.discovery_credentials;
CREATE POLICY "discovery_credentials_select" ON public.discovery_credentials
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "discovery_credentials_write" ON public.discovery_credentials;
CREATE POLICY "discovery_credentials_write" ON public.discovery_credentials
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin']));
