-- ============================================================================
-- Migration: 0013_problem_management.sql
-- Descrição: Etapa 12 — Problem Management
--   1. problem_categories
--   2. problems (ciclo de vida, priorização, ITAM/SAM)
--   3. problem_incidents (vínculo N:N com incidents sem alterar ciclo de vida)
--   4. problem_cis (vínculo N:N com configuration_items)
--   5. problem_rca_records & problem_rca_items (5 Whys, Ishikawa, Timeline)
--   6. known_errors (KEDB e workarounds)
--   7. problem_actions (planos de ação)
--   8. problem_activities (notas internas, técnicas e histórico)
-- ============================================================================

-- 1. Categorias de Problemas
CREATE TABLE IF NOT EXISTS public.problem_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_problem_cat_global_slug
  ON public.problem_categories (slug)
  WHERE organization_id IS NULL;

INSERT INTO public.problem_categories (organization_id, slug, name, sort_order)
VALUES
  (NULL, 'infrastructure', 'Infraestrutura', 10),
  (NULL, 'servers', 'Servidores & Virtualização', 20),
  (NULL, 'network', 'Rede & Conectividade', 30),
  (NULL, 'systems_apps', 'Sistemas e Aplicações', 40),
  (NULL, 'database', 'Banco de Dados', 50),
  (NULL, 'software', 'Software & Licenciamento', 60),
  (NULL, 'security', 'Segurança & Acesso', 70),
  (NULL, 'hardware', 'Hardware & Periféricos', 80),
  (NULL, 'other', 'Outros', 90)
ON CONFLICT DO NOTHING;

-- 2. Problemas
CREATE TABLE IF NOT EXISTS public.problems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  problem_number TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  origin TEXT NOT NULL DEFAULT 'incident'
    CHECK (origin IN ('incident', 'proactive_analysis', 'monitoring', 'discovery', 'audit', 'other')),
  problem_type TEXT NOT NULL DEFAULT 'reactive'
    CHECK (problem_type IN ('reactive', 'proactive', 'recurring')),
  category_id UUID REFERENCES public.problem_categories(id) ON DELETE SET NULL,
  category_name TEXT NOT NULL DEFAULT 'Outros',
  subcategory TEXT,
  affected_service TEXT,
  service_criticality TEXT NOT NULL DEFAULT 'medium'
    CHECK (service_criticality IN ('critical', 'high', 'medium', 'low')),
  environment TEXT NOT NULL DEFAULT 'production'
    CHECK (environment IN ('production', 'staging', 'development', 'test', 'other')),

  -- Impacto e Prioridade
  impact TEXT NOT NULL CHECK (impact IN ('high', 'medium', 'low')),
  urgency TEXT NOT NULL CHECK (urgency IN ('high', 'medium', 'low')),
  priority TEXT NOT NULL CHECK (priority IN ('P1', 'P2', 'P3', 'P4')),
  priority_overridden BOOLEAN NOT NULL DEFAULT false,
  priority_justification TEXT,

  -- Ciclo de Vida e Responsabilidade
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN (
      'new',
      'assessment',
      'investigation',
      'root_cause_identified',
      'known_error',
      'workaround_available',
      'resolution_in_progress',
      'resolved',
      'closed',
      'cancelled'
    )),
  assigned_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_group TEXT,

  -- Vínculos opcionais ITAM & SAM (CMDB via problem_cis)
  asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
  software_product_id UUID REFERENCES public.software_products(id) ON DELETE SET NULL,

  -- Resolução e Encerramento
  resolution_summary TEXT,
  closure_justification TEXT,
  resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  closed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  closed_at TIMESTAMPTZ,

  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_problem_org_number UNIQUE (organization_id, problem_number)
);

-- 3. Vinculação N:N Problemas <-> Incidentes
CREATE TABLE IF NOT EXISTS public.problem_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  linked_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_problem_incident UNIQUE (organization_id, problem_id, incident_id)
);

-- 4. Vinculação N:N Problemas <-> CIs da CMDB
CREATE TABLE IF NOT EXISTS public.problem_cis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
  ci_id UUID NOT NULL REFERENCES public.configuration_items(id) ON DELETE CASCADE,
  linked_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_problem_ci UNIQUE (organization_id, problem_id, ci_id)
);

-- 5. Análise de Causa-Raiz (RCA)
CREATE TABLE IF NOT EXISTS public.problem_rca_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL UNIQUE REFERENCES public.problems(id) ON DELETE CASCADE,
  root_cause_status TEXT NOT NULL DEFAULT 'unknown'
    CHECK (root_cause_status IN ('unknown', 'probable', 'confirmed')),
  symptoms TEXT,
  observed_problem TEXT,
  probable_cause TEXT,
  confirmed_root_cause TEXT,
  evidence_summary TEXT,
  hypotheses TEXT,
  tests_performed TEXT,
  test_results TEXT,
  contributing_factors TEXT,
  technical_impact TEXT,
  operational_impact TEXT,
  conclusions TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.problem_rca_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
  method TEXT NOT NULL
    CHECK (method IN ('5_whys', 'ishikawa', 'timeline', 'related_events')),
  category TEXT,
  prompt_or_step TEXT NOT NULL,
  answer_or_finding TEXT NOT NULL,
  conclusion TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Erros Conhecidos (KEDB) e Workarounds
CREATE TABLE IF NOT EXISTS public.known_errors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
  ke_number TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  known_symptoms TEXT NOT NULL,
  identified_cause TEXT,
  workaround TEXT NOT NULL,
  limitations TEXT,
  risks TEXT,
  operational_instructions TEXT,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'inactive')),
  owner_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_known_error_org_number UNIQUE (organization_id, ke_number)
);

-- 7. Planos de Ação
CREATE TABLE IF NOT EXISTS public.problem_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  assigned_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_group TEXT,
  start_date DATE,
  due_date DATE,
  priority TEXT NOT NULL DEFAULT 'P3' CHECK (priority IN ('P1', 'P2', 'P3', 'P4')),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled', 'blocked')),
  result TEXT,
  evidence TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Atividades e Histórico
CREATE TABLE IF NOT EXISTS public.problem_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL
    CHECK (activity_type IN (
      'internal_note',
      'technical_note',
      'investigation_update',
      'evidence',
      'status_change',
      'priority_change',
      'assignment_change',
      'action_update'
    )),
  is_internal BOOLEAN NOT NULL DEFAULT true,
  body TEXT NOT NULL,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Triggers de updated_at e integridade entre organizações
DROP TRIGGER IF EXISTS trg_problems_updated_at ON public.problems;
CREATE TRIGGER trg_problems_updated_at
  BEFORE UPDATE ON public.problems
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_problem_rca_records_updated_at ON public.problem_rca_records;
CREATE TRIGGER trg_problem_rca_records_updated_at
  BEFORE UPDATE ON public.problem_rca_records
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_known_errors_updated_at ON public.known_errors;
CREATE TRIGGER trg_known_errors_updated_at
  BEFORE UPDATE ON public.known_errors
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_problem_actions_updated_at ON public.problem_actions;
CREATE TRIGGER trg_problem_actions_updated_at
  BEFORE UPDATE ON public.problem_actions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.enforce_problem_same_org()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_org UUID;
BEGIN
  IF TG_TABLE_NAME = 'problem_incidents' THEN
    SELECT organization_id INTO v_org FROM public.problems WHERE id = NEW.problem_id;
    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'Problema pertence a outra organização.';
    END IF;
    SELECT organization_id INTO v_org FROM public.incidents WHERE id = NEW.incident_id;
    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'Incidente pertence a outra organização.';
    END IF;
  END IF;

  IF TG_TABLE_NAME = 'problem_cis' THEN
    SELECT organization_id INTO v_org FROM public.problems WHERE id = NEW.problem_id;
    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'Problema pertence a outra organização.';
    END IF;
    SELECT organization_id INTO v_org FROM public.configuration_items WHERE id = NEW.ci_id;
    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'CI pertence a outra organização.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_problem_incidents_same_org ON public.problem_incidents;
CREATE TRIGGER trg_problem_incidents_same_org
  BEFORE INSERT ON public.problem_incidents
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_problem_same_org();

DROP TRIGGER IF EXISTS trg_problem_cis_same_org ON public.problem_cis;
CREATE TRIGGER trg_problem_cis_same_org
  BEFORE INSERT ON public.problem_cis
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_problem_same_org();

-- Índices
CREATE INDEX IF NOT EXISTS idx_problems_org_status
  ON public.problems (organization_id, status, opened_at DESC);
CREATE INDEX IF NOT EXISTS idx_problems_org_priority
  ON public.problems (organization_id, priority);
CREATE INDEX IF NOT EXISTS idx_problem_incidents_prob
  ON public.problem_incidents (organization_id, problem_id);
CREATE INDEX IF NOT EXISTS idx_problem_cis_prob
  ON public.problem_cis (organization_id, problem_id);
CREATE INDEX IF NOT EXISTS idx_known_errors_org_status
  ON public.known_errors (organization_id, status);
CREATE INDEX IF NOT EXISTS idx_problem_actions_prob
  ON public.problem_actions (organization_id, problem_id, status);

-- RLS e Grants
ALTER TABLE public.problem_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problem_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problem_cis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problem_rca_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problem_rca_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.known_errors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problem_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problem_activities ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.problem_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.problems TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.problem_incidents TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.problem_cis TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.problem_rca_records TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.problem_rca_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.known_errors TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.problem_actions TO authenticated;
GRANT SELECT, INSERT ON TABLE public.problem_activities TO authenticated;

GRANT ALL ON TABLE public.problem_categories TO service_role;
GRANT ALL ON TABLE public.problems TO service_role;
GRANT ALL ON TABLE public.problem_incidents TO service_role;
GRANT ALL ON TABLE public.problem_cis TO service_role;
GRANT ALL ON TABLE public.problem_rca_records TO service_role;
GRANT ALL ON TABLE public.problem_rca_items TO service_role;
GRANT ALL ON TABLE public.known_errors TO service_role;
GRANT ALL ON TABLE public.problem_actions TO service_role;
GRANT ALL ON TABLE public.problem_activities TO service_role;

-- Policies Multi-Tenant
DROP POLICY IF EXISTS "problem_categories_select" ON public.problem_categories;
CREATE POLICY "problem_categories_select" ON public.problem_categories
  FOR SELECT TO authenticated
  USING (organization_id IS NULL OR public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "problems_select" ON public.problems;
CREATE POLICY "problems_select" ON public.problems
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "problems_write" ON public.problems;
CREATE POLICY "problems_write" ON public.problems
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "problem_incidents_select" ON public.problem_incidents;
CREATE POLICY "problem_incidents_select" ON public.problem_incidents
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "problem_incidents_write" ON public.problem_incidents;
CREATE POLICY "problem_incidents_write" ON public.problem_incidents
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "problem_cis_select" ON public.problem_cis;
CREATE POLICY "problem_cis_select" ON public.problem_cis
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "problem_cis_write" ON public.problem_cis;
CREATE POLICY "problem_cis_write" ON public.problem_cis
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "problem_rca_records_select" ON public.problem_rca_records;
CREATE POLICY "problem_rca_records_select" ON public.problem_rca_records
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "problem_rca_records_write" ON public.problem_rca_records;
CREATE POLICY "problem_rca_records_write" ON public.problem_rca_records
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "problem_rca_items_select" ON public.problem_rca_items;
CREATE POLICY "problem_rca_items_select" ON public.problem_rca_items
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "problem_rca_items_write" ON public.problem_rca_items;
CREATE POLICY "problem_rca_items_write" ON public.problem_rca_items
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "known_errors_select" ON public.known_errors;
CREATE POLICY "known_errors_select" ON public.known_errors
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "known_errors_write" ON public.known_errors;
CREATE POLICY "known_errors_write" ON public.known_errors
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "problem_actions_select" ON public.problem_actions;
CREATE POLICY "problem_actions_select" ON public.problem_actions
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "problem_actions_write" ON public.problem_actions;
CREATE POLICY "problem_actions_write" ON public.problem_actions
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "problem_activities_select" ON public.problem_activities;
CREATE POLICY "problem_activities_select" ON public.problem_activities
  FOR SELECT TO authenticated
  USING (
    public.is_organization_member(organization_id)
    AND (
      NOT is_internal
      OR public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst'])
    )
  );

DROP POLICY IF EXISTS "problem_activities_insert" ON public.problem_activities;
CREATE POLICY "problem_activities_insert" ON public.problem_activities
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician'])
  );
