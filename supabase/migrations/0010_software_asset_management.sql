-- ============================================================================
-- Migration: 0010_software_asset_management.sql
-- Descrição: Módulo Software Asset Management (SAM)
--   1. software_products (Catálogo de Softwares)
--   2. software_licenses (Licenças, Direitos de Uso e Contratos)
--   3. software_installations (Inventário de Instalações vinculado a CIs)
--   4. software_license_assignments (Atribuições com controle de limite)
--   5. saas_subscriptions (Assinaturas SaaS)
-- ============================================================================

-- 1. Catálogo de Softwares
CREATE TABLE IF NOT EXISTS public.software_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  ci_id UUID REFERENCES public.configuration_items(id) ON DELETE SET NULL,
  commercial_name TEXT NOT NULL,
  product_name TEXT NOT NULL,
  publisher TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'corporate'
    CHECK (category IN (
      'corporate', 'productivity', 'operating_system', 'database',
      'enterprise_app', 'security', 'development', 'infrastructure',
      'communication', 'admin_tool', 'saas', 'other'
    )),
  description TEXT,
  internal_code TEXT,
  external_id TEXT,
  version TEXT,
  edition TEXT,
  build TEXT,
  architecture TEXT,
  compatible_os TEXT,
  platform TEXT,
  deployment_type TEXT,
  technical_requirements TEXT,
  technical_owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  business_owner_name TEXT,
  department TEXT,
  criticality TEXT NOT NULL DEFAULT 'medium'
    CHECK (criticality IN ('critical', 'high', 'medium', 'low')),
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive', 'archived')),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_software_products_org_code
  ON public.software_products (organization_id, internal_code)
  WHERE internal_code IS NOT NULL;

-- 2. Gestão de Licenças e Contratos (reutiliza asset_suppliers)
CREATE TABLE IF NOT EXISTS public.software_licenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.software_products(id) ON DELETE RESTRICT,
  supplier_id UUID REFERENCES public.asset_suppliers(id) ON DELETE SET NULL,
  license_name TEXT NOT NULL,
  publisher TEXT,
  contract_reference TEXT,
  license_type TEXT,
  modality TEXT NOT NULL DEFAULT 'subscription'
    CHECK (modality IN (
      'perpetual', 'subscription', 'per_user', 'per_device', 'per_install',
      'per_core', 'per_processor', 'concurrent', 'volume', 'site',
      'enterprise_agreement', 'other'
    )),
  purchased_qty INT NOT NULL DEFAULT 0 CHECK (purchased_qty >= 0),
  contracted_qty INT NOT NULL DEFAULT 0 CHECK (contracted_qty >= 0),
  consumed_qty INT CHECK (consumed_qty IS NULL OR consumed_qty >= 0),
  usage_limits TEXT,
  contractual_restrictions TEXT,
  upgrade_rights BOOLEAN NOT NULL DEFAULT false,
  downgrade_rights BOOLEAN NOT NULL DEFAULT false,
  transfer_rights BOOLEAN NOT NULL DEFAULT false,
  acquisition_date DATE,
  start_date DATE,
  end_date DATE,
  auto_renew BOOLEAN NOT NULL DEFAULT false,
  renewal_notice_days INT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'expiring', 'expired', 'cancelled', 'suspended')),
  acquisition_value NUMERIC(14,2),
  currency TEXT NOT NULL DEFAULT 'BRL',
  recurring_cost NUMERIC(14,2),
  billing_cycle TEXT NOT NULL DEFAULT 'annual'
    CHECK (billing_cycle IN ('monthly', 'quarterly', 'annual', 'one_time', 'other')),
  contract_number TEXT,
  cost_center TEXT,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Inventário de Instalações (vinculado a CI da mesma organização)
CREATE TABLE IF NOT EXISTS public.software_installations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.software_products(id) ON DELETE RESTRICT,
  ci_id UUID NOT NULL REFERENCES public.configuration_items(id) ON DELETE RESTRICT,
  assigned_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  license_id UUID REFERENCES public.software_licenses(id) ON DELETE SET NULL,
  installed_version TEXT,
  edition TEXT,
  environment TEXT NOT NULL DEFAULT 'production'
    CHECK (environment IN ('production', 'staging', 'development', 'test', 'other')),
  installed_at DATE,
  source TEXT NOT NULL DEFAULT 'manual'
    CHECK (source IN ('confirmed', 'manual', 'imported', 'estimated')),
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive', 'uninstalled', 'pending_validation')),
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Atribuições de Licenças
CREATE TABLE IF NOT EXISTS public.software_license_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  license_id UUID NOT NULL REFERENCES public.software_licenses(id) ON DELETE RESTRICT,
  product_id UUID NOT NULL REFERENCES public.software_products(id) ON DELETE RESTRICT,
  recipient_type TEXT NOT NULL DEFAULT 'user'
    CHECK (recipient_type IN ('user', 'device', 'ci', 'server', 'environment', 'group')),
  recipient_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  recipient_ci_id UUID REFERENCES public.configuration_items(id) ON DELETE SET NULL,
  recipient_label TEXT NOT NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'revoked')),
  revoked_at TIMESTAMPTZ,
  revocation_reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Assinaturas SaaS
CREATE TABLE IF NOT EXISTS public.saas_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  supplier_id UUID REFERENCES public.asset_suppliers(id) ON DELETE SET NULL,
  app_name TEXT NOT NULL,
  url TEXT,
  category TEXT NOT NULL DEFAULT 'saas',
  business_owner TEXT,
  technical_owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  department TEXT,
  contracted_users INT NOT NULL DEFAULT 0 CHECK (contracted_users >= 0),
  assigned_users INT NOT NULL DEFAULT 0 CHECK (assigned_users >= 0),
  recurring_cost NUMERIC(14,2),
  currency TEXT NOT NULL DEFAULT 'BRL',
  billing_cycle TEXT NOT NULL DEFAULT 'monthly'
    CHECK (billing_cycle IN ('monthly', 'quarterly', 'annual', 'other')),
  start_date DATE,
  renewal_date DATE,
  end_date DATE,
  contract_number TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'trial', 'suspended', 'cancelled')),
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Garantia de mesma organização entre instalação e CI + limite de atribuição de licença
CREATE OR REPLACE FUNCTION public.enforce_sam_installation_same_org()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ci_org UUID;
  v_prod_org UUID;
BEGIN
  SELECT organization_id INTO v_ci_org FROM public.configuration_items WHERE id = NEW.ci_id;
  SELECT organization_id INTO v_prod_org FROM public.software_products WHERE id = NEW.product_id;

  IF v_ci_org IS NULL OR v_ci_org <> NEW.organization_id THEN
    RAISE EXCEPTION 'O CI associado à instalação deve pertencer à mesma organização.' USING ERRCODE = '23514';
  END IF;
  IF v_prod_org IS NULL OR v_prod_org <> NEW.organization_id THEN
    RAISE EXCEPTION 'O produto de software deve pertencer à mesma organização.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_sam_installation_same_org ON public.software_installations;
CREATE TRIGGER trg_enforce_sam_installation_same_org
  BEFORE INSERT OR UPDATE ON public.software_installations
  FOR EACH ROW EXECUTE FUNCTION public.enforce_sam_installation_same_org();

CREATE OR REPLACE FUNCTION public.enforce_license_assignment_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limit INT;
  v_active_count INT;
  v_lic_org UUID;
BEGIN
  IF NEW.status = 'active' THEN
    SELECT organization_id, GREATEST(contracted_qty, purchased_qty)
      INTO v_lic_org, v_limit
      FROM public.software_licenses
     WHERE id = NEW.license_id;

    IF v_lic_org IS NULL OR v_lic_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'A licença deve pertencer à mesma organização.' USING ERRCODE = '23514';
    END IF;

    SELECT COUNT(*)
      INTO v_active_count
      FROM public.software_license_assignments
     WHERE license_id = NEW.license_id
       AND status = 'active'
       AND id <> NEW.id;

    IF v_limit > 0 AND v_active_count >= v_limit THEN
      RAISE EXCEPTION 'Limite de direitos de uso desta licença atingido (%/%).', v_active_count, v_limit
        USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_license_assignment_limit ON public.software_license_assignments;
CREATE TRIGGER trg_enforce_license_assignment_limit
  BEFORE INSERT OR UPDATE ON public.software_license_assignments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_license_assignment_limit();

-- Triggers updated_at
CREATE TRIGGER trg_software_products_updated_at
  BEFORE UPDATE ON public.software_products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_software_licenses_updated_at
  BEFORE UPDATE ON public.software_licenses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_software_installations_updated_at
  BEFORE UPDATE ON public.software_installations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_saas_subscriptions_updated_at
  BEFORE UPDATE ON public.saas_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Índices
CREATE INDEX IF NOT EXISTS idx_sw_products_org ON public.software_products (organization_id, status);
CREATE INDEX IF NOT EXISTS idx_sw_licenses_org ON public.software_licenses (organization_id, product_id, status);
CREATE INDEX IF NOT EXISTS idx_sw_licenses_end_date ON public.software_licenses (organization_id, end_date);
CREATE INDEX IF NOT EXISTS idx_sw_installs_org_prod ON public.software_installations (organization_id, product_id);
CREATE INDEX IF NOT EXISTS idx_sw_installs_org_ci ON public.software_installations (organization_id, ci_id);
CREATE INDEX IF NOT EXISTS idx_sw_assign_org_lic ON public.software_license_assignments (organization_id, license_id, status);
CREATE INDEX IF NOT EXISTS idx_saas_subs_org ON public.saas_subscriptions (organization_id, status);

-- RLS & Grants
ALTER TABLE public.software_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.software_licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.software_installations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.software_license_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saas_subscriptions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON TABLE public.software_products TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.software_licenses TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.software_installations TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.software_license_assignments TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.saas_subscriptions TO authenticated;

GRANT ALL ON TABLE public.software_products TO service_role;
GRANT ALL ON TABLE public.software_licenses TO service_role;
GRANT ALL ON TABLE public.software_installations TO service_role;
GRANT ALL ON TABLE public.software_license_assignments TO service_role;
GRANT ALL ON TABLE public.saas_subscriptions TO service_role;

CREATE POLICY "sw_products_select" ON public.software_products FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));
CREATE POLICY "sw_products_write" ON public.software_products FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

CREATE POLICY "sw_licenses_select" ON public.software_licenses FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));
CREATE POLICY "sw_licenses_write" ON public.software_licenses FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

CREATE POLICY "sw_installs_select" ON public.software_installations FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));
CREATE POLICY "sw_installs_write" ON public.software_installations FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

CREATE POLICY "sw_assign_select" ON public.software_license_assignments FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));
CREATE POLICY "sw_assign_write" ON public.software_license_assignments FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));

CREATE POLICY "saas_subs_select" ON public.saas_subscriptions FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));
CREATE POLICY "saas_subs_write" ON public.saas_subscriptions FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician']));
