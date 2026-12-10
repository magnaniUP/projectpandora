-- ============================================================================
-- Migration: 0014_change_management.sql
-- Descrição: Etapa 13 — Change Management (ITIL Change Enablement)
--   1. change_categories & change_templates (modelos padrão pré-aprovados)
--   2. changes (ciclo de vida completo, justificativa, agendamento)
--   3. change_risk_assessments (fatores e nível de risco calculado)
--   4. change_tasks (plano de implementação com progresso)
--   5. change_rollback_plans (plano de reversão obrigatório para alto/crítico)
--   6. change_approvals & change_cab_meetings (aprovações e atas do CAB)
--   7. change_maintenance_windows & change_links (CMDB, ITAM, SAM, Inc, Prob)
--   8. change_pir_records (Post Implementation Review) & change_activities
-- ============================================================================

-- 1. Categorias de Mudanças
CREATE TABLE IF NOT EXISTS public.change_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_change_cat_global_slug
  ON public.change_categories (slug)
  WHERE organization_id IS NULL;

INSERT INTO public.change_categories (organization_id, slug, name, sort_order)
VALUES
  (NULL, 'infrastructure', 'Infraestrutura', 10),
  (NULL, 'servers', 'Servidores', 20),
  (NULL, 'network', 'Rede', 30),
  (NULL, 'security', 'Segurança', 40),
  (NULL, 'database', 'Banco de Dados', 50),
  (NULL, 'applications', 'Aplicações', 60),
  (NULL, 'operating_systems', 'Sistemas Operacionais', 70),
  (NULL, 'cloud', 'Cloud', 80),
  (NULL, 'hardware', 'Hardware', 90),
  (NULL, 'software', 'Software', 100),
  (NULL, 'configuration', 'Configuração', 110),
  (NULL, 'it_services', 'Serviços de TI', 120),
  (NULL, 'other', 'Outros', 130)
ON CONFLICT DO NOTHING;

-- 2. Modelos de Mudança Padrão (Standard Change Templates)
CREATE TABLE IF NOT EXISTS public.change_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  category_name TEXT NOT NULL DEFAULT 'Configuração',
  default_impact TEXT NOT NULL DEFAULT 'low' CHECK (default_impact IN ('high', 'medium', 'low')),
  default_risk_level TEXT NOT NULL DEFAULT 'low' CHECK (default_risk_level IN ('low', 'medium', 'high', 'critical')),
  pre_approved_procedure TEXT NOT NULL,
  default_rollback_plan TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Janelas de Manutenção
CREATE TABLE IF NOT EXISTS public.change_maintenance_windows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  environment TEXT NOT NULL DEFAULT 'production'
    CHECK (environment IN ('production', 'staging', 'development', 'test', 'other')),
  day_of_week INT CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Mudanças (Changes)
CREATE TABLE IF NOT EXISTS public.changes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  change_number TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  change_type TEXT NOT NULL DEFAULT 'normal'
    CHECK (change_type IN ('standard', 'normal', 'emergency')),
  template_id UUID REFERENCES public.change_templates(id) ON DELETE SET NULL,

  -- Justificativa
  reason TEXT NOT NULL,
  objective TEXT,
  expected_benefits TEXT,
  consequences_if_not_done TEXT,
  business_need TEXT,

  -- Classificação e Prioridade
  category_id UUID REFERENCES public.change_categories(id) ON DELETE SET NULL,
  category_name TEXT NOT NULL DEFAULT 'Configuração',
  subcategory TEXT,
  affected_service TEXT,
  environment TEXT NOT NULL DEFAULT 'production'
    CHECK (environment IN ('production', 'staging', 'development', 'test', 'other')),
  priority TEXT NOT NULL DEFAULT 'P3' CHECK (priority IN ('P1', 'P2', 'P3', 'P4')),
  urgency TEXT NOT NULL DEFAULT 'medium' CHECK (urgency IN ('high', 'medium', 'low')),
  risk_level TEXT NOT NULL DEFAULT 'medium' CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  risk_overridden BOOLEAN NOT NULL DEFAULT false,
  risk_justification TEXT,

  -- Pessoas e Responsabilidade
  requester_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  requester_name TEXT NOT NULL,
  assigned_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  executor_group TEXT,

  -- Agendamento
  planned_start_at TIMESTAMPTZ,
  planned_end_at TIMESTAMPTZ,
  actual_start_at TIMESTAMPTZ,
  actual_end_at TIMESTAMPTZ,
  maintenance_window_id UUID REFERENCES public.change_maintenance_windows(id) ON DELETE SET NULL,
  has_schedule_conflict BOOLEAN NOT NULL DEFAULT false,

  -- Ciclo de Vida
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN (
      'draft',
      'submitted',
      'assessment',
      'awaiting_approval',
      'approved',
      'scheduled',
      'in_progress',
      'on_hold',
      'implemented',
      'under_review',
      'completed',
      'rejected',
      'cancelled',
      'failed'
    )),
  hold_reason TEXT,
  failure_reason TEXT,

  -- Vínculos opcionais ITAM & SAM (CMDB, Incidentes, Problemas em tabelas N:N)
  asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
  software_product_id UUID REFERENCES public.software_products(id) ON DELETE SET NULL,

  opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_change_org_number UNIQUE (organization_id, change_number)
);

-- 5. Avaliação de Risco Estruturada
CREATE TABLE IF NOT EXISTS public.change_risk_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  change_id UUID NOT NULL UNIQUE REFERENCES public.changes(id) ON DELETE CASCADE,
  operational_impact TEXT NOT NULL DEFAULT 'medium' CHECK (operational_impact IN ('high', 'medium', 'low')),
  financial_impact TEXT NOT NULL DEFAULT 'low' CHECK (financial_impact IN ('high', 'medium', 'low')),
  security_impact TEXT NOT NULL DEFAULT 'low' CHECK (security_impact IN ('high', 'medium', 'low')),
  availability_impact TEXT NOT NULL DEFAULT 'medium' CHECK (availability_impact IN ('high', 'medium', 'low')),
  performance_impact TEXT NOT NULL DEFAULT 'low' CHECK (performance_impact IN ('high', 'medium', 'low')),
  affected_cis_count INT NOT NULL DEFAULT 0,
  dependent_services_count INT NOT NULL DEFAULT 0,
  affected_users_estimate INT NOT NULL DEFAULT 0,
  technical_complexity TEXT NOT NULL DEFAULT 'medium' CHECK (technical_complexity IN ('high', 'medium', 'low')),
  downtime_expected BOOLEAN NOT NULL DEFAULT false,
  calculated_risk TEXT NOT NULL DEFAULT 'medium' CHECK (calculated_risk IN ('low', 'medium', 'high', 'critical')),
  contributing_factors JSONB NOT NULL DEFAULT '[]'::jsonb,
  assessed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Plano de Implementação (Atividades / Tarefas)
CREATE TABLE IF NOT EXISTS public.change_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  change_id UUID NOT NULL REFERENCES public.changes(id) ON DELETE CASCADE,
  step_order INT NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  description TEXT,
  assigned_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  executor_group TEXT,
  planned_at TIMESTAMPTZ,
  estimated_minutes INT NOT NULL DEFAULT 30,
  dependencies TEXT,
  success_criteria TEXT,
  evidence TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'completed', 'blocked', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Plano de Rollback
CREATE TABLE IF NOT EXISTS public.change_rollback_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  change_id UUID NOT NULL UNIQUE REFERENCES public.changes(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  trigger_conditions TEXT NOT NULL,
  procedures TEXT NOT NULL,
  responsible_name TEXT,
  estimated_minutes INT,
  success_criteria TEXT,
  dependencies TEXT,
  required_evidence TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Aprovações e Reuniões do CAB
CREATE TABLE IF NOT EXISTS public.change_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  change_id UUID NOT NULL REFERENCES public.changes(id) ON DELETE CASCADE,
  approver_role TEXT NOT NULL
    CHECK (approver_role IN ('manager', 'technical_owner', 'service_owner', 'security', 'change_manager', 'cab')),
  approver_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  decision TEXT NOT NULL DEFAULT 'pending'
    CHECK (decision IN ('pending', 'approved', 'rejected', 'changes_requested')),
  comments TEXT,
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.change_cab_meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  change_id UUID REFERENCES public.changes(id) ON DELETE SET NULL,
  meeting_date TIMESTAMPTZ NOT NULL,
  participants TEXT NOT NULL,
  discussions TEXT,
  decisions TEXT NOT NULL,
  justifications TEXT,
  pending_items TEXT,
  recorded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Relacionamentos (CMDB CIs, Incidentes, Problemas)
CREATE TABLE IF NOT EXISTS public.change_cis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  change_id UUID NOT NULL REFERENCES public.changes(id) ON DELETE CASCADE,
  ci_id UUID NOT NULL REFERENCES public.configuration_items(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_change_ci UNIQUE (organization_id, change_id, ci_id)
);

CREATE TABLE IF NOT EXISTS public.change_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  change_id UUID NOT NULL REFERENCES public.changes(id) ON DELETE CASCADE,
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_change_incident UNIQUE (organization_id, change_id, incident_id)
);

CREATE TABLE IF NOT EXISTS public.change_problems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  change_id UUID NOT NULL REFERENCES public.changes(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_change_problem UNIQUE (organization_id, change_id, problem_id)
);

-- 10. Post Implementation Review (PIR)
CREATE TABLE IF NOT EXISTS public.change_pir_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  change_id UUID NOT NULL UNIQUE REFERENCES public.changes(id) ON DELETE CASCADE,
  outcome TEXT NOT NULL
    CHECK (outcome IN ('successful', 'successful_with_issues', 'failed', 'rolled_back')),
  objectives_achieved BOOLEAN NOT NULL DEFAULT true,
  plan_deviations TEXT,
  caused_incidents TEXT,
  found_problems TEXT,
  observed_impact TEXT,
  rollback_needed BOOLEAN NOT NULL DEFAULT false,
  lessons_learned TEXT,
  recommendations TEXT,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Atividades e Histórico
CREATE TABLE IF NOT EXISTS public.change_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  change_id UUID NOT NULL REFERENCES public.changes(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL,
  body TEXT NOT NULL,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Triggers de updated_at e integridade entre organizações
DROP TRIGGER IF EXISTS trg_changes_updated_at ON public.changes;
CREATE TRIGGER trg_changes_updated_at
  BEFORE UPDATE ON public.changes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_change_tasks_updated_at ON public.change_tasks;
CREATE TRIGGER trg_change_tasks_updated_at
  BEFORE UPDATE ON public.change_tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.enforce_change_same_org()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_org UUID;
BEGIN
  IF TG_TABLE_NAME = 'change_cis' THEN
    SELECT organization_id INTO v_org FROM public.changes WHERE id = NEW.change_id;
    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'Mudança pertence a outra organização.';
    END IF;
    SELECT organization_id INTO v_org FROM public.configuration_items WHERE id = NEW.ci_id;
    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'CI pertence a outra organização.';
    END IF;
  END IF;

  IF TG_TABLE_NAME = 'change_incidents' THEN
    SELECT organization_id INTO v_org FROM public.incidents WHERE id = NEW.incident_id;
    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'Incidente pertence a outra organização.';
    END IF;
  END IF;

  IF TG_TABLE_NAME = 'change_problems' THEN
    SELECT organization_id INTO v_org FROM public.problems WHERE id = NEW.problem_id;
    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'Problema pertence a outra organização.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_change_cis_same_org ON public.change_cis;
CREATE TRIGGER trg_change_cis_same_org
  BEFORE INSERT ON public.change_cis
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_change_same_org();

DROP TRIGGER IF EXISTS trg_change_incidents_same_org ON public.change_incidents;
CREATE TRIGGER trg_change_incidents_same_org
  BEFORE INSERT ON public.change_incidents
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_change_same_org();

DROP TRIGGER IF EXISTS trg_change_problems_same_org ON public.change_problems;
CREATE TRIGGER trg_change_problems_same_org
  BEFORE INSERT ON public.change_problems
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_change_same_org();

-- Índices
CREATE INDEX IF NOT EXISTS idx_changes_org_status
  ON public.changes (organization_id, status, opened_at DESC);
CREATE INDEX IF NOT EXISTS idx_changes_org_schedule
  ON public.changes (organization_id, planned_start_at, planned_end_at);
CREATE INDEX IF NOT EXISTS idx_change_tasks_chg
  ON public.change_tasks (organization_id, change_id, step_order);
CREATE INDEX IF NOT EXISTS idx_change_approvals_chg
  ON public.change_approvals (organization_id, change_id);

-- RLS e Grants
ALTER TABLE public.change_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_maintenance_windows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_risk_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_rollback_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_cab_meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_cis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_pir_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_activities ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.change_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.change_templates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.change_maintenance_windows TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.changes TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.change_risk_assessments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.change_tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.change_rollback_plans TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.change_approvals TO authenticated;
GRANT SELECT, INSERT ON TABLE public.change_cab_meetings TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.change_cis TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.change_incidents TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.change_problems TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.change_pir_records TO authenticated;
GRANT SELECT, INSERT ON TABLE public.change_activities TO authenticated;

GRANT ALL ON TABLE public.change_categories TO service_role;
GRANT ALL ON TABLE public.change_templates TO service_role;
GRANT ALL ON TABLE public.change_maintenance_windows TO service_role;
GRANT ALL ON TABLE public.changes TO service_role;
GRANT ALL ON TABLE public.change_risk_assessments TO service_role;
GRANT ALL ON TABLE public.change_tasks TO service_role;
GRANT ALL ON TABLE public.change_rollback_plans TO service_role;
GRANT ALL ON TABLE public.change_approvals TO service_role;
GRANT ALL ON TABLE public.change_cab_meetings TO service_role;
GRANT ALL ON TABLE public.change_cis TO service_role;
GRANT ALL ON TABLE public.change_incidents TO service_role;
GRANT ALL ON TABLE public.change_problems TO service_role;
GRANT ALL ON TABLE public.change_pir_records TO service_role;
GRANT ALL ON TABLE public.change_activities TO service_role;

-- Policies Multi-Tenant
DROP POLICY IF EXISTS "change_categories_select" ON public.change_categories;
CREATE POLICY "change_categories_select" ON public.change_categories
  FOR SELECT TO authenticated
  USING (organization_id IS NULL OR public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "change_templates_select" ON public.change_templates;
CREATE POLICY "change_templates_select" ON public.change_templates
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "change_templates_write" ON public.change_templates;
CREATE POLICY "change_templates_write" ON public.change_templates
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']));

DROP POLICY IF EXISTS "change_mw_select" ON public.change_maintenance_windows;
CREATE POLICY "change_mw_select" ON public.change_maintenance_windows
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "change_mw_write" ON public.change_maintenance_windows;
CREATE POLICY "change_mw_write" ON public.change_maintenance_windows
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']));

DROP POLICY IF EXISTS "changes_select" ON public.changes;
CREATE POLICY "changes_select" ON public.changes
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "changes_write" ON public.changes;
CREATE POLICY "changes_write" ON public.changes
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "change_risk_select" ON public.change_risk_assessments;
CREATE POLICY "change_risk_select" ON public.change_risk_assessments
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "change_risk_write" ON public.change_risk_assessments;
CREATE POLICY "change_risk_write" ON public.change_risk_assessments
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "change_tasks_select" ON public.change_tasks;
CREATE POLICY "change_tasks_select" ON public.change_tasks
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "change_tasks_write" ON public.change_tasks;
CREATE POLICY "change_tasks_write" ON public.change_tasks
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "change_rollback_select" ON public.change_rollback_plans;
CREATE POLICY "change_rollback_select" ON public.change_rollback_plans
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "change_rollback_write" ON public.change_rollback_plans;
CREATE POLICY "change_rollback_write" ON public.change_rollback_plans
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "change_approvals_select" ON public.change_approvals;
CREATE POLICY "change_approvals_select" ON public.change_approvals
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "change_approvals_write" ON public.change_approvals;
CREATE POLICY "change_approvals_write" ON public.change_approvals
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "change_cab_select" ON public.change_cab_meetings;
CREATE POLICY "change_cab_select" ON public.change_cab_meetings
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "change_cab_write" ON public.change_cab_meetings;
CREATE POLICY "change_cab_write" ON public.change_cab_meetings
  FOR INSERT TO authenticated
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']));

DROP POLICY IF EXISTS "change_cis_select" ON public.change_cis;
CREATE POLICY "change_cis_select" ON public.change_cis
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "change_cis_write" ON public.change_cis;
CREATE POLICY "change_cis_write" ON public.change_cis
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "change_incidents_select" ON public.change_incidents;
CREATE POLICY "change_incidents_select" ON public.change_incidents
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "change_incidents_write" ON public.change_incidents;
CREATE POLICY "change_incidents_write" ON public.change_incidents
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "change_problems_select" ON public.change_problems;
CREATE POLICY "change_problems_select" ON public.change_problems
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "change_problems_write" ON public.change_problems;
CREATE POLICY "change_problems_write" ON public.change_problems
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "change_pir_select" ON public.change_pir_records;
CREATE POLICY "change_pir_select" ON public.change_pir_records
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "change_pir_write" ON public.change_pir_records;
CREATE POLICY "change_pir_write" ON public.change_pir_records
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "change_activities_select" ON public.change_activities;
CREATE POLICY "change_activities_select" ON public.change_activities
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "change_activities_insert" ON public.change_activities;
CREATE POLICY "change_activities_insert" ON public.change_activities
  FOR INSERT TO authenticated
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));
