-- ============================================================================
-- Migration: 0107_fix_invitation_role_assignment.sql
-- Descrição: Permite que a função SECURITY DEFINER accept_invitation atribua
--            o papel e permissões do convite ao usuário que está aceitando,
--            sem ser bloqueada pelos triggers anti-escalonamento.
-- ============================================================================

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
  -- Operações de sistema (service_role / postgres) ou fluxo interno de accept_invitation
  IF v_uid IS NULL OR current_setting('ecmdb.accepting_invitation', true) = 'on' THEN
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

  IF v_target_user_id = v_uid THEN
    RAISE EXCEPTION 'Usuários não podem alterar os próprios perfis de acesso.'
      USING ERRCODE = '42501';
  END IF;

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
  IF v_uid IS NULL
     OR current_setting('ecmdb.accepting_invitation', true) = 'on'
     OR public.is_platform_owner() THEN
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

  -- Sinaliza contexto interno confiável de aceitação de convite para os triggers
  PERFORM set_config('ecmdb.accepting_invitation', 'on', true);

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

  PERFORM set_config('ecmdb.accepting_invitation', 'off', true);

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
