-- ============================================================================
-- Migration: 0007_cmdb_configuration_items.sql
-- Descrição:
--   1. Catálogo extensível de tipos de Configuration Items (ci_types)
--   2. Tabela configuration_items com isolamento Multi-Tenant e RLS
--   3. Tabela ci_relationships para relacionamentos básicos entre CIs
-- ============================================================================

-- 1. Tipos de Configuration Items (extensível via tabela)
CREATE TABLE IF NOT EXISTS public.ci_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  requires_serial BOOLEAN NOT NULL DEFAULT false,
  requires_hardware_specs BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.ci_types (slug, name, requires_serial, requires_hardware_specs, sort_order)
VALUES
  ('hardware', 'Hardware', true, true, 10),
  ('server', 'Servidores', true, true, 20),
  ('computer', 'Computadores', true, true, 30),
  ('notebook', 'Notebooks', true, true, 40),
  ('network_device', 'Dispositivos de rede', true, true, 50),
  ('printer', 'Impressoras', true, true, 60),
  ('software', 'Software', false, false, 70),
  ('application', 'Aplicações', false, false, 80),
  ('it_service', 'Serviços de TI', false, false, 90),
  ('database', 'Banco de dados', false, false, 100),
  ('infrastructure', 'Infraestrutura', false, true, 110)
ON CONFLICT (slug) DO NOTHING;

-- 2. Configuration Items (CIs) isolados por organização
CREATE TABLE IF NOT EXISTS public.configuration_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  ci_type_id UUID NOT NULL REFERENCES public.ci_types(id) ON DELETE RESTRICT,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  manufacturer TEXT,
  model TEXT,
  serial_number TEXT,
  operational_status TEXT NOT NULL DEFAULT 'operational'
    CHECK (operational_status IN ('operational', 'degraded', 'maintenance', 'offline')),
  lifecycle_status TEXT NOT NULL DEFAULT 'active'
    CHECK (lifecycle_status IN ('planned', 'active', 'inactive', 'retired', 'archived')),
  location TEXT,
  owner_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_ci_organization_code UNIQUE (organization_id, code)
);

-- 3. Relacionamentos básicos entre CIs da mesma organização
-- ON DELETE RESTRICT impede exclusão física de CIs com dependências registradas
CREATE TABLE IF NOT EXISTS public.ci_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  source_ci_id UUID NOT NULL REFERENCES public.configuration_items(id) ON DELETE RESTRICT,
  target_ci_id UUID NOT NULL REFERENCES public.configuration_items(id) ON DELETE RESTRICT,
  relationship_type TEXT NOT NULL
    CHECK (relationship_type IN ('runs_on', 'depends_on', 'connected_to', 'uses_database', 'hosted_by', 'supports')),
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_ci_relationship_not_self CHECK (source_ci_id <> target_ci_id),
  CONSTRAINT uq_ci_relationship_unique UNIQUE (organization_id, source_ci_id, target_ci_id, relationship_type)
);

-- Trigger de updated_at em configuration_items
CREATE TRIGGER trg_configuration_items_updated_at
  BEFORE UPDATE ON public.configuration_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Índices para consultas frequentes
CREATE INDEX IF NOT EXISTS idx_ci_org_id
  ON public.configuration_items (organization_id);
CREATE INDEX IF NOT EXISTS idx_ci_org_type
  ON public.configuration_items (organization_id, ci_type_id);
CREATE INDEX IF NOT EXISTS idx_ci_org_op_status
  ON public.configuration_items (organization_id, operational_status);
CREATE INDEX IF NOT EXISTS idx_ci_org_lifecycle_status
  ON public.configuration_items (organization_id, lifecycle_status);
CREATE INDEX IF NOT EXISTS idx_ci_org_updated_at
  ON public.configuration_items (organization_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_ci_rel_org_source
  ON public.ci_relationships (organization_id, source_ci_id);
CREATE INDEX IF NOT EXISTS idx_ci_rel_org_target
  ON public.ci_relationships (organization_id, target_ci_id);

-- RLS e Permissões
ALTER TABLE public.ci_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.configuration_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ci_relationships ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.ci_types TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.configuration_items TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.ci_relationships TO authenticated;

GRANT ALL ON TABLE public.ci_types TO service_role;
GRANT ALL ON TABLE public.configuration_items TO service_role;
GRANT ALL ON TABLE public.ci_relationships TO service_role;

CREATE POLICY "ci_types_select_authenticated"
  ON public.ci_types
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "ci_select_member"
  ON public.configuration_items
  FOR SELECT
  TO authenticated
  USING (public.is_organization_member(organization_id));

CREATE POLICY "ci_insert_authorized"
  ON public.configuration_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_organization_role(
      organization_id,
      ARRAY['owner', 'admin', 'manager', 'technician']
    )
  );

CREATE POLICY "ci_update_authorized"
  ON public.configuration_items
  FOR UPDATE
  TO authenticated
  USING (
    public.has_organization_role(
      organization_id,
      ARRAY['owner', 'admin', 'manager', 'technician']
    )
  )
  WITH CHECK (
    public.has_organization_role(
      organization_id,
      ARRAY['owner', 'admin', 'manager', 'technician']
    )
  );

CREATE POLICY "ci_delete_admin"
  ON public.configuration_items
  FOR DELETE
  TO authenticated
  USING (
    public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
  );

CREATE POLICY "ci_rel_select_member"
  ON public.ci_relationships
  FOR SELECT
  TO authenticated
  USING (public.is_organization_member(organization_id));

CREATE POLICY "ci_rel_insert_authorized"
  ON public.ci_relationships
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_organization_role(
      organization_id,
      ARRAY['owner', 'admin', 'manager', 'technician']
    )
  );

CREATE POLICY "ci_rel_delete_authorized"
  ON public.ci_relationships
  FOR DELETE
  TO authenticated
  USING (
    public.has_organization_role(
      organization_id,
      ARRAY['owner', 'admin', 'manager', 'technician']
    )
  );
