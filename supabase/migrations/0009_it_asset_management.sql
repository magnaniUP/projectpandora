-- ============================================================================
-- Migration: 0009_it_asset_management.sql
-- Descrição: Módulo IT Asset Management (Ciclo de vida, Movimentações,
--            Manutenções, Garantias, Fornecedores e Integração com CMDB)
-- ============================================================================

-- 1. Categorias de Ativos (extensível e vinculada aos tipos da CMDB)
CREATE TABLE IF NOT EXISTS public.asset_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  default_ci_type_id UUID REFERENCES public.ci_types(id) ON DELETE SET NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.asset_categories (slug, name, default_ci_type_id, sort_order)
SELECT v.slug, v.name, ct.id, v.sort_order
FROM (VALUES
  ('desktop', 'Desktops', 'computer', 10),
  ('notebook', 'Notebooks', 'notebook', 20),
  ('server', 'Servidores', 'server', 30),
  ('network_equipment', 'Equipamentos de rede', 'network_device', 40),
  ('router', 'Roteadores', 'router', 50),
  ('firewall', 'Firewalls', 'firewall', 60),
  ('access_point', 'Access Points', 'access_point', 70),
  ('printer', 'Impressoras', 'printer', 80),
  ('monitor', 'Monitores', 'hardware', 90),
  ('peripheral', 'Periféricos', 'hardware', 100),
  ('mobile_device', 'Dispositivos móveis', 'mobile_device', 110),
  ('storage', 'Storage', 'storage', 120),
  ('telecom', 'Equipamentos de telecomunicações', 'telecom', 130),
  ('ups', 'Nobreaks e UPS', 'ups', 140),
  ('datacenter_equipment', 'Equipamentos de datacenter', 'datacenter', 150),
  ('other_it_equipment', 'Outros equipamentos de TI', 'infrastructure', 160)
) AS v(slug, name, ci_slug, sort_order)
LEFT JOIN public.ci_types ct ON ct.slug = v.ci_slug
ON CONFLICT (slug) DO NOTHING;

-- 2. Fornecedores por Organização
CREATE TABLE IF NOT EXISTS public.asset_suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  corporate_name TEXT NOT NULL,
  trade_name TEXT,
  tax_id TEXT,
  contact_name TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_supplier_org_corporate_name UNIQUE (organization_id, corporate_name)
);

-- 3. Ativos de TI (integrados opcionalmente a um CI da mesma organização)
CREATE TABLE IF NOT EXISTS public.assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.asset_categories(id) ON DELETE RESTRICT,
  ci_id UUID UNIQUE REFERENCES public.configuration_items(id) ON DELETE SET NULL,
  supplier_id UUID REFERENCES public.asset_suppliers(id) ON DELETE SET NULL,

  -- Identificação
  name TEXT NOT NULL,
  asset_tag TEXT NOT NULL,
  internal_code TEXT,
  subcategory TEXT,
  description TEXT,
  manufacturer TEXT,
  model TEXT,
  serial_number TEXT,
  external_id TEXT,

  -- Aquisição
  acquisition_date DATE,
  receipt_date DATE,
  purchase_order TEXT,
  invoice_number TEXT,
  acquisition_value NUMERIC(14,2),
  currency TEXT NOT NULL DEFAULT 'BRL',
  acquisition_department TEXT,

  -- Financeiro
  original_value NUMERIC(14,2),
  current_value NUMERIC(14,2),
  depreciation_method TEXT,
  useful_life_months INT,
  depreciation_start_date DATE,
  residual_value NUMERIC(14,2),
  accounting_status TEXT,

  -- Garantia e Contratos
  has_warranty BOOLEAN NOT NULL DEFAULT false,
  warranty_start_date DATE,
  warranty_end_date DATE,
  warranty_provider TEXT,
  contract_name TEXT,
  contract_number TEXT,
  contract_start_date DATE,
  contract_end_date DATE,
  contract_value NUMERIC(14,2),
  coverage_type TEXT,
  support_type TEXT,
  sla TEXT,
  warranty_notes TEXT,

  -- Responsabilidade
  department TEXT,
  cost_center TEXT,
  assigned_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  team_name TEXT,
  manager_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,

  -- Localização
  country TEXT DEFAULT 'Brasil',
  state TEXT,
  city TEXT,
  site_unit TEXT,
  building TEXT,
  floor TEXT,
  room TEXT,
  rack_position TEXT,

  -- Controle & Ciclo de Vida
  patrimonial_status TEXT NOT NULL DEFAULT 'active'
    CHECK (patrimonial_status IN ('active', 'inactive', 'written_off', 'disposed')),
  usage_status TEXT NOT NULL DEFAULT 'available'
    CHECK (usage_status IN ('available', 'in_use', 'maintenance', 'reserved', 'returned', 'disposed')),
  lifecycle_status TEXT NOT NULL DEFAULT 'requested'
    CHECK (lifecycle_status IN (
      'requested', 'in_approval', 'awaiting_purchase', 'purchased', 'received',
      'in_preparation', 'available', 'in_use', 'in_maintenance', 'in_stock',
      'in_transfer', 'returned', 'awaiting_disposal', 'disposed', 'written_off'
    )),
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_assets_org_asset_tag UNIQUE (organization_id, asset_tag)
);

-- Garantir no banco que o CI vinculado pertence à mesma organização do ativo
CREATE OR REPLACE FUNCTION public.enforce_asset_ci_same_org()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ci_org UUID;
BEGIN
  IF NEW.ci_id IS NOT NULL THEN
    SELECT organization_id INTO v_ci_org
      FROM public.configuration_items
     WHERE id = NEW.ci_id;

    IF v_ci_org IS NULL OR v_ci_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'O Configuration Item vinculado deve pertencer à mesma organização do ativo.'
        USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_asset_ci_same_org ON public.assets;
CREATE TRIGGER trg_enforce_asset_ci_same_org
  BEFORE INSERT OR UPDATE ON public.assets
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_asset_ci_same_org();

-- 4. Movimentações e Histórico Imutável
CREATE TABLE IF NOT EXISTS public.asset_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE RESTRICT,
  movement_type TEXT NOT NULL
    CHECK (movement_type IN (
      'assignment', 'user_transfer', 'department_transfer',
      'unit_transfer', 'location_change', 'delivery', 'return', 'lifecycle_change'
    )),
  previous_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  new_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  previous_department TEXT,
  new_department TEXT,
  previous_location TEXT,
  new_location TEXT,
  previous_lifecycle_status TEXT,
  new_lifecycle_status TEXT,
  reason TEXT,
  notes TEXT,
  performed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  performed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Manutenções de Ativos
CREATE TABLE IF NOT EXISTS public.asset_maintenances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE RESTRICT,
  maintenance_type TEXT NOT NULL CHECK (maintenance_type IN ('preventive', 'corrective')),
  opened_at DATE NOT NULL DEFAULT CURRENT_DATE,
  started_at DATE,
  completed_at DATE,
  supplier_id UUID REFERENCES public.asset_suppliers(id) ON DELETE SET NULL,
  technician_name TEXT,
  problem_description TEXT NOT NULL,
  service_performed TEXT,
  parts_replaced TEXT,
  cost NUMERIC(14,2),
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'in_progress', 'completed', 'cancelled')),
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Triggers updated_at
CREATE TRIGGER trg_asset_suppliers_updated_at
  BEFORE UPDATE ON public.asset_suppliers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_assets_updated_at
  BEFORE UPDATE ON public.assets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_asset_maintenances_updated_at
  BEFORE UPDATE ON public.asset_maintenances
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Índices
CREATE INDEX IF NOT EXISTS idx_assets_org_id ON public.assets (organization_id);
CREATE INDEX IF NOT EXISTS idx_assets_org_category ON public.assets (organization_id, category_id);
CREATE INDEX IF NOT EXISTS idx_assets_org_lifecycle ON public.assets (organization_id, lifecycle_status);
CREATE INDEX IF NOT EXISTS idx_assets_org_assigned ON public.assets (organization_id, assigned_user_id);
CREATE INDEX IF NOT EXISTS idx_assets_org_warranty_end ON public.assets (organization_id, warranty_end_date);
CREATE INDEX IF NOT EXISTS idx_assets_org_contract_end ON public.assets (organization_id, contract_end_date);
CREATE INDEX IF NOT EXISTS idx_asset_suppliers_org ON public.asset_suppliers (organization_id);
CREATE INDEX IF NOT EXISTS idx_asset_movements_org_asset ON public.asset_movements (organization_id, asset_id, performed_at DESC);
CREATE INDEX IF NOT EXISTS idx_asset_maintenances_org_asset ON public.asset_maintenances (organization_id, asset_id, opened_at DESC);

-- RLS & Grants
ALTER TABLE public.asset_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_maintenances ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.asset_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.asset_suppliers TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.assets TO authenticated;
GRANT SELECT, INSERT ON TABLE public.asset_movements TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.asset_maintenances TO authenticated;

GRANT ALL ON TABLE public.asset_categories TO service_role;
GRANT ALL ON TABLE public.asset_suppliers TO service_role;
GRANT ALL ON TABLE public.assets TO service_role;
GRANT ALL ON TABLE public.asset_movements TO service_role;
GRANT ALL ON TABLE public.asset_maintenances TO service_role;

CREATE POLICY "asset_categories_select_auth"
  ON public.asset_categories FOR SELECT TO authenticated USING (true);

CREATE POLICY "asset_suppliers_select_member"
  ON public.asset_suppliers FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

CREATE POLICY "asset_suppliers_write_authorized"
  ON public.asset_suppliers FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

CREATE POLICY "assets_select_member"
  ON public.assets FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

CREATE POLICY "assets_insert_authorized"
  ON public.assets FOR INSERT TO authenticated
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

CREATE POLICY "assets_update_authorized"
  ON public.assets FOR UPDATE TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

CREATE POLICY "asset_movements_select_member"
  ON public.asset_movements FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

CREATE POLICY "asset_movements_insert_authorized"
  ON public.asset_movements FOR INSERT TO authenticated
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

CREATE POLICY "asset_maintenances_select_member"
  ON public.asset_maintenances FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

CREATE POLICY "asset_maintenances_insert_authorized"
  ON public.asset_maintenances FOR INSERT TO authenticated
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

CREATE POLICY "asset_maintenances_update_authorized"
  ON public.asset_maintenances FOR UPDATE TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));
