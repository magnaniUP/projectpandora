-- ============================================================================
-- Migration: 0018_endpoint_agents.sql
-- Descrição: Etapa 15.2 — Endpoint Agent & Automated Inventory
--   1. agent_activation_tokens (tokens temporários de ativação com hash SHA-256)
--   2. endpoint_agents (identidade, status, políticas de coleta e vínculos CMDB/ITAM)
--   3. agent_nonces (proteção contra replay de requisições)
--   4. Ampliação de discovery_configurations/jobs para método 'endpoint_agent'
-- ============================================================================

-- 1. Tokens temporários de ativação
CREATE TABLE IF NOT EXISTS public.agent_activation_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  token_prefix TEXT NOT NULL,
  label TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  max_uses INT NOT NULL DEFAULT 1 CHECK (max_uses >= 1),
  uses_count INT NOT NULL DEFAULT 0,
  revoked_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Agentes de Inventário Registrados
CREATE TABLE IF NOT EXISTS public.endpoint_agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  agent_identifier TEXT NOT NULL UNIQUE,
  hostname TEXT NOT NULL,
  os_name TEXT NOT NULL,
  os_version TEXT,
  architecture TEXT,
  agent_version TEXT NOT NULL DEFAULT '1.0.0',
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('pending_activation', 'active', 'connected', 'offline', 'error', 'disabled', 'revoked')),
  credential_hash TEXT NOT NULL,
  activation_token_id UUID REFERENCES public.agent_activation_tokens(id) ON DELETE SET NULL,
  activated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  activated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  last_seen_at TIMESTAMPTZ,
  last_collection_at TIMESTAMPTZ,
  last_collection_status TEXT,
  last_error TEXT,
  matched_ci_id UUID REFERENCES public.configuration_items(id) ON DELETE SET NULL,
  matched_asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,

  -- Política de coleta
  collection_interval_minutes INT NOT NULL DEFAULT 60 CHECK (collection_interval_minutes >= 5),
  collect_hardware BOOLEAN NOT NULL DEFAULT true,
  collect_network BOOLEAN NOT NULL DEFAULT true,
  collect_software BOOLEAN NOT NULL DEFAULT true,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Proteção contra replay (nonces)
CREATE TABLE IF NOT EXISTS public.agent_nonces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id UUID NOT NULL REFERENCES public.endpoint_agents(id) ON DELETE CASCADE,
  nonce_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_agent_nonce UNIQUE (agent_id, nonce_hash)
);

-- 4. Ampliar discovery_jobs para aceitar execution_mode = 'endpoint_agent' e method = 'endpoint_agent'
ALTER TABLE public.discovery_jobs DROP CONSTRAINT IF EXISTS discovery_jobs_method_check;
ALTER TABLE public.discovery_jobs ADD CONSTRAINT discovery_jobs_method_check
  CHECK (method IN (
    'external_import',
    'local_runtime_inspection',
    'endpoint_agent',
    'ip_address',
    'ip_range',
    'subnet',
    'server_scan',
    'vm_scan',
    'network_device_scan',
    'workstation_scan',
    'printer_scan',
    'infrastructure_scan',
    'connector_api'
  ));

ALTER TABLE public.discovery_jobs DROP CONSTRAINT IF EXISTS discovery_jobs_execution_mode_check;
ALTER TABLE public.discovery_jobs ADD CONSTRAINT discovery_jobs_execution_mode_check
  CHECK (execution_mode IN ('manual', 'import', 'local_runtime', 'endpoint_agent', 'connector_blocked'));

-- Triggers
DROP TRIGGER IF EXISTS trg_endpoint_agents_updated_at ON public.endpoint_agents;
CREATE TRIGGER trg_endpoint_agents_updated_at
  BEFORE UPDATE ON public.endpoint_agents
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Índices
CREATE INDEX IF NOT EXISTS idx_agent_tokens_org
  ON public.agent_activation_tokens (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_endpoint_agents_org_status
  ON public.endpoint_agents (organization_id, status, last_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_nonces_created
  ON public.agent_nonces (agent_id, created_at DESC);

-- RLS e Grants
ALTER TABLE public.agent_activation_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.endpoint_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_nonces ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.agent_activation_tokens TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.endpoint_agents TO authenticated;
GRANT ALL ON TABLE public.agent_activation_tokens TO service_role;
GRANT ALL ON TABLE public.endpoint_agents TO service_role;
GRANT ALL ON TABLE public.agent_nonces TO service_role;

DROP POLICY IF EXISTS "agent_tokens_select" ON public.agent_activation_tokens;
CREATE POLICY "agent_tokens_select" ON public.agent_activation_tokens
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "agent_tokens_write" ON public.agent_activation_tokens;
CREATE POLICY "agent_tokens_write" ON public.agent_activation_tokens
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS "endpoint_agents_select" ON public.endpoint_agents;
CREATE POLICY "endpoint_agents_select" ON public.endpoint_agents
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "endpoint_agents_write" ON public.endpoint_agents;
CREATE POLICY "endpoint_agents_write" ON public.endpoint_agents
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin']));
