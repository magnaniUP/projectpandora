-- ============================================================================
-- Migration: 0016_reports_and_analytics.sql
-- Descrição: Etapa 15 — Reports & Analytics
--   1. report_configurations (relatórios personalizados salvos)
--   2. report_schedules (estrutura de agendamento; disparo depende de worker)
--   3. report_execution_history (histórico de execuções e exportações)
-- ============================================================================

-- 1. Configurações de Relatórios Personalizados
CREATE TABLE IF NOT EXISTS public.report_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  source_module TEXT NOT NULL
    CHECK (source_module IN ('cmdb', 'assets', 'sam', 'discovery', 'incidents', 'problems', 'changes', 'knowledge')),
  selected_fields TEXT[] NOT NULL DEFAULT '{}'::text[],
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  group_by TEXT,
  sort_by TEXT,
  visualization TEXT NOT NULL DEFAULT 'table'
    CHECK (visualization IN ('table', 'kpi', 'bar', 'line', 'pie')),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Agendamento de Relatórios (metadados; execução recorrente requer worker externo)
CREATE TABLE IF NOT EXISTS public.report_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  configuration_id UUID REFERENCES public.report_configurations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  report_key TEXT NOT NULL,
  frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'custom')),
  export_format TEXT NOT NULL DEFAULT 'csv' CHECK (export_format IN ('csv')),
  recipients TEXT[] NOT NULL DEFAULT '{}'::text[],
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Histórico de Execuções e Exportações
CREATE TABLE IF NOT EXISTS public.report_execution_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  report_key TEXT NOT NULL,
  report_name TEXT NOT NULL,
  source_module TEXT NOT NULL,
  export_format TEXT NOT NULL DEFAULT 'view' CHECK (export_format IN ('view', 'csv')),
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  row_count INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'failed')),
  error_message TEXT,
  executed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  executed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Triggers
DROP TRIGGER IF EXISTS trg_report_configs_updated_at ON public.report_configurations;
CREATE TRIGGER trg_report_configs_updated_at
  BEFORE UPDATE ON public.report_configurations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_report_schedules_updated_at ON public.report_schedules;
CREATE TRIGGER trg_report_schedules_updated_at
  BEFORE UPDATE ON public.report_schedules
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Índices
CREATE INDEX IF NOT EXISTS idx_report_configs_org
  ON public.report_configurations (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_report_schedules_org
  ON public.report_schedules (organization_id, is_active);
CREATE INDEX IF NOT EXISTS idx_report_history_org
  ON public.report_execution_history (organization_id, executed_at DESC);

-- RLS e Grants
ALTER TABLE public.report_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_execution_history ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.report_configurations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.report_schedules TO authenticated;
GRANT SELECT, INSERT ON TABLE public.report_execution_history TO authenticated;

GRANT ALL ON TABLE public.report_configurations TO service_role;
GRANT ALL ON TABLE public.report_schedules TO service_role;
GRANT ALL ON TABLE public.report_execution_history TO service_role;

DROP POLICY IF EXISTS "report_configs_select" ON public.report_configurations;
CREATE POLICY "report_configs_select" ON public.report_configurations
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "report_configs_write" ON public.report_configurations;
CREATE POLICY "report_configs_write" ON public.report_configurations
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst']));

DROP POLICY IF EXISTS "report_schedules_select" ON public.report_schedules;
CREATE POLICY "report_schedules_select" ON public.report_schedules
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "report_schedules_write" ON public.report_schedules;
CREATE POLICY "report_schedules_write" ON public.report_schedules
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']));

DROP POLICY IF EXISTS "report_history_select" ON public.report_execution_history;
CREATE POLICY "report_history_select" ON public.report_execution_history
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "report_history_insert" ON public.report_execution_history;
CREATE POLICY "report_history_insert" ON public.report_execution_history
  FOR INSERT TO authenticated
  WITH CHECK (public.is_organization_member(organization_id));
