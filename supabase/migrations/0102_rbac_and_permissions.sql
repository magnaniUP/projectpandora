-- ============================================================================
-- Migration: 0102_rbac_and_permissions.sql
-- Descrição: Etapa 4/5 — Arquitetura RBAC normalizada com escopo hierárquico
--            (roles, permissions, role_permissions, member_roles,
--             member_permission_overrides) e proteção anti-escalonamento
-- ============================================================================

BEGIN;

-- 1. Perfis de Acesso (Roles)
CREATE TABLE public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  scope TEXT NOT NULL CHECK (scope IN ('organization', 'branch')),
  hierarchy_level INT NOT NULL DEFAULT 10 CHECK (hierarchy_level BETWEEN 1 AND 100),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  is_system BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_roles_scope ON public.roles (scope, organization_id);

CREATE TRIGGER trg_roles_updated_at
  BEFORE UPDATE ON public.roles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Catálogo de Permissões Granulares (módulo + operação)
CREATE TABLE public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  module TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('view', 'create', 'edit', 'delete', 'export', 'manage')),
  scope TEXT NOT NULL CHECK (scope IN ('organization', 'branch')),
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_permissions_module ON public.permissions (module, action);
CREATE INDEX idx_permissions_scope ON public.permissions (scope);

-- 3. Associação Role <-> Permissions
CREATE TABLE public.role_permissions (
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, permission_id)
);

-- 4. Associação Membro <-> Role (separando organization_members e branch_members)
CREATE TABLE public.member_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_type TEXT NOT NULL CHECK (member_type IN ('organization', 'branch')),
  organization_member_id UUID REFERENCES public.organization_members(id) ON DELETE CASCADE,
  branch_member_id UUID REFERENCES public.branch_members(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_member_roles_target CHECK (
    (member_type = 'organization' AND organization_member_id IS NOT NULL AND branch_member_id IS NULL)
    OR
    (member_type = 'branch' AND branch_member_id IS NOT NULL AND organization_member_id IS NULL)
  )
);

CREATE UNIQUE INDEX uq_member_roles_org
  ON public.member_roles (organization_member_id, role_id)
  WHERE organization_member_id IS NOT NULL;

CREATE UNIQUE INDEX uq_member_roles_branch
  ON public.member_roles (branch_member_id, role_id)
  WHERE branch_member_id IS NOT NULL;

-- 5. Permissões Individuais por Membro (allow / deny granular por usuário)
CREATE TABLE public.member_permission_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_type TEXT NOT NULL CHECK (member_type IN ('organization', 'branch')),
  organization_member_id UUID REFERENCES public.organization_members(id) ON DELETE CASCADE,
  branch_member_id UUID REFERENCES public.branch_members(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  effect TEXT NOT NULL CHECK (effect IN ('allow', 'deny')),
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_member_perm_override_target CHECK (
    (member_type = 'organization' AND organization_member_id IS NOT NULL AND branch_member_id IS NULL)
    OR
    (member_type = 'branch' AND branch_member_id IS NOT NULL AND organization_member_id IS NULL)
  )
);

CREATE UNIQUE INDEX uq_member_perm_override_org
  ON public.member_permission_overrides (organization_member_id, permission_id)
  WHERE organization_member_id IS NOT NULL;

CREATE UNIQUE INDEX uq_member_perm_override_branch
  ON public.member_permission_overrides (branch_member_id, permission_id)
  WHERE branch_member_id IS NOT NULL;

-- 6. Seed do Catálogo de Permissões (Módulos x Operações)
INSERT INTO public.permissions (code, module, action, scope, description)
SELECT
  m.module || '.' || a.action,
  m.module,
  a.action,
  m.scope,
  m.label || ' — ' || a.label
FROM (VALUES
  ('dashboard',   'branch',       'Dashboard'),
  ('organizations','organization','Organização'),
  ('branches',    'organization', 'Filiais'),
  ('users',       'branch',       'Usuários'),
  ('departments', 'branch',       'Departamentos'),
  ('assets',      'branch',       'Ativos'),
  ('equipment',   'branch',       'Equipamentos'),
  ('software',    'branch',       'Softwares (SAM)'),
  ('hardware',    'branch',       'Hardware'),
  ('cmdb',        'branch',       'CMDB'),
  ('discovery',   'branch',       'Discovery'),
  ('incidents',   'branch',       'Incidentes'),
  ('problems',    'branch',       'Problemas'),
  ('changes',     'branch',       'Mudanças'),
  ('services',    'branch',       'Serviços'),
  ('knowledge',   'branch',       'Base de Conhecimento'),
  ('suppliers',   'branch',       'Fornecedores'),
  ('contracts',   'branch',       'Contratos'),
  ('reports',     'branch',       'Relatórios'),
  ('audit',       'branch',       'Auditoria'),
  ('settings',    'branch',       'Configurações'),
  ('ai',          'branch',       'Assistente de IA')
) AS m(module, scope, label)
CROSS JOIN (VALUES
  ('view',   'Visualizar'),
  ('create', 'Criar'),
  ('edit',   'Editar'),
  ('delete', 'Excluir'),
  ('export', 'Exportar'),
  ('manage', 'Administrar')
) AS a(action, label)
ON CONFLICT (code) DO NOTHING;

-- 7. Seed de Perfis Iniciais do Sistema
INSERT INTO public.roles (code, name, description, scope, hierarchy_level, is_system) VALUES
  -- Escopo Organização (Nível 3)
  ('org_admin',         'Administrador da Organização', 'Acesso administrativo completo à organização e todas as suas filiais.', 'organization', 90, true),
  ('org_asset_manager', 'Gestor de Ativos (Org)',       'Gerencia ativos, equipamentos, CMDB e softwares em todas as filiais da organização.', 'organization', 70, true),
  ('org_auditor',       'Auditor / Analista (Org)',     'Consulta relatórios consolidados, auditorias e indicadores de todas as filiais.', 'organization', 50, true),
  -- Escopo Filial (Nível 5)
  ('branch_admin',      'Administrador da Filial',      'Administra usuários, departamentos e operações da própria filial.', 'branch', 80, true),
  ('branch_manager',    'Gerente da Filial',            'Gerencia operações, incidentes, mudanças, ativos e relatórios da filial.', 'branch', 60, true),
  ('branch_technician', 'Técnico da Filial',            'Opera ativos, equipamentos, CMDB, incidentes e serviços da filial.', 'branch', 40, true),
  ('branch_analyst',    'Analista da Filial',           'Consulta e registra incidentes, problemas, conhecimento e relatórios da filial.', 'branch', 30, true),
  ('branch_viewer',     'Visualizador da Filial',       'Acesso somente leitura aos módulos autorizados da filial.', 'branch', 10, true)
ON CONFLICT (code) DO NOTHING;

-- 8. Vincular Permissões aos Perfis Iniciais
-- org_admin: todas as permissões
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE r.code = 'org_admin'
ON CONFLICT DO NOTHING;

-- org_asset_manager: view em tudo operacional + create/edit/export/manage em ativos/cmdb/software/hardware/equipment/suppliers/contracts/discovery
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON (
  p.module IN ('dashboard', 'branches', 'reports') AND p.action = 'view'
  OR p.module IN ('assets', 'equipment', 'software', 'hardware', 'cmdb', 'discovery', 'suppliers', 'contracts')
     AND p.action IN ('view', 'create', 'edit', 'export', 'manage')
)
WHERE r.code = 'org_asset_manager'
ON CONFLICT DO NOTHING;

-- org_auditor: view/export em relatórios, auditoria, dashboard, filiais, ativos, incidentes, mudanças
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON (
  p.action = 'view' AND p.module IN ('dashboard', 'branches', 'assets', 'equipment', 'software', 'hardware', 'cmdb', 'incidents', 'problems', 'changes', 'services', 'reports', 'audit')
  OR p.action = 'export' AND p.module IN ('reports', 'audit')
)
WHERE r.code = 'org_auditor'
ON CONFLICT DO NOTHING;

-- branch_admin: todas as permissões de escopo branch
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.scope = 'branch'
WHERE r.code = 'branch_admin'
ON CONFLICT DO NOTHING;

-- branch_manager: tudo de branch exceto delete em users/settings
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.scope = 'branch'
  AND NOT (p.module IN ('users', 'settings') AND p.action IN ('delete', 'manage'))
WHERE r.code = 'branch_manager'
ON CONFLICT DO NOTHING;

-- branch_technician: view + create + edit em ativos, equipamentos, hardware, software, cmdb, discovery, incidents, services, knowledge
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.scope = 'branch' AND (
  (p.module IN ('dashboard', 'departments', 'reports', 'problems', 'changes') AND p.action = 'view')
  OR (p.module IN ('assets', 'equipment', 'hardware', 'software', 'cmdb', 'discovery', 'incidents', 'services', 'knowledge')
      AND p.action IN ('view', 'create', 'edit'))
)
WHERE r.code = 'branch_technician'
ON CONFLICT DO NOTHING;

-- branch_analyst: view geral + create/edit em incidents e knowledge
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.scope = 'branch' AND (
  (p.action = 'view' AND p.module NOT IN ('audit', 'settings', 'users'))
  OR (p.module IN ('incidents', 'knowledge') AND p.action IN ('create', 'edit'))
)
WHERE r.code = 'branch_analyst'
ON CONFLICT DO NOTHING;

-- branch_viewer: somente view nos módulos operacionais básicos
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.scope = 'branch'
  AND p.action = 'view'
  AND p.module IN ('dashboard', 'assets', 'equipment', 'software', 'hardware', 'cmdb', 'incidents', 'services', 'knowledge', 'reports')
WHERE r.code = 'branch_viewer'
ON CONFLICT DO NOTHING;

-- 9. Trigger de validação de escopo em member_roles (impede atribuir role de organização a membro de filial e vice-versa)
CREATE OR REPLACE FUNCTION public.validate_member_role_scope()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role_scope TEXT;
  v_role_org_id UUID;
  v_member_org_id UUID;
BEGIN
  SELECT scope, organization_id
    INTO v_role_scope, v_role_org_id
    FROM public.roles
   WHERE id = NEW.role_id;

  IF v_role_scope IS NULL THEN
    RAISE EXCEPTION 'Perfil de acesso (role) não encontrado.' USING ERRCODE = '22023';
  END IF;

  IF NEW.member_type <> v_role_scope THEN
    RAISE EXCEPTION 'Incompatibilidade de escopo: membro do tipo % não pode receber perfil do tipo %.',
      NEW.member_type, v_role_scope USING ERRCODE = '23514';
  END IF;

  IF NEW.member_type = 'organization' THEN
    SELECT organization_id INTO v_member_org_id
      FROM public.organization_members WHERE id = NEW.organization_member_id;
  ELSE
    SELECT organization_id INTO v_member_org_id
      FROM public.branch_members WHERE id = NEW.branch_member_id;
  END IF;

  IF v_role_org_id IS NOT NULL AND v_role_org_id <> v_member_org_id THEN
    RAISE EXCEPTION 'Não é permitido atribuir perfil customizado de outra organização.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_member_role_scope
  BEFORE INSERT OR UPDATE ON public.member_roles
  FOR EACH ROW EXECUTE FUNCTION public.validate_member_role_scope();

COMMIT;
