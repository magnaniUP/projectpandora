-- ============================================================================
-- Migration: 0103_security_functions_and_rls.sql
-- Descrição: Etapa 6 — Funções auxiliares SECURITY DEFINER (sem recursão),
--            travas anti-escalonamento e políticas RLS em todas as tabelas core/RBAC
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Funções auxiliares de identidade e status ativo (sem recursão em RLS)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_platform_owner()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.platform_owners po
      JOIN public.profiles p ON p.id = po.user_id
      WHERE po.user_id = auth.uid()
        AND po.is_active = true
        AND p.status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_org_active(p_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p_org_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.organizations o
      WHERE o.id = p_org_id
        AND o.status = 'active'
        AND o.deleted_at IS NULL
    );
$$;

CREATE OR REPLACE FUNCTION public.is_branch_active(p_branch_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p_branch_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.branches b
      JOIN public.organizations o ON o.id = b.organization_id
      WHERE b.id = p_branch_id
        AND b.status = 'active'
        AND b.deleted_at IS NULL
        AND o.status = 'active'
        AND o.deleted_at IS NULL
    );
$$;

CREATE OR REPLACE FUNCTION public.is_active_org_member(p_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND p_org_id IS NOT NULL
    AND public.is_org_active(p_org_id)
    AND EXISTS (
      SELECT 1
      FROM public.organization_members om
      JOIN public.profiles p ON p.id = om.user_id
      WHERE om.organization_id = p_org_id
        AND om.user_id = auth.uid()
        AND om.status = 'active'
        AND p.status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_active_branch_member(p_branch_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND p_branch_id IS NOT NULL
    AND public.is_branch_active(p_branch_id)
    AND EXISTS (
      SELECT 1
      FROM public.branch_members bm
      JOIN public.profiles p ON p.id = bm.user_id
      WHERE bm.branch_id = p_branch_id
        AND bm.user_id = auth.uid()
        AND bm.status = 'active'
        AND p.status = 'active'
    );
$$;

-- Verifica se o usuário autenticado possui uma permissão granular no escopo informado.
-- Regras:
--   1. Platform Owner tem acesso global.
--   2. Se p_org_id for informado (ou inferido de p_branch_id), membro ativo da Organização
--      com a permissão pode operar na organização e em suas filiais ativas.
--   3. Se p_branch_id for informado, membro ativo da Filial com a permissão pode operar
--      estritamente naquela filial.
--   4. Override explícito 'deny' prevalece sobre 'allow' e sobre role_permissions.
CREATE OR REPLACE FUNCTION public.has_permission(
  p_permission_code TEXT,
  p_org_id UUID DEFAULT NULL,
  p_branch_id UUID DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_org_id UUID := p_org_id;
  v_org_member_id UUID;
  v_branch_member_id UUID;
  v_override TEXT;
  v_has_via_role BOOLEAN;
BEGIN
  IF v_uid IS NULL OR p_permission_code IS NULL THEN
    RETURN false;
  END IF;

  IF public.is_platform_owner() THEN
    RETURN true;
  END IF;

  -- Se p_branch_id foi passado sem p_org_id, resolve a organização dona da filial
  IF v_org_id IS NULL AND p_branch_id IS NOT NULL THEN
    SELECT b.organization_id INTO v_org_id
      FROM public.branches b
     WHERE b.id = p_branch_id
       AND b.deleted_at IS NULL;
  END IF;

  -- 1. Avalia vínculo no nível Organização (se organização estiver ativa)
  IF v_org_id IS NOT NULL AND public.is_active_org_member(v_org_id) THEN
    -- Se p_branch_id foi informado, garante que a filial também esteja ativa
    IF p_branch_id IS NULL OR public.is_branch_active(p_branch_id) THEN
      SELECT om.id INTO v_org_member_id
        FROM public.organization_members om
       WHERE om.organization_id = v_org_id
         AND om.user_id = v_uid
         AND om.status = 'active'
       LIMIT 1;

      IF v_org_member_id IS NOT NULL THEN
        SELECT mpo.effect INTO v_override
          FROM public.member_permission_overrides mpo
          JOIN public.permissions perm ON perm.id = mpo.permission_id
         WHERE mpo.organization_member_id = v_org_member_id
           AND perm.code = p_permission_code
         LIMIT 1;

        IF v_override = 'deny' THEN
          RETURN false;
        ELSIF v_override = 'allow' THEN
          RETURN true;
        END IF;

        SELECT EXISTS (
          SELECT 1
          FROM public.member_roles mr
          JOIN public.role_permissions rp ON rp.role_id = mr.role_id
          JOIN public.permissions perm ON perm.id = rp.permission_id
          WHERE mr.organization_member_id = v_org_member_id
            AND perm.code = p_permission_code
        ) INTO v_has_via_role;

        IF v_has_via_role THEN
          RETURN true;
        END IF;
      END IF;
    END IF;
  END IF;

  -- 2. Avalia vínculo no nível Filial (estritamente para p_branch_id)
  IF p_branch_id IS NOT NULL AND public.is_active_branch_member(p_branch_id) THEN
    SELECT bm.id INTO v_branch_member_id
      FROM public.branch_members bm
     WHERE bm.branch_id = p_branch_id
       AND bm.user_id = v_uid
       AND bm.status = 'active'
     LIMIT 1;

    IF v_branch_member_id IS NOT NULL THEN
      SELECT mpo.effect INTO v_override
        FROM public.member_permission_overrides mpo
        JOIN public.permissions perm ON perm.id = mpo.permission_id
       WHERE mpo.branch_member_id = v_branch_member_id
         AND perm.code = p_permission_code
       LIMIT 1;

      IF v_override = 'deny' THEN
        RETURN false;
      ELSIF v_override = 'allow' THEN
        RETURN true;
      END IF;

      SELECT EXISTS (
        SELECT 1
        FROM public.member_roles mr
        JOIN public.role_permissions rp ON rp.role_id = mr.role_id
        JOIN public.permissions perm ON perm.id = rp.permission_id
        WHERE mr.branch_member_id = v_branch_member_id
          AND perm.code = p_permission_code
      ) INTO v_has_via_role;

      IF v_has_via_role THEN
        RETURN true;
      END IF;
    END IF;
  END IF;

  RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION public.shares_scope_with_user(p_other_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND p_other_user_id IS NOT NULL
    AND (
      auth.uid() = p_other_user_id
      OR public.is_platform_owner()
      -- Membro da Organização enxerga outros membros da org e membros das filiais da mesma org
      OR EXISTS (
        SELECT 1
        FROM public.organization_members self_om
        JOIN public.organizations o ON o.id = self_om.organization_id
        WHERE self_om.user_id = auth.uid()
          AND self_om.status = 'active'
          AND o.status = 'active'
          AND o.deleted_at IS NULL
          AND (
            EXISTS (
              SELECT 1 FROM public.organization_members other_om
              WHERE other_om.organization_id = self_om.organization_id
                AND other_om.user_id = p_other_user_id
            )
            OR EXISTS (
              SELECT 1 FROM public.branch_members other_bm
              WHERE other_bm.organization_id = self_om.organization_id
                AND other_bm.user_id = p_other_user_id
            )
          )
      )
      -- Membro da Filial enxerga apenas membros da mesma Filial ativa
      OR EXISTS (
        SELECT 1
        FROM public.branch_members self_bm
        JOIN public.branch_members other_bm ON other_bm.branch_id = self_bm.branch_id
        WHERE self_bm.user_id = auth.uid()
          AND self_bm.status = 'active'
          AND other_bm.user_id = p_other_user_id
          AND public.is_branch_active(self_bm.branch_id)
      )
    );
$$;

REVOKE ALL ON FUNCTION public.is_platform_owner() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_org_active(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_branch_active(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_active_org_member(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_active_branch_member(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_permission(TEXT, UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.shares_scope_with_user(UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_platform_owner() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_org_active(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_branch_active(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_org_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_branch_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_permission(TEXT, UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.shares_scope_with_user(UUID) TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. Triggers anti-escalonamento de privilégios
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.prevent_member_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_target_user_id UUID;
  v_target_org_id UUID;
  v_target_branch_id UUID;
  v_missing_perm TEXT;
BEGIN
  -- Operações de sistema (service_role / postgres) são permitidas
  IF v_uid IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF public.is_platform_owner() THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF COALESCE(NEW.member_type, OLD.member_type) = 'organization' THEN
    SELECT user_id, organization_id
      INTO v_target_user_id, v_target_org_id
      FROM public.organization_members
     WHERE id = COALESCE(NEW.organization_member_id, OLD.organization_member_id);
  ELSE
    SELECT user_id, organization_id, branch_id
      INTO v_target_user_id, v_target_org_id, v_target_branch_id
      FROM public.branch_members
     WHERE id = COALESCE(NEW.branch_member_id, OLD.branch_member_id);
  END IF;

  -- Ninguém pode alterar os próprios perfis
  IF v_target_user_id = v_uid THEN
    RAISE EXCEPTION 'Usuários não podem alterar os próprios perfis de acesso.'
      USING ERRCODE = '42501';
  END IF;

  -- Na inserção/atualização, o ator não pode conceder permissões que ele próprio não possui
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    SELECT perm.code INTO v_missing_perm
      FROM public.role_permissions rp
      JOIN public.permissions perm ON perm.id = rp.permission_id
     WHERE rp.role_id = NEW.role_id
       AND NOT public.has_permission(perm.code, v_target_org_id, v_target_branch_id)
     LIMIT 1;

    IF v_missing_perm IS NOT NULL THEN
      RAISE EXCEPTION 'Escalonamento negado: você não possui a permissão "%" para atribuir este perfil.',
        v_missing_perm USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_prevent_member_role_escalation
  BEFORE INSERT OR UPDATE OR DELETE ON public.member_roles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_member_role_escalation();

CREATE OR REPLACE FUNCTION public.prevent_override_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_target_user_id UUID;
  v_target_org_id UUID;
  v_target_branch_id UUID;
  v_perm_code TEXT;
BEGIN
  IF v_uid IS NULL OR public.is_platform_owner() THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF COALESCE(NEW.member_type, OLD.member_type) = 'organization' THEN
    SELECT user_id, organization_id
      INTO v_target_user_id, v_target_org_id
      FROM public.organization_members
     WHERE id = COALESCE(NEW.organization_member_id, OLD.organization_member_id);
  ELSE
    SELECT user_id, organization_id, branch_id
      INTO v_target_user_id, v_target_org_id, v_target_branch_id
      FROM public.branch_members
     WHERE id = COALESCE(NEW.branch_member_id, OLD.branch_member_id);
  END IF;

  IF v_target_user_id = v_uid THEN
    RAISE EXCEPTION 'Usuários não podem alterar suas próprias permissões individuais.'
      USING ERRCODE = '42501';
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') AND NEW.effect = 'allow' THEN
    SELECT code INTO v_perm_code FROM public.permissions WHERE id = NEW.permission_id;
    IF NOT public.has_permission(v_perm_code, v_target_org_id, v_target_branch_id) THEN
      RAISE EXCEPTION 'Escalonamento negado: você não possui a permissão "%" para concedê-la.',
        v_perm_code USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_prevent_override_escalation
  BEFORE INSERT OR UPDATE OR DELETE ON public.member_permission_overrides
  FOR EACH ROW EXECUTE FUNCTION public.prevent_override_escalation();

-- ----------------------------------------------------------------------------
-- 3. Habilitar RLS e criar políticas em todas as tabelas
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branch_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_permission_overrides ENABLE ROW LEVEL SECURITY;

-- Grants base para authenticated / service_role
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

-- profiles
CREATE POLICY "profiles_select_scoped" ON public.profiles
  FOR SELECT TO authenticated
  USING (public.shares_scope_with_user(id));

CREATE POLICY "profiles_update_self_or_owner" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id OR public.is_platform_owner())
  WITH CHECK (auth.uid() = id OR public.is_platform_owner());

-- platform_owners (somente Platform Owner pode ler; escrita apenas via service_role)
CREATE POLICY "platform_owners_select_owner" ON public.platform_owners
  FOR SELECT TO authenticated
  USING (public.is_platform_owner());

-- platform_settings (leitura autenticada; escrita exclusiva do Platform Owner)
CREATE POLICY "platform_settings_select_auth" ON public.platform_settings
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "platform_settings_write_owner" ON public.platform_settings
  FOR ALL TO authenticated
  USING (public.is_platform_owner())
  WITH CHECK (public.is_platform_owner());

-- organizations
CREATE POLICY "organizations_select_scoped" ON public.organizations
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      deleted_at IS NULL
      AND status = 'active'
      AND (
        public.is_active_org_member(id)
        OR EXISTS (
          SELECT 1 FROM public.branch_members bm
          WHERE bm.organization_id = organizations.id
            AND bm.user_id = auth.uid()
            AND bm.status = 'active'
            AND public.is_branch_active(bm.branch_id)
        )
      )
    )
  );

CREATE POLICY "organizations_insert_owner" ON public.organizations
  FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_owner());

CREATE POLICY "organizations_update_owner_or_org_admin" ON public.organizations
  FOR UPDATE TO authenticated
  USING (
    public.is_platform_owner()
    OR public.has_permission('organizations.edit', id, NULL)
  )
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.has_permission('organizations.edit', id, NULL)
      AND status = 'active'
      AND deleted_at IS NULL
    )
  );

CREATE POLICY "organizations_delete_owner" ON public.organizations
  FOR DELETE TO authenticated
  USING (public.is_platform_owner());

-- organization_settings
CREATE POLICY "org_settings_select_scoped" ON public.organization_settings
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR public.is_active_org_member(organization_id)
    OR EXISTS (
      SELECT 1 FROM public.branch_members bm
      WHERE bm.organization_id = organization_settings.organization_id
        AND bm.user_id = auth.uid()
        AND bm.status = 'active'
        AND public.is_branch_active(bm.branch_id)
    )
  );

CREATE POLICY "org_settings_write_scoped" ON public.organization_settings
  FOR ALL TO authenticated
  USING (
    public.is_platform_owner()
    OR public.has_permission('settings.manage', organization_id, NULL)
  )
  WITH CHECK (
    public.is_platform_owner()
    OR public.has_permission('settings.manage', organization_id, NULL)
  );

-- organization_members
CREATE POLICY "org_members_select_scoped" ON public.organization_members
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR public.is_active_org_member(organization_id)
  );

CREATE POLICY "org_members_write_scoped" ON public.organization_members
  FOR ALL TO authenticated
  USING (
    public.is_platform_owner()
    OR public.has_permission('users.manage', organization_id, NULL)
  )
  WITH CHECK (
    public.is_platform_owner()
    OR public.has_permission('users.manage', organization_id, NULL)
  );

-- branches
CREATE POLICY "branches_select_scoped" ON public.branches
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR (deleted_at IS NULL AND public.is_active_org_member(organization_id))
    OR (deleted_at IS NULL AND public.is_active_branch_member(id))
  );

CREATE POLICY "branches_insert_org" ON public.branches
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_owner()
    OR public.has_permission('branches.create', organization_id, NULL)
  );

CREATE POLICY "branches_update_org" ON public.branches
  FOR UPDATE TO authenticated
  USING (
    public.is_platform_owner()
    OR public.has_permission('branches.edit', organization_id, NULL)
  )
  WITH CHECK (
    public.is_platform_owner()
    OR public.has_permission('branches.edit', organization_id, NULL)
  );

CREATE POLICY "branches_delete_org" ON public.branches
  FOR DELETE TO authenticated
  USING (
    public.is_platform_owner()
    OR public.has_permission('branches.delete', organization_id, NULL)
  );

-- branch_members (isolamento estrito entre filiais!)
CREATE POLICY "branch_members_select_scoped" ON public.branch_members
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR public.has_permission('users.view', organization_id, branch_id)
    OR user_id = auth.uid()
  );

CREATE POLICY "branch_members_insert_scoped" ON public.branch_members
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_owner()
    OR public.has_permission('users.create', organization_id, branch_id)
    OR public.has_permission('users.manage', organization_id, branch_id)
  );

CREATE POLICY "branch_members_update_scoped" ON public.branch_members
  FOR UPDATE TO authenticated
  USING (
    public.is_platform_owner()
    OR public.has_permission('users.edit', organization_id, branch_id)
    OR public.has_permission('users.manage', organization_id, branch_id)
  )
  WITH CHECK (
    public.is_platform_owner()
    OR public.has_permission('users.edit', organization_id, branch_id)
    OR public.has_permission('users.manage', organization_id, branch_id)
  );

CREATE POLICY "branch_members_delete_scoped" ON public.branch_members
  FOR DELETE TO authenticated
  USING (
    public.is_platform_owner()
    OR public.has_permission('users.delete', organization_id, branch_id)
    OR public.has_permission('users.manage', organization_id, branch_id)
  );

-- departments
CREATE POLICY "departments_select_scoped" ON public.departments
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR public.has_permission('departments.view', organization_id, branch_id)
  );

CREATE POLICY "departments_write_scoped" ON public.departments
  FOR ALL TO authenticated
  USING (
    public.is_platform_owner()
    OR public.has_permission('departments.manage', organization_id, branch_id)
    OR public.has_permission('departments.edit', organization_id, branch_id)
  )
  WITH CHECK (
    public.is_platform_owner()
    OR public.has_permission('departments.manage', organization_id, branch_id)
    OR public.has_permission('departments.create', organization_id, branch_id)
  );

-- roles, permissions, role_permissions (leitura autenticada; escrita por Owner ou Org Admin para roles customizadas)
CREATE POLICY "roles_select_scoped" ON public.roles
  FOR SELECT TO authenticated
  USING (
    organization_id IS NULL
    OR public.is_platform_owner()
    OR public.is_active_org_member(organization_id)
    OR EXISTS (
      SELECT 1 FROM public.branch_members bm
      WHERE bm.organization_id = roles.organization_id
        AND bm.user_id = auth.uid()
        AND bm.status = 'active'
    )
  );

CREATE POLICY "roles_write_scoped" ON public.roles
  FOR ALL TO authenticated
  USING (
    public.is_platform_owner()
    OR (organization_id IS NOT NULL AND is_system = false AND public.has_permission('settings.manage', organization_id, NULL))
  )
  WITH CHECK (
    public.is_platform_owner()
    OR (organization_id IS NOT NULL AND is_system = false AND public.has_permission('settings.manage', organization_id, NULL))
  );

CREATE POLICY "permissions_select_all" ON public.permissions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "role_permissions_select_all" ON public.role_permissions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "role_permissions_write_owner" ON public.role_permissions
  FOR ALL TO authenticated
  USING (public.is_platform_owner())
  WITH CHECK (public.is_platform_owner());

-- member_roles
CREATE POLICY "member_roles_select_scoped" ON public.member_roles
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      member_type = 'organization' AND EXISTS (
        SELECT 1 FROM public.organization_members om
        WHERE om.id = member_roles.organization_member_id
          AND (om.user_id = auth.uid() OR public.is_active_org_member(om.organization_id))
      )
    )
    OR (
      member_type = 'branch' AND EXISTS (
        SELECT 1 FROM public.branch_members bm
        WHERE bm.id = member_roles.branch_member_id
          AND (
            bm.user_id = auth.uid()
            OR public.is_active_org_member(bm.organization_id)
            OR public.is_active_branch_member(bm.branch_id)
          )
      )
    )
  );

CREATE POLICY "member_roles_write_scoped" ON public.member_roles
  FOR ALL TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      member_type = 'organization' AND EXISTS (
        SELECT 1 FROM public.organization_members om
        WHERE om.id = member_roles.organization_member_id
          AND public.has_permission('users.manage', om.organization_id, NULL)
      )
    )
    OR (
      member_type = 'branch' AND EXISTS (
        SELECT 1 FROM public.branch_members bm
        WHERE bm.id = member_roles.branch_member_id
          AND public.has_permission('users.manage', bm.organization_id, bm.branch_id)
      )
    )
  )
  WITH CHECK (
    public.is_platform_owner()
    OR (
      member_type = 'organization' AND EXISTS (
        SELECT 1 FROM public.organization_members om
        WHERE om.id = member_roles.organization_member_id
          AND public.has_permission('users.manage', om.organization_id, NULL)
      )
    )
    OR (
      member_type = 'branch' AND EXISTS (
        SELECT 1 FROM public.branch_members bm
        WHERE bm.id = member_roles.branch_member_id
          AND public.has_permission('users.manage', bm.organization_id, bm.branch_id)
      )
    )
  );

-- member_permission_overrides
CREATE POLICY "member_overrides_select_scoped" ON public.member_permission_overrides
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      member_type = 'organization' AND EXISTS (
        SELECT 1 FROM public.organization_members om
        WHERE om.id = member_permission_overrides.organization_member_id
          AND (om.user_id = auth.uid() OR public.is_active_org_member(om.organization_id))
      )
    )
    OR (
      member_type = 'branch' AND EXISTS (
        SELECT 1 FROM public.branch_members bm
        WHERE bm.id = member_permission_overrides.branch_member_id
          AND (
            bm.user_id = auth.uid()
            OR public.is_active_org_member(bm.organization_id)
            OR public.is_active_branch_member(bm.branch_id)
          )
      )
    )
  );

CREATE POLICY "member_overrides_write_scoped" ON public.member_permission_overrides
  FOR ALL TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      member_type = 'organization' AND EXISTS (
        SELECT 1 FROM public.organization_members om
        WHERE om.id = member_permission_overrides.organization_member_id
          AND public.has_permission('users.manage', om.organization_id, NULL)
      )
    )
    OR (
      member_type = 'branch' AND EXISTS (
        SELECT 1 FROM public.branch_members bm
        WHERE bm.id = member_permission_overrides.branch_member_id
          AND public.has_permission('users.manage', bm.organization_id, bm.branch_id)
      )
    )
  )
  WITH CHECK (
    public.is_platform_owner()
    OR (
      member_type = 'organization' AND EXISTS (
        SELECT 1 FROM public.organization_members om
        WHERE om.id = member_permission_overrides.organization_member_id
          AND public.has_permission('users.manage', om.organization_id, NULL)
      )
    )
    OR (
      member_type = 'branch' AND EXISTS (
        SELECT 1 FROM public.branch_members bm
        WHERE bm.id = member_permission_overrides.branch_member_id
          AND public.has_permission('users.manage', bm.organization_id, bm.branch_id)
      )
    )
  );

COMMIT;
