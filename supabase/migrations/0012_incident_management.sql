-- ============================================================================
-- Migration: 0012_incident_management.sql
-- Descrição: Etapa 11 — Incident Management
--   1. incident_categories (categorias configuráveis globais e por organização)
--   2. incident_priority_matrix (matriz Impacto x Urgência configurável)
--   3. incident_sla_policies (políticas de SLA configuráveis)
--   4. incidents (ciclo de vida, CMDB/ITAM/SAM, SLA e investigação/resolução)
--   5. incident_activities (notas internas protegidas por RLS e mensagens públicas)
--   6. incident_assignments (histórico de atribuições)
--   7. incident_relationships (incidentes relacionados e recorrentes)
-- ============================================================================

-- 1. Categorias de Incidentes (NULL organization_id = padrão global)
CREATE TABLE IF NOT EXISTS public.incident_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  subcategories TEXT[] NOT NULL DEFAULT '{}'::text[],
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_incident_cat_global_slug
  ON public.incident_categories (slug)
  WHERE organization_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_incident_cat_org_slug
  ON public.incident_categories (organization_id, slug)
  WHERE organization_id IS NOT NULL;

INSERT INTO public.incident_categories (organization_id, slug, name, subcategories, sort_order)
VALUES
  (NULL, 'hardware', 'Hardware', ARRAY['Desktop', 'Notebook', 'Servidor físico', 'Componente'], 10),
  (NULL, 'software', 'Software', ARRAY['Sistema operacional', 'Aplicação corporativa', 'Licenciamento'], 20),
  (NULL, 'network', 'Rede', ARRAY['Wi-Fi', 'Switch/Roteador', 'VPN', 'Link Internet'], 30),
  (NULL, 'servers', 'Servidores', ARRAY['Linux', 'Windows Server', 'Virtualização'], 40),
  (NULL, 'systems_apps', 'Sistemas e Aplicações', ARRAY['ERP', 'CRM', 'Portal Web', 'API'], 50),
  (NULL, 'database', 'Banco de Dados', ARRAY['PostgreSQL', 'SQL Server', 'Performance', 'Backup'], 60),
  (NULL, 'security', 'Segurança', ARRAY['Firewall', 'Malware', 'Acesso suspeito'], 70),
  (NULL, 'access_auth', 'Acesso e Autenticação', ARRAY['Reset de senha', 'MFA', 'Permissões'], 80),
  (NULL, 'email_comm', 'E-mail e Comunicação', ARRAY['E-mail corporativo', 'Mensageria', 'Telefonia'], 90),
  (NULL, 'cloud_infra', 'Cloud e Infraestrutura', ARRAY['AWS/GCP/Azure', 'Storage', 'Datacenter'], 100),
  (NULL, 'printers_peripherals', 'Impressoras e Periféricos', ARRAY['Impressora', 'Scanner', 'Monitor'], 110),
  (NULL, 'other', 'Outros', ARRAY['Geral'], 120)
ON CONFLICT DO NOTHING;

-- 2. Matriz de Prioridade configurável por organização
CREATE TABLE IF NOT EXISTS public.incident_priority_matrix (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  impact TEXT NOT NULL CHECK (impact IN ('high', 'medium', 'low')),
  urgency TEXT NOT NULL CHECK (urgency IN ('high', 'medium', 'low')),
  priority TEXT NOT NULL CHECK (priority IN ('P1', 'P2', 'P3', 'P4')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_priority_matrix_org UNIQUE (organization_id, impact, urgency)
);

-- 3. Políticas de SLA configuráveis por organização
CREATE TABLE IF NOT EXISTS public.incident_sla_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('P1', 'P2', 'P3', 'P4')),
  first_response_minutes INT NOT NULL CHECK (first_response_minutes > 0),
  resolution_minutes INT NOT NULL CHECK (resolution_minutes > 0),
  calendar_type TEXT NOT NULL DEFAULT 'business_hours'
    CHECK (calendar_type IN ('24x7', 'business_hours')),
  business_start_hour INT NOT NULL DEFAULT 8 CHECK (business_start_hour BETWEEN 0 AND 23),
  business_end_hour INT NOT NULL DEFAULT 18 CHECK (business_end_hour BETWEEN 1 AND 24),
  business_days INT[] NOT NULL DEFAULT ARRAY[1, 2, 3, 4, 5],
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Incidentes
CREATE TABLE IF NOT EXISTS public.incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  incident_number TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Solicitante
  requester_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  requester_name TEXT NOT NULL,
  requester_email TEXT,
  requester_department TEXT,
  requester_location TEXT,

  -- Classificação
  channel TEXT NOT NULL DEFAULT 'portal'
    CHECK (channel IN ('portal', 'email', 'phone', 'chat', 'monitoring', 'internal')),
  origin TEXT NOT NULL DEFAULT 'user'
    CHECK (origin IN ('user', 'monitoring', 'discovery', 'support', 'security', 'other')),
  category_id UUID REFERENCES public.incident_categories(id) ON DELETE SET NULL,
  category_name TEXT NOT NULL DEFAULT 'Outros',
  subcategory TEXT,
  incident_type TEXT NOT NULL DEFAULT 'failure'
    CHECK (incident_type IN ('failure', 'degradation', 'interruption', 'access_issue', 'security_alert', 'other')),
  affected_service TEXT,
  environment TEXT NOT NULL DEFAULT 'production'
    CHECK (environment IN ('production', 'staging', 'development', 'test', 'other')),

  -- Vínculos CMDB, ITAM e SAM
  ci_id UUID REFERENCES public.configuration_items(id) ON DELETE SET NULL,
  asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
  software_product_id UUID REFERENCES public.software_products(id) ON DELETE SET NULL,

  -- Impacto, Urgência e Prioridade
  impact TEXT NOT NULL CHECK (impact IN ('high', 'medium', 'low')),
  urgency TEXT NOT NULL CHECK (urgency IN ('high', 'medium', 'low')),
  priority TEXT NOT NULL CHECK (priority IN ('P1', 'P2', 'P3', 'P4')),
  priority_overridden BOOLEAN NOT NULL DEFAULT false,
  priority_justification TEXT,

  -- Ciclo de Vida e Atribuição
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'open', 'assigned', 'in_progress', 'pending', 'on_hold', 'resolved', 'closed', 'cancelled')),
  assigned_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_group TEXT,

  -- SLA
  sla_policy_id UUID REFERENCES public.incident_sla_policies(id) ON DELETE SET NULL,
  first_response_due_at TIMESTAMPTZ,
  resolution_due_at TIMESTAMPTZ,
  first_responded_at TIMESTAMPTZ,
  sla_paused_at TIMESTAMPTZ,
  sla_paused_seconds INT NOT NULL DEFAULT 0,
  sla_status TEXT NOT NULL DEFAULT 'within_sla'
    CHECK (sla_status IN ('within_sla', 'at_risk', 'breached', 'paused', 'completed')),

  -- Investigação e Resolução
  symptoms TEXT,
  observed_impact TEXT,
  diagnosis TEXT,
  root_cause TEXT,
  actions_taken TEXT,
  resolution_summary TEXT,
  technical_notes TEXT,
  resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  closed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  closed_at TIMESTAMPTZ,
  reopened_count INT NOT NULL DEFAULT 0,

  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_incident_org_number UNIQUE (organization_id, incident_number)
);

-- 5. Atividades e Comunicação (comentários internos vs públicos)
CREATE TABLE IF NOT EXISTS public.incident_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL
    CHECK (activity_type IN (
      'public_comment',
      'internal_note',
      'technical_note',
      'status_change',
      'assignment_change',
      'priority_change',
      'sla_event',
      'resolution'
    )),
  is_internal BOOLEAN NOT NULL DEFAULT false,
  body TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Histórico de Atribuições
CREATE TABLE IF NOT EXISTS public.incident_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  previous_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  new_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  previous_group TEXT,
  new_group TEXT,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Relacionamento entre Incidentes
CREATE TABLE IF NOT EXISTS public.incident_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  source_incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  target_incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  relationship_type TEXT NOT NULL
    CHECK (relationship_type IN ('related_to', 'duplicate_of', 'parent_of', 'child_of', 'recurring_with')),
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_incident_rel_not_self CHECK (source_incident_id <> target_incident_id),
  CONSTRAINT uq_incident_rel_unique UNIQUE (organization_id, source_incident_id, target_incident_id, relationship_type)
);

-- Triggers de updated_at e integridade entre organizações
DROP TRIGGER IF EXISTS trg_incident_priority_matrix_updated_at ON public.incident_priority_matrix;
CREATE TRIGGER trg_incident_priority_matrix_updated_at
  BEFORE UPDATE ON public.incident_priority_matrix
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_incident_sla_policies_updated_at ON public.incident_sla_policies;
CREATE TRIGGER trg_incident_sla_policies_updated_at
  BEFORE UPDATE ON public.incident_sla_policies
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_incidents_updated_at ON public.incidents;
CREATE TRIGGER trg_incidents_updated_at
  BEFORE UPDATE ON public.incidents
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.enforce_incident_same_org()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_org UUID;
BEGIN
  IF TG_TABLE_NAME = 'incidents' THEN
    IF NEW.ci_id IS NOT NULL THEN
      SELECT organization_id INTO v_org FROM public.configuration_items WHERE id = NEW.ci_id;
      IF v_org IS NULL OR v_org <> NEW.organization_id THEN
        RAISE EXCEPTION 'CI vinculado pertence a outra organização.';
      END IF;
    END IF;
    IF NEW.asset_id IS NOT NULL THEN
      SELECT organization_id INTO v_org FROM public.assets WHERE id = NEW.asset_id;
      IF v_org IS NULL OR v_org <> NEW.organization_id THEN
        RAISE EXCEPTION 'Ativo patrimonial vinculado pertence a outra organização.';
      END IF;
    END IF;
    IF NEW.software_product_id IS NOT NULL THEN
      SELECT organization_id INTO v_org FROM public.software_products WHERE id = NEW.software_product_id;
      IF v_org IS NULL OR v_org <> NEW.organization_id THEN
        RAISE EXCEPTION 'Software vinculado pertence a outra organização.';
      END IF;
    END IF;
    IF NEW.sla_policy_id IS NOT NULL THEN
      SELECT organization_id INTO v_org FROM public.incident_sla_policies WHERE id = NEW.sla_policy_id;
      IF v_org IS NULL OR v_org <> NEW.organization_id THEN
        RAISE EXCEPTION 'Política de SLA pertence a outra organização.';
      END IF;
    END IF;
  END IF;

  IF TG_TABLE_NAME IN ('incident_activities', 'incident_assignments') THEN
    SELECT organization_id INTO v_org FROM public.incidents WHERE id = NEW.incident_id;
    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'Incidente pertence a outra organização.';
    END IF;
  END IF;

  IF TG_TABLE_NAME = 'incident_relationships' THEN
    SELECT organization_id INTO v_org FROM public.incidents WHERE id = NEW.source_incident_id;
    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'Incidente origem pertence a outra organização.';
    END IF;
    SELECT organization_id INTO v_org FROM public.incidents WHERE id = NEW.target_incident_id;
    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'Incidente destino pertence a outra organização.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_incidents_same_org ON public.incidents;
CREATE TRIGGER trg_incidents_same_org
  BEFORE INSERT OR UPDATE ON public.incidents
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_incident_same_org();

DROP TRIGGER IF EXISTS trg_incident_activities_same_org ON public.incident_activities;
CREATE TRIGGER trg_incident_activities_same_org
  BEFORE INSERT ON public.incident_activities
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_incident_same_org();

DROP TRIGGER IF EXISTS trg_incident_assignments_same_org ON public.incident_assignments;
CREATE TRIGGER trg_incident_assignments_same_org
  BEFORE INSERT ON public.incident_assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_incident_same_org();

DROP TRIGGER IF EXISTS trg_incident_relationships_same_org ON public.incident_relationships;
CREATE TRIGGER trg_incident_relationships_same_org
  BEFORE INSERT ON public.incident_relationships
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_incident_same_org();

-- Índices
CREATE INDEX IF NOT EXISTS idx_incidents_org_status
  ON public.incidents (organization_id, status, opened_at DESC);
CREATE INDEX IF NOT EXISTS idx_incidents_org_priority
  ON public.incidents (organization_id, priority, status);
CREATE INDEX IF NOT EXISTS idx_incidents_org_assigned
  ON public.incidents (organization_id, assigned_user_id);
CREATE INDEX IF NOT EXISTS idx_incidents_org_ci
  ON public.incidents (organization_id, ci_id) WHERE ci_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_incident_activities_inc
  ON public.incident_activities (organization_id, incident_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_incident_assignments_inc
  ON public.incident_assignments (organization_id, incident_id, created_at DESC);

-- RLS e Grants
ALTER TABLE public.incident_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_priority_matrix ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_sla_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_relationships ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.incident_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.incident_priority_matrix TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.incident_sla_policies TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.incidents TO authenticated;
GRANT SELECT, INSERT ON TABLE public.incident_activities TO authenticated;
GRANT SELECT, INSERT ON TABLE public.incident_assignments TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.incident_relationships TO authenticated;

GRANT ALL ON TABLE public.incident_categories TO service_role;
GRANT ALL ON TABLE public.incident_priority_matrix TO service_role;
GRANT ALL ON TABLE public.incident_sla_policies TO service_role;
GRANT ALL ON TABLE public.incidents TO service_role;
GRANT ALL ON TABLE public.incident_activities TO service_role;
GRANT ALL ON TABLE public.incident_assignments TO service_role;
GRANT ALL ON TABLE public.incident_relationships TO service_role;

-- Policies Multi-Tenant
DROP POLICY IF EXISTS "incident_categories_select" ON public.incident_categories;
CREATE POLICY "incident_categories_select" ON public.incident_categories
  FOR SELECT TO authenticated
  USING (organization_id IS NULL OR public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "incident_categories_write" ON public.incident_categories;
CREATE POLICY "incident_categories_write" ON public.incident_categories
  FOR ALL TO authenticated
  USING (organization_id IS NOT NULL AND public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']))
  WITH CHECK (organization_id IS NOT NULL AND public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']));

DROP POLICY IF EXISTS "incident_priority_matrix_select" ON public.incident_priority_matrix;
CREATE POLICY "incident_priority_matrix_select" ON public.incident_priority_matrix
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "incident_priority_matrix_write" ON public.incident_priority_matrix;
CREATE POLICY "incident_priority_matrix_write" ON public.incident_priority_matrix
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']));

DROP POLICY IF EXISTS "incident_sla_policies_select" ON public.incident_sla_policies;
CREATE POLICY "incident_sla_policies_select" ON public.incident_sla_policies
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "incident_sla_policies_write" ON public.incident_sla_policies;
CREATE POLICY "incident_sla_policies_write" ON public.incident_sla_policies
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']));

DROP POLICY IF EXISTS "incidents_select" ON public.incidents;
CREATE POLICY "incidents_select" ON public.incidents
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "incidents_insert" ON public.incidents;
CREATE POLICY "incidents_insert" ON public.incidents
  FOR INSERT TO authenticated
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst']));

DROP POLICY IF EXISTS "incidents_update" ON public.incidents;
CREATE POLICY "incidents_update" ON public.incidents
  FOR UPDATE TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst']));

-- Proteção de comentários internos no nível de RLS: viewer não visualiza is_internal = true
DROP POLICY IF EXISTS "incident_activities_select" ON public.incident_activities;
CREATE POLICY "incident_activities_select" ON public.incident_activities
  FOR SELECT TO authenticated
  USING (
    public.is_organization_member(organization_id)
    AND (
      NOT is_internal
      OR public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst'])
    )
  );

DROP POLICY IF EXISTS "incident_activities_insert" ON public.incident_activities;
CREATE POLICY "incident_activities_insert" ON public.incident_activities
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_organization_member(organization_id)
    AND (
      NOT is_internal
      OR public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst'])
    )
  );

DROP POLICY IF EXISTS "incident_assignments_select" ON public.incident_assignments;
CREATE POLICY "incident_assignments_select" ON public.incident_assignments
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "incident_assignments_insert" ON public.incident_assignments;
CREATE POLICY "incident_assignments_insert" ON public.incident_assignments
  FOR INSERT TO authenticated
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

DROP POLICY IF EXISTS "incident_relationships_select" ON public.incident_relationships;
CREATE POLICY "incident_relationships_select" ON public.incident_relationships
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "incident_relationships_write" ON public.incident_relationships;
CREATE POLICY "incident_relationships_write" ON public.incident_relationships
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));
