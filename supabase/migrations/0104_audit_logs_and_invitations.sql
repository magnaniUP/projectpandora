-- ============================================================================
-- Migration: 0104_audit_logs_and_invitations.sql
-- Descrição: Etapas 7 e 8 — Auditoria Imutável Hierárquica e Convites Seguros
--            para Organização e Filial
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Tabela de Auditoria Imutável (audit_logs)
-- ----------------------------------------------------------------------------

CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_type TEXT NOT NULL DEFAULT 'system'
    CHECK (actor_type IN ('platform_owner', 'organization_member', 'branch_member', 'system')),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  module TEXT NOT NULL,
  resource_id TEXT,
  old_values JSONB,
  new_values JSONB,
  ip_address TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_org_created ON public.audit_logs (organization_id, created_at DESC);
CREATE INDEX idx_audit_logs_branch_created ON public.audit_logs (branch_id, created_at DESC);
CREATE INDEX idx_audit_logs_actor ON public.audit_logs (actor_user_id, created_at DESC);
CREATE INDEX idx_audit_logs_module ON public.audit_logs (module, action);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON TABLE public.audit_logs TO authenticated;
GRANT ALL ON TABLE public.audit_logs TO service_role;

-- Leitura respeitando a hierarquia (Owner global, Org com audit.view, Filial com audit.view)
CREATE POLICY "audit_logs_select_scoped" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      organization_id IS NOT NULL
      AND public.has_permission('audit.view', organization_id, branch_id)
    )
  );

-- Inserção apenas pelo próprio ator autenticado dentro do seu escopo válido
CREATE POLICY "audit_logs_insert_scoped" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    (actor_user_id IS NULL OR actor_user_id = auth.uid())
    AND (
      public.is_platform_owner()
      OR (organization_id IS NOT NULL AND public.is_active_org_member(organization_id))
      OR (branch_id IS NOT NULL AND public.is_active_branch_member(branch_id))
    )
  );

-- Sem políticas de UPDATE ou DELETE para authenticated -> registros imutáveis

-- ----------------------------------------------------------------------------
-- 2. Convites Seguros (Organização e Filial)
-- ----------------------------------------------------------------------------

CREATE TABLE public.invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id UUID,
  target_type TEXT NOT NULL CHECK (target_type IN ('organization_member', 'branch_member')),
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
  permission_overrides JSONB NOT NULL DEFAULT '[]'::jsonb,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
  invited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  accepted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_invitation_target CHECK (
    (target_type = 'organization_member' AND branch_id IS NULL)
    OR
    (target_type = 'branch_member' AND branch_id IS NOT NULL)
  ),
  CONSTRAINT fk_invitations_branch_org
    FOREIGN KEY (branch_id, organization_id)
    REFERENCES public.branches(id, organization_id)
    ON DELETE CASCADE
);

CREATE INDEX idx_invitations_org ON public.invitations (organization_id, status);
CREATE INDEX idx_invitations_branch ON public.invitations (branch_id, status);
CREATE INDEX idx_invitations_email ON public.invitations (lower(email));

CREATE TRIGGER trg_invitations_updated_at
  BEFORE UPDATE ON public.invitations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.invitations TO authenticated;
GRANT ALL ON TABLE public.invitations TO service_role;

CREATE POLICY "invitations_select_scoped" ON public.invitations
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR public.has_permission('users.view', organization_id, branch_id)
    OR public.has_permission('users.manage', organization_id, branch_id)
  );

CREATE POLICY "invitations_insert_scoped" ON public.invitations
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_owner()
    OR public.has_permission('users.create', organization_id, branch_id)
    OR public.has_permission('users.manage', organization_id, branch_id)
  );

CREATE POLICY "invitations_update_scoped" ON public.invitations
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

CREATE POLICY "invitations_delete_scoped" ON public.invitations
  FOR DELETE TO authenticated
  USING (
    public.is_platform_owner()
    OR public.has_permission('users.delete', organization_id, branch_id)
    OR public.has_permission('users.manage', organization_id, branch_id)
  );

-- ----------------------------------------------------------------------------
-- 3. Função segura de aceitação de convite (vincula org/filial pelo token)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.accept_invitation(p_token_hash TEXT)
RETURNS TABLE (
  organization_id UUID,
  branch_id UUID,
  target_type TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT := lower(COALESCE(auth.jwt() ->> 'email', ''));
  v_invite public.invitations%ROWTYPE;
  v_org_member_id UUID;
  v_branch_member_id UUID;
  v_item JSONB;
  v_perm_id UUID;
BEGIN
  IF v_uid IS NULL OR v_email = '' THEN
    RAISE EXCEPTION 'Usuário não autenticado.' USING ERRCODE = '42501';
  END IF;

  SELECT *
    INTO v_invite
    FROM public.invitations
   WHERE token_hash = p_token_hash
     AND status = 'pending'
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Convite inválido, revogado ou já utilizado.' USING ERRCODE = 'P0002';
  END IF;

  IF v_invite.expires_at < now() THEN
    UPDATE public.invitations SET status = 'expired' WHERE id = v_invite.id;
    RAISE EXCEPTION 'Este convite expirou.' USING ERRCODE = '22023';
  END IF;

  IF lower(v_invite.email) <> v_email THEN
    RAISE EXCEPTION 'Este convite foi emitido para outro endereço de e-mail.' USING ERRCODE = '42501';
  END IF;

  IF NOT public.is_org_active(v_invite.organization_id) THEN
    RAISE EXCEPTION 'A organização deste convite não está ativa.' USING ERRCODE = '42501';
  END IF;

  IF v_invite.branch_id IS NOT NULL AND NOT public.is_branch_active(v_invite.branch_id) THEN
    RAISE EXCEPTION 'A filial deste convite não está ativa.' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.profiles (id, email, status)
  VALUES (v_uid, v_email, 'active')
  ON CONFLICT (id) DO UPDATE SET status = 'active';

  IF v_invite.target_type = 'organization_member' THEN
    INSERT INTO public.organization_members (organization_id, user_id, status, invited_by)
    VALUES (v_invite.organization_id, v_uid, 'active', v_invite.invited_by)
    ON CONFLICT ON CONSTRAINT uq_organization_members_org_user DO UPDATE
      SET status = 'active'
    RETURNING id INTO v_org_member_id;

    INSERT INTO public.member_roles (member_type, organization_member_id, role_id, assigned_by)
    VALUES ('organization', v_org_member_id, v_invite.role_id, v_invite.invited_by)
    ON CONFLICT DO NOTHING;

    FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(v_invite.permission_overrides, '[]'::jsonb))
    LOOP
      SELECT id INTO v_perm_id FROM public.permissions WHERE code = v_item ->> 'permission_code';
      IF v_perm_id IS NOT NULL AND (v_item ->> 'effect') IN ('allow', 'deny') THEN
        INSERT INTO public.member_permission_overrides (
          member_type, organization_member_id, permission_id, effect, assigned_by
        )
        VALUES ('organization', v_org_member_id, v_perm_id, v_item ->> 'effect', v_invite.invited_by)
        ON CONFLICT DO NOTHING;
      END IF;
    END LOOP;
  ELSE
    INSERT INTO public.branch_members (organization_id, branch_id, user_id, status, invited_by)
    VALUES (v_invite.organization_id, v_invite.branch_id, v_uid, 'active', v_invite.invited_by)
    ON CONFLICT ON CONSTRAINT uq_branch_members_branch_user DO UPDATE
      SET status = 'active'
    RETURNING id INTO v_branch_member_id;

    INSERT INTO public.member_roles (member_type, branch_member_id, role_id, assigned_by)
    VALUES ('branch', v_branch_member_id, v_invite.role_id, v_invite.invited_by)
    ON CONFLICT DO NOTHING;

    FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(v_invite.permission_overrides, '[]'::jsonb))
    LOOP
      SELECT id INTO v_perm_id FROM public.permissions WHERE code = v_item ->> 'permission_code';
      IF v_perm_id IS NOT NULL AND (v_item ->> 'effect') IN ('allow', 'deny') THEN
        INSERT INTO public.member_permission_overrides (
          member_type, branch_member_id, permission_id, effect, assigned_by
        )
        VALUES ('branch', v_branch_member_id, v_perm_id, v_item ->> 'effect', v_invite.invited_by)
        ON CONFLICT DO NOTHING;
      END IF;
    END LOOP;
  END IF;

  UPDATE public.invitations
     SET status = 'accepted',
         accepted_by = v_uid,
         accepted_at = now()
   WHERE id = v_invite.id;

  INSERT INTO public.audit_logs (
    actor_user_id, actor_type, organization_id, branch_id, action, module, resource_id, new_values
  )
  VALUES (
    v_uid,
    v_invite.target_type,
    v_invite.organization_id,
    v_invite.branch_id,
    'ACCEPT_INVITATION',
    'users',
    v_invite.id::text,
    jsonb_build_object('email', v_email, 'role_id', v_invite.role_id)
  );

  RETURN QUERY SELECT v_invite.organization_id, v_invite.branch_id, v_invite.target_type;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_invitation(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_invitation(TEXT) TO authenticated;

COMMIT;
