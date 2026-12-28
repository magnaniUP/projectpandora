-- ============================================================================
-- Migration: 0106_fix_accept_invitation_ambiguity.sql
-- Descrição: Corrige ambiguidade entre colunas e parâmetros RETURNS TABLE na
--            função accept_invitation(p_token_hash).
-- ============================================================================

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
