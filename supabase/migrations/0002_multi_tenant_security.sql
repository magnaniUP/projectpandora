-- ============================================================================
-- Migration: 0002_multi_tenant_security.sql
-- Descrição: Row Level Security (RLS) e funções auxiliares Multi-Tenant
-- ============================================================================

-- Habilitar RLS em todas as tabelas
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Funções auxiliares de segurança (sem recursão em RLS, search_path fixo)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_organization_member(p_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND p_org_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.organization_members om
      WHERE om.organization_id = p_org_id
        AND om.user_id = auth.uid()
        AND om.status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION public.has_organization_role(p_org_id UUID, p_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND p_org_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.organization_members om
      WHERE om.organization_id = p_org_id
        AND om.user_id = auth.uid()
        AND om.status = 'active'
        AND om.role = ANY(p_roles)
    );
$$;

CREATE OR REPLACE FUNCTION public.shares_organization_with(p_other_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND p_other_user_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.organization_members self_om
      INNER JOIN public.organization_members other_om
        ON other_om.organization_id = self_om.organization_id
      WHERE self_om.user_id = auth.uid()
        AND self_om.status = 'active'
        AND other_om.user_id = p_other_user_id
        AND other_om.status = 'active'
    );
$$;

-- Restringir permissões de execução das funções auxiliares
REVOKE ALL ON FUNCTION public.is_organization_member(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_organization_role(UUID, TEXT[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.shares_organization_with(UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_organization_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_organization_role(UUID, TEXT[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.shares_organization_with(UUID) TO authenticated;

-- ----------------------------------------------------------------------------
-- Políticas RLS: organizations
-- ----------------------------------------------------------------------------

CREATE POLICY "organizations_select_member"
  ON public.organizations
  FOR SELECT
  TO authenticated
  USING (public.is_organization_member(id));

CREATE POLICY "organizations_update_admin"
  ON public.organizations
  FOR UPDATE
  TO authenticated
  USING (public.has_organization_role(id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_organization_role(id, ARRAY['owner', 'admin']));

-- Criação e exclusão direta de organizações ficam restritas ao servidor (service_role)
-- ou a fluxos controlados a serem implementados nas etapas seguintes.

-- ----------------------------------------------------------------------------
-- Políticas RLS: profiles
-- ----------------------------------------------------------------------------

CREATE POLICY "profiles_select_self_or_teammate"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR public.shares_organization_with(id)
  );

CREATE POLICY "profiles_insert_self"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_self"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- Políticas RLS: organization_members
-- ----------------------------------------------------------------------------

CREATE POLICY "org_members_select_same_org"
  ON public.organization_members
  FOR SELECT
  TO authenticated
  USING (public.is_organization_member(organization_id));

CREATE POLICY "org_members_insert_admin"
  ON public.organization_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
  );

CREATE POLICY "org_members_update_admin"
  ON public.organization_members
  FOR UPDATE
  TO authenticated
  USING (
    public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
  )
  WITH CHECK (
    public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
  );

CREATE POLICY "org_members_delete_admin"
  ON public.organization_members
  FOR DELETE
  TO authenticated
  USING (
    public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
  );

-- ----------------------------------------------------------------------------
-- Políticas RLS: organization_settings
-- ----------------------------------------------------------------------------

CREATE POLICY "org_settings_select_member"
  ON public.organization_settings
  FOR SELECT
  TO authenticated
  USING (public.is_organization_member(organization_id));

CREATE POLICY "org_settings_insert_admin"
  ON public.organization_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
  );

CREATE POLICY "org_settings_update_admin"
  ON public.organization_settings
  FOR UPDATE
  TO authenticated
  USING (
    public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
  )
  WITH CHECK (
    public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
  );

-- ----------------------------------------------------------------------------
-- Políticas RLS: audit_logs
-- Somente leitura para membros autorizados e inserção pelo próprio ator.
-- Sem políticas de UPDATE ou DELETE para usuários comuns.
-- ----------------------------------------------------------------------------

CREATE POLICY "audit_logs_select_authorized"
  ON public.audit_logs
  FOR SELECT
  TO authenticated
  USING (
    public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager'])
  );

CREATE POLICY "audit_logs_insert_member"
  ON public.audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_organization_member(organization_id)
    AND (user_id IS NULL OR user_id = auth.uid())
  );
