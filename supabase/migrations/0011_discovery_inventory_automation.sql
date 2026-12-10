-- ============================================================================
-- Migration: 0011_discovery_inventory_automation.sql
-- Descrição: Etapa 10 — Discovery & Inventory Automation
--   1. discovery_configurations (configurações, métodos, conectores e agendamento)
--   2. discovery_jobs (execuções de descoberta e contadores reais)
--   3. discovery_results (inventário técnico coletado, matching e aprovação)
--   4. discovery_findings (alterações detectadas, duplicidades, divergências ITAM/SAM e erros)
--   5. Triggers de integridade multi-tenant, índices e políticas RLS
-- ============================================================================

-- 1. Configurações de Discovery e Agendamento
CREATE TABLE IF NOT EXISTS public.discovery_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  method TEXT NOT NULL
    CHECK (method IN (
      'external_import',
      'local_runtime_inspection',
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
    )),
  connector_type TEXT NOT NULL DEFAULT 'none'
    CHECK (connector_type IN (
      'none',
      'csv_json_import',
      'local_host_runtime',
      'agent',
      'snmp',
      'ssh',
      'wmi',
      'winrm',
      'virtualization_api',
      'cloud_api',
      'external_inventory_api'
    )),
  scope_targets TEXT[] NOT NULL DEFAULT '{}'::text[],
  environment TEXT NOT NULL DEFAULT 'production'
    CHECK (environment IN ('production', 'staging', 'development', 'test', 'other')),
  require_approval_for_new_cis BOOLEAN NOT NULL DEFAULT true,
  auto_update_existing_cis BOOLEAN NOT NULL DEFAULT false,
  schedule_frequency TEXT NOT NULL DEFAULT 'manual_only'
    CHECK (schedule_frequency IN ('manual_only', 'once', 'daily', 'weekly', 'monthly', 'custom')),
  schedule_cron_or_interval TEXT,
  schedule_start_at TIMESTAMPTZ,
  schedule_enabled BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Tarefas / Execuções de Discovery
CREATE TABLE IF NOT EXISTS public.discovery_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  configuration_id UUID REFERENCES public.discovery_configurations(id) ON DELETE SET NULL,
  job_code TEXT NOT NULL,
  title TEXT NOT NULL,
  method TEXT NOT NULL
    CHECK (method IN (
      'external_import',
      'local_runtime_inspection',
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
    )),
  connector_type TEXT NOT NULL DEFAULT 'none',
  scope_summary TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN (
      'draft',
      'scheduled',
      'pending',
      'running',
      'completed',
      'completed_with_warnings',
      'failed',
      'cancelled'
    )),
  execution_mode TEXT NOT NULL DEFAULT 'manual'
    CHECK (execution_mode IN ('manual', 'import', 'local_runtime', 'connector_blocked')),
  triggered_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  total_found INT NOT NULL DEFAULT 0,
  new_count INT NOT NULL DEFAULT 0,
  updated_count INT NOT NULL DEFAULT 0,
  duplicate_count INT NOT NULL DEFAULT 0,
  conflict_count INT NOT NULL DEFAULT 0,
  failed_count INT NOT NULL DEFAULT 0,
  error_message TEXT,
  warnings JSONB NOT NULL DEFAULT '[]'::jsonb,
  CONSTRAINT uq_discovery_job_org_code UNIQUE (organization_id, job_code)
);

-- 3. Resultados Técnicos Coletados por Execução
CREATE TABLE IF NOT EXISTS public.discovery_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES public.discovery_jobs(id) ON DELETE CASCADE,
  hostname TEXT,
  ip_address TEXT,
  mac_address TEXT,
  fqdn TEXT,
  manufacturer TEXT,
  model TEXT,
  serial_number TEXT,
  device_identifier TEXT,
  device_type TEXT NOT NULL DEFAULT 'hardware',
  environment TEXT NOT NULL DEFAULT 'production'
    CHECK (environment IN ('production', 'staging', 'development', 'test', 'other')),
  source_reliability TEXT NOT NULL DEFAULT 'imported_inventory'
    CHECK (source_reliability IN ('verified_runtime', 'imported_inventory', 'manual_entry', 'connector_payload')),
  os_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  hardware_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  infrastructure_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  software_data JSONB NOT NULL DEFAULT '[]'::jsonb,
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  match_status TEXT NOT NULL DEFAULT 'new_device'
    CHECK (match_status IN ('new_device', 'matched_ci', 'possible_duplicate', 'conflict', 'error')),
  matched_ci_id UUID REFERENCES public.configuration_items(id) ON DELETE SET NULL,
  matched_asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
  duplicate_candidate_ci_ids UUID[] NOT NULL DEFAULT '{}'::uuid[],
  conflict_details JSONB NOT NULL DEFAULT '[]'::jsonb,
  approval_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (approval_status IN ('pending', 'approved_create_ci', 'approved_update_ci', 'rejected', 'auto_updated', 'not_required')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  collected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Achados, Divergências e Alertas de Discovery
CREATE TABLE IF NOT EXISTS public.discovery_findings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES public.discovery_jobs(id) ON DELETE CASCADE,
  result_id UUID REFERENCES public.discovery_results(id) ON DELETE CASCADE,
  finding_type TEXT NOT NULL
    CHECK (finding_type IN (
      'new_ci_candidate',
      'ci_updated',
      'possible_duplicate',
      'ci_field_conflict',
      'itam_divergence',
      'itam_unmatched_asset',
      'sam_software_detected',
      'sam_version_changed',
      'sam_software_removed',
      'execution_error',
      'stale_inventory'
    )),
  severity TEXT NOT NULL DEFAULT 'info'
    CHECK (severity IN ('info', 'warning', 'critical')),
  title TEXT NOT NULL,
  description TEXT,
  related_ci_id UUID REFERENCES public.configuration_items(id) ON DELETE SET NULL,
  related_asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'acknowledged', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Triggers de updated_at e integridade entre organizações
DROP TRIGGER IF EXISTS trg_discovery_configurations_updated_at ON public.discovery_configurations;
CREATE TRIGGER trg_discovery_configurations_updated_at
  BEFORE UPDATE ON public.discovery_configurations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.enforce_discovery_same_org()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_org UUID;
BEGIN
  IF TG_TABLE_NAME = 'discovery_jobs' AND NEW.configuration_id IS NOT NULL THEN
    SELECT organization_id INTO v_org FROM public.discovery_configurations WHERE id = NEW.configuration_id;
    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'Configuração de Discovery pertence a outra organização.';
    END IF;
  END IF;

  IF TG_TABLE_NAME = 'discovery_results' THEN
    SELECT organization_id INTO v_org FROM public.discovery_jobs WHERE id = NEW.job_id;
    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'Tarefa de Discovery pertence a outra organização.';
    END IF;
    IF NEW.matched_ci_id IS NOT NULL THEN
      SELECT organization_id INTO v_org FROM public.configuration_items WHERE id = NEW.matched_ci_id;
      IF v_org IS NULL OR v_org <> NEW.organization_id THEN
        RAISE EXCEPTION 'CI vinculado pertence a outra organização.';
      END IF;
    END IF;
    IF NEW.matched_asset_id IS NOT NULL THEN
      SELECT organization_id INTO v_org FROM public.assets WHERE id = NEW.matched_asset_id;
      IF v_org IS NULL OR v_org <> NEW.organization_id THEN
        RAISE EXCEPTION 'Ativo vinculado pertence a outra organização.';
      END IF;
    END IF;
  END IF;

  IF TG_TABLE_NAME = 'discovery_findings' THEN
    SELECT organization_id INTO v_org FROM public.discovery_jobs WHERE id = NEW.job_id;
    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'Tarefa de Discovery pertence a outra organização.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_discovery_jobs_same_org ON public.discovery_jobs;
CREATE TRIGGER trg_discovery_jobs_same_org
  BEFORE INSERT OR UPDATE ON public.discovery_jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_discovery_same_org();

DROP TRIGGER IF EXISTS trg_discovery_results_same_org ON public.discovery_results;
CREATE TRIGGER trg_discovery_results_same_org
  BEFORE INSERT OR UPDATE ON public.discovery_results
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_discovery_same_org();

DROP TRIGGER IF EXISTS trg_discovery_findings_same_org ON public.discovery_findings;
CREATE TRIGGER trg_discovery_findings_same_org
  BEFORE INSERT OR UPDATE ON public.discovery_findings
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_discovery_same_org();

-- 6. Índices
CREATE INDEX IF NOT EXISTS idx_discovery_configs_org
  ON public.discovery_configurations (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_discovery_jobs_org_status
  ON public.discovery_jobs (organization_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_discovery_results_org_job
  ON public.discovery_results (organization_id, job_id);
CREATE INDEX IF NOT EXISTS idx_discovery_results_org_approval
  ON public.discovery_results (organization_id, approval_status);
CREATE INDEX IF NOT EXISTS idx_discovery_results_serial
  ON public.discovery_results (organization_id, serial_number) WHERE serial_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_discovery_findings_org_status
  ON public.discovery_findings (organization_id, status, created_at DESC);

-- 7. RLS e Grants
ALTER TABLE public.discovery_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discovery_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discovery_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discovery_findings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.discovery_configurations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.discovery_jobs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.discovery_results TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.discovery_findings TO authenticated;

GRANT ALL ON TABLE public.discovery_configurations TO service_role;
GRANT ALL ON TABLE public.discovery_jobs TO service_role;
GRANT ALL ON TABLE public.discovery_results TO service_role;
GRANT ALL ON TABLE public.discovery_findings TO service_role;

-- Políticas Multi-Tenant
DROP POLICY IF EXISTS "discovery_configs_select" ON public.discovery_configurations;
CREATE POLICY "discovery_configs_select" ON public.discovery_configurations
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "discovery_configs_write" ON public.discovery_configurations;
CREATE POLICY "discovery_configs_write" ON public.discovery_configurations
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS "discovery_jobs_select" ON public.discovery_jobs;
CREATE POLICY "discovery_jobs_select" ON public.discovery_jobs
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "discovery_jobs_write" ON public.discovery_jobs;
CREATE POLICY "discovery_jobs_write" ON public.discovery_jobs
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS "discovery_results_select" ON public.discovery_results;
CREATE POLICY "discovery_results_select" ON public.discovery_results
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "discovery_results_write" ON public.discovery_results;
CREATE POLICY "discovery_results_write" ON public.discovery_results
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS "discovery_findings_select" ON public.discovery_findings;
CREATE POLICY "discovery_findings_select" ON public.discovery_findings
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "discovery_findings_write" ON public.discovery_findings;
CREATE POLICY "discovery_findings_write" ON public.discovery_findings
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin']));
