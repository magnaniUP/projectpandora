-- ============================================================================
-- Migration: 0105_cmdb_operational_tables_and_rls.sql
-- Descrição: Tabelas operacionais do CMDB/ITSM com isolamento estrito por
--            Organização + Filial e políticas RLS baseadas em RBAC (has_permission)
-- ============================================================================

BEGIN;

-- 1. Itens de Configuração (CMDB)
CREATE TABLE public.configuration_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  branch_id UUID NOT NULL,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  ci_code TEXT NOT NULL,
  name TEXT NOT NULL,
  ci_type TEXT NOT NULL DEFAULT 'server',
  environment TEXT NOT NULL DEFAULT 'production',
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'maintenance', 'retired', 'deleted')),
  criticality TEXT NOT NULL DEFAULT 'medium'
    CHECK (criticality IN ('low', 'medium', 'high', 'critical')),
  owner_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ip_address TEXT,
  hostname TEXT,
  attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_ci_branch_code UNIQUE (branch_id, ci_code),
  CONSTRAINT fk_ci_branch_org
    FOREIGN KEY (branch_id, organization_id)
    REFERENCES public.branches(id, organization_id) ON DELETE CASCADE
);

CREATE TABLE public.ci_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  branch_id UUID NOT NULL,
  source_ci_id UUID NOT NULL REFERENCES public.configuration_items(id) ON DELETE CASCADE,
  target_ci_id UUID NOT NULL REFERENCES public.configuration_items(id) ON DELETE CASCADE,
  relationship_type TEXT NOT NULL DEFAULT 'depends_on',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_ci_rel_not_self CHECK (source_ci_id <> target_ci_id),
  CONSTRAINT fk_ci_rel_branch_org
    FOREIGN KEY (branch_id, organization_id)
    REFERENCES public.branches(id, organization_id) ON DELETE CASCADE
);

-- 2. Fornecedores e Contratos (por Organização/Filial)
CREATE TABLE public.suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  branch_id UUID NOT NULL,
  name TEXT NOT NULL,
  tax_id TEXT,
  email TEXT,
  phone TEXT,
  website TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_suppliers_branch_org
    FOREIGN KEY (branch_id, organization_id)
    REFERENCES public.branches(id, organization_id) ON DELETE CASCADE
);

CREATE TABLE public.contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  branch_id UUID NOT NULL,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  contract_number TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'expired', 'cancelled')),
  start_date DATE,
  end_date DATE,
  value_amount NUMERIC(14,2),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_contracts_branch_org
    FOREIGN KEY (branch_id, organization_id)
    REFERENCES public.branches(id, organization_id) ON DELETE CASCADE
);

-- 3. Ativos e Equipamentos (ITAM / Hardware)
CREATE TABLE public.assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  branch_id UUID NOT NULL,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  ci_id UUID REFERENCES public.configuration_items(id) ON DELETE SET NULL,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  asset_tag TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'equipment',
  manufacturer TEXT,
  model TEXT,
  serial_number TEXT,
  status TEXT NOT NULL DEFAULT 'in_use'
    CHECK (status IN ('in_stock', 'in_use', 'maintenance', 'retired', 'disposed', 'deleted')),
  assigned_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  purchase_date DATE,
  warranty_expires_at DATE,
  purchase_cost NUMERIC(14,2),
  specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_assets_branch_tag UNIQUE (branch_id, asset_tag),
  CONSTRAINT fk_assets_branch_org
    FOREIGN KEY (branch_id, organization_id)
    REFERENCES public.branches(id, organization_id) ON DELETE CASCADE
);

-- 4. Softwares (SAM)
CREATE TABLE public.software_licenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  branch_id UUID NOT NULL,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  contract_id UUID REFERENCES public.contracts(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  vendor TEXT,
  license_type TEXT NOT NULL DEFAULT 'subscription',
  total_seats INT NOT NULL DEFAULT 1 CHECK (total_seats >= 0),
  used_seats INT NOT NULL DEFAULT 0 CHECK (used_seats >= 0),
  expires_at DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'revoked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_software_branch_org
    FOREIGN KEY (branch_id, organization_id)
    REFERENCES public.branches(id, organization_id) ON DELETE CASCADE
);

-- 5. Serviços
CREATE TABLE public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  branch_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'retired')),
  owner_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_services_branch_org
    FOREIGN KEY (branch_id, organization_id)
    REFERENCES public.branches(id, organization_id) ON DELETE CASCADE
);

-- 6. Incidentes, Problemas, Mudanças e Conhecimento
CREATE TABLE public.incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  branch_id UUID NOT NULL,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  ci_id UUID REFERENCES public.configuration_items(id) ON DELETE SET NULL,
  asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
  service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
  ticket_number TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'in_progress', 'pending', 'resolved', 'closed', 'cancelled')),
  requester_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assignee_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_incidents_branch_number UNIQUE (branch_id, ticket_number),
  CONSTRAINT fk_incidents_branch_org
    FOREIGN KEY (branch_id, organization_id)
    REFERENCES public.branches(id, organization_id) ON DELETE CASCADE
);

CREATE TABLE public.problems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  branch_id UUID NOT NULL,
  problem_number TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  root_cause TEXT,
  workaround TEXT,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'known_error', 'resolved', 'closed')),
  assignee_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_problems_branch_number UNIQUE (branch_id, problem_number),
  CONSTRAINT fk_problems_branch_org
    FOREIGN KEY (branch_id, organization_id)
    REFERENCES public.branches(id, organization_id) ON DELETE CASCADE
);

CREATE TABLE public.changes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  branch_id UUID NOT NULL,
  change_number TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  change_type TEXT NOT NULL DEFAULT 'normal' CHECK (change_type IN ('standard', 'normal', 'emergency')),
  risk_level TEXT NOT NULL DEFAULT 'medium' CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'submitted', 'approved', 'scheduled', 'implementing', 'completed', 'failed', 'cancelled')),
  requester_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approver_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  scheduled_start TIMESTAMPTZ,
  scheduled_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_changes_branch_number UNIQUE (branch_id, change_number),
  CONSTRAINT fk_changes_branch_org
    FOREIGN KEY (branch_id, organization_id)
    REFERENCES public.branches(id, organization_id) ON DELETE CASCADE
);

CREATE TABLE public.knowledge_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  branch_id UUID NOT NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  category TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  author_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_kb_branch_slug UNIQUE (branch_id, slug),
  CONSTRAINT fk_kb_branch_org
    FOREIGN KEY (branch_id, organization_id)
    REFERENCES public.branches(id, organization_id) ON DELETE CASCADE
);

-- 7. Discovery & Agentes de Inventário
CREATE TABLE public.endpoint_agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  branch_id UUID NOT NULL,
  ci_id UUID REFERENCES public.configuration_items(id) ON DELETE SET NULL,
  hostname TEXT NOT NULL,
  os_name TEXT,
  agent_version TEXT,
  token_hash TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'revoked')),
  last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_agents_branch_org
    FOREIGN KEY (branch_id, organization_id)
    REFERENCES public.branches(id, organization_id) ON DELETE CASCADE
);

-- Triggers updated_at
CREATE TRIGGER trg_ci_updated_at BEFORE UPDATE ON public.configuration_items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_suppliers_updated_at BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_contracts_updated_at BEFORE UPDATE ON public.contracts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_assets_updated_at BEFORE UPDATE ON public.assets FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_software_updated_at BEFORE UPDATE ON public.software_licenses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_services_updated_at BEFORE UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_incidents_updated_at BEFORE UPDATE ON public.incidents FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_problems_updated_at BEFORE UPDATE ON public.problems FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_changes_updated_at BEFORE UPDATE ON public.changes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_kb_updated_at BEFORE UPDATE ON public.knowledge_articles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_agents_updated_at BEFORE UPDATE ON public.endpoint_agents FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

-- Habilitar RLS e aplicar políticas padrão por módulo (view / create / edit / delete)
DO $$
DECLARE
  t RECORD;
BEGIN
  FOR t IN
    SELECT * FROM (VALUES
      ('configuration_items', 'cmdb'),
      ('ci_relationships',    'cmdb'),
      ('suppliers',           'suppliers'),
      ('contracts',           'contracts'),
      ('assets',              'assets'),
      ('software_licenses',   'software'),
      ('services',            'services'),
      ('incidents',           'incidents'),
      ('problems',            'problems'),
      ('changes',             'changes'),
      ('knowledge_articles',  'knowledge'),
      ('endpoint_agents',     'discovery')
    ) AS tbl(table_name, module_name)
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t.table_name);

    EXECUTE format(
      'CREATE POLICY "%I_select" ON public.%I FOR SELECT TO authenticated
       USING (public.has_permission(%L, organization_id, branch_id));',
      t.table_name, t.table_name, t.module_name || '.view'
    );

    EXECUTE format(
      'CREATE POLICY "%I_insert" ON public.%I FOR INSERT TO authenticated
       WITH CHECK (public.has_permission(%L, organization_id, branch_id)
                OR public.has_permission(%L, organization_id, branch_id));',
      t.table_name, t.table_name, t.module_name || '.create', t.module_name || '.manage'
    );

    EXECUTE format(
      'CREATE POLICY "%I_update" ON public.%I FOR UPDATE TO authenticated
       USING (public.has_permission(%L, organization_id, branch_id)
           OR public.has_permission(%L, organization_id, branch_id))
       WITH CHECK (public.has_permission(%L, organization_id, branch_id)
                OR public.has_permission(%L, organization_id, branch_id));',
      t.table_name, t.table_name,
      t.module_name || '.edit', t.module_name || '.manage',
      t.module_name || '.edit', t.module_name || '.manage'
    );

    EXECUTE format(
      'CREATE POLICY "%I_delete" ON public.%I FOR DELETE TO authenticated
       USING (public.has_permission(%L, organization_id, branch_id)
           OR public.has_permission(%L, organization_id, branch_id));',
      t.table_name, t.table_name, t.module_name || '.delete', t.module_name || '.manage'
    );
  END LOOP;
END $$;

COMMIT;
