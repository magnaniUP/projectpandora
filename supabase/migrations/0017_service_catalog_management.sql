-- ============================================================================
-- Migration: 0017_service_catalog_management.sql
-- Descrição: Etapa 15.1 — IT Service Catalog Management
--   1. service_categories (administráveis, globais + por organização)
--   2. service_catalog_items (serviços de TI, ciclo de vida, vínculo com CMDB CI)
--   3. service_offerings (ofertas de serviço vinculadas a incident_sla_policies)
--   4. service_catalog_history (histórico de ciclo de vida e publicações)
-- ============================================================================

-- 1. Categorias de Serviços
CREATE TABLE IF NOT EXISTS public.service_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_service_cat_global_slug
  ON public.service_categories (slug)
  WHERE organization_id IS NULL;

INSERT INTO public.service_categories (organization_id, slug, name, sort_order)
VALUES
  (NULL, 'infrastructure', 'Infraestrutura', 10),
  (NULL, 'network_conn', 'Redes e Conectividade', 20),
  (NULL, 'servers_hosting', 'Servidores e Hospedagem', 30),
  (NULL, 'cloud_services', 'Cloud Services', 40),
  (NULL, 'systems_apps', 'Sistemas e Aplicações', 50),
  (NULL, 'database', 'Banco de Dados', 60),
  (NULL, 'security', 'Segurança da Informação', 70),
  (NULL, 'comm_collab', 'Comunicação e Colaboração', 80),
  (NULL, 'email_prod', 'E-mail e Produtividade', 90),
  (NULL, 'user_support', 'Suporte ao Usuário', 100),
  (NULL, 'backup_recovery', 'Backup e Recuperação', 110),
  (NULL, 'access_identity', 'Acesso e Identidade', 120)
ON CONFLICT DO NOTHING;

-- 2. Serviços do Catálogo de TI
CREATE TABLE IF NOT EXISTS public.service_catalog_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  service_code TEXT NOT NULL,
  name TEXT NOT NULL,
  short_description TEXT NOT NULL,
  detailed_description TEXT,
  category_id UUID REFERENCES public.service_categories(id) ON DELETE SET NULL,
  category_name TEXT NOT NULL DEFAULT 'Sistemas e Aplicações',
  subcategory TEXT,
  service_scope TEXT NOT NULL DEFAULT 'corporate'
    CHECK (service_scope IN ('internal', 'corporate', 'shared')),
  target_audience TEXT NOT NULL DEFAULT 'Colaboradores da Organização',
  business_area TEXT,
  business_value TEXT,
  criticality TEXT NOT NULL DEFAULT 'medium'
    CHECK (criticality IN ('critical', 'high', 'medium', 'low')),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'in_review', 'approved', 'published', 'suspended', 'discontinued')),

  -- Responsáveis e Operação
  service_owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  technical_owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  business_owner_name TEXT,
  support_team TEXT,
  support_channel TEXT,
  operation_hours TEXT DEFAULT '24x7',
  support_hours TEXT DEFAULT 'Segunda a Sexta, 08h às 18h',
  maintenance_window TEXT,
  configured_availability TEXT DEFAULT '99.5% (configurada — não monitorada em tempo real)',
  procedures_notes TEXT,
  documentation_url TEXT,
  notes TEXT,

  -- Integração com CMDB (sem duplicar CIs)
  ci_id UUID REFERENCES public.configuration_items(id) ON DELETE SET NULL,

  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_service_catalog_org_code UNIQUE (organization_id, service_code)
);

-- 3. Ofertas de Serviços (Service Offerings) reutilizando incident_sla_policies
CREATE TABLE IF NOT EXISTS public.service_offerings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES public.service_catalog_items(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  eligible_audience TEXT DEFAULT 'Todos os colaboradores',
  service_conditions TEXT,
  support_hours TEXT DEFAULT 'Segunda a Sexta, 08h às 18h',
  informed_availability TEXT DEFAULT '99.5%',
  criticality TEXT NOT NULL DEFAULT 'medium'
    CHECK (criticality IN ('critical', 'high', 'medium', 'low')),
  support_info TEXT,
  support_channel TEXT DEFAULT 'Portal ITSM',
  sla_policy_id UUID REFERENCES public.incident_sla_policies(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'suspended', 'discontinued')),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Histórico do Ciclo de Vida do Serviço
CREATE TABLE IF NOT EXISTS public.service_catalog_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES public.service_catalog_items(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  notes TEXT,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Triggers
DROP TRIGGER IF EXISTS trg_service_catalog_items_updated_at ON public.service_catalog_items;
CREATE TRIGGER trg_service_catalog_items_updated_at
  BEFORE UPDATE ON public.service_catalog_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_service_offerings_updated_at ON public.service_offerings;
CREATE TRIGGER trg_service_offerings_updated_at
  BEFORE UPDATE ON public.service_offerings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Índices
CREATE INDEX IF NOT EXISTS idx_service_catalog_org_status
  ON public.service_catalog_items (organization_id, status, name);
CREATE INDEX IF NOT EXISTS idx_service_offerings_srv
  ON public.service_offerings (organization_id, service_id);
CREATE INDEX IF NOT EXISTS idx_service_history_srv
  ON public.service_catalog_history (organization_id, service_id, created_at DESC);

-- RLS e Grants
ALTER TABLE public.service_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_catalog_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_offerings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_catalog_history ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.service_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.service_catalog_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.service_offerings TO authenticated;
GRANT SELECT, INSERT ON TABLE public.service_catalog_history TO authenticated;

GRANT ALL ON TABLE public.service_categories TO service_role;
GRANT ALL ON TABLE public.service_catalog_items TO service_role;
GRANT ALL ON TABLE public.service_offerings TO service_role;
GRANT ALL ON TABLE public.service_catalog_history TO service_role;

-- Policies Multi-Tenant
DROP POLICY IF EXISTS "service_categories_select" ON public.service_categories;
CREATE POLICY "service_categories_select" ON public.service_categories
  FOR SELECT TO authenticated
  USING (organization_id IS NULL OR public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "service_categories_write" ON public.service_categories;
CREATE POLICY "service_categories_write" ON public.service_categories
  FOR ALL TO authenticated
  USING (organization_id IS NOT NULL AND public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']))
  WITH CHECK (organization_id IS NOT NULL AND public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']));

-- Usuários sem permissão administrativa visualizam apenas serviços publicados
DROP POLICY IF EXISTS "service_catalog_select" ON public.service_catalog_items;
CREATE POLICY "service_catalog_select" ON public.service_catalog_items
  FOR SELECT TO authenticated
  USING (
    public.is_organization_member(organization_id)
    AND (
      status = 'published'
      OR public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager'])
    )
  );

DROP POLICY IF EXISTS "service_catalog_write" ON public.service_catalog_items;
CREATE POLICY "service_catalog_write" ON public.service_catalog_items
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']));

DROP POLICY IF EXISTS "service_offerings_select" ON public.service_offerings;
CREATE POLICY "service_offerings_select" ON public.service_offerings
  FOR SELECT TO authenticated
  USING (
    public.is_organization_member(organization_id)
    AND (
      status = 'published'
      OR public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager'])
    )
  );

DROP POLICY IF EXISTS "service_offerings_write" ON public.service_offerings;
CREATE POLICY "service_offerings_write" ON public.service_offerings
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']));

DROP POLICY IF EXISTS "service_history_select" ON public.service_catalog_history;
CREATE POLICY "service_history_select" ON public.service_catalog_history
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "service_history_insert" ON public.service_catalog_history;
CREATE POLICY "service_history_insert" ON public.service_catalog_history
  FOR INSERT TO authenticated
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']));
