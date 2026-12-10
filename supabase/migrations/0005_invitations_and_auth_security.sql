-- ============================================================================
-- Migration: 0005_invitations_and_auth_security.sql
-- Descrição:
--   1. Corrige escalonamento de privilégios em organization_members
--   2. Cria tabela organization_invitations para convites seguros
--   3. Cria trigger para criação automática de profile a partir de auth.users
--   4. Adiciona função segura para aceitação de convites
-- ============================================================================

-- 1. Impedir que usuários alterem o próprio papel ou que admins promovam/alterem owners
CREATE OR REPLACE FUNCTION public.prevent_member_privilege_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id UUID;
  v_actor_role TEXT;
BEGIN
  v_actor_id := auth.uid();

  -- Operações executadas por service_role / postgres (sem JWT de usuário) são permitidas
  IF v_actor_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Impede que qualquer usuário altere seu próprio papel
  IF NEW.user_id = v_actor_id AND NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Usuários não podem alterar o próprio papel na organização.'
      USING ERRCODE = '42501';
  END IF;

  SELECT om.role
    INTO v_actor_role
    FROM public.organization_members om
   WHERE om.organization_id = OLD.organization_id
     AND om.user_id = v_actor_id
     AND om.status = 'active';

  -- Apenas 'owner' pode promover alguém a 'owner' ou modificar um 'owner' existente
  IF (OLD.role = 'owner' OR NEW.role = 'owner') AND v_actor_role IS DISTINCT FROM 'owner' THEN
    RAISE EXCEPTION 'Apenas proprietários (owner) podem gerenciar o papel owner.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_member_privilege_escalation ON public.organization_members;
CREATE TRIGGER trg_prevent_member_privilege_escalation
  BEFORE UPDATE ON public.organization_members
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_member_privilege_escalation();

-- 2. Trigger para criar automaticamente o profile ao cadastrar usuário no Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_auth_user_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, status)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NULL),
    'active'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_on_auth_user_created ON auth.users;
CREATE TRIGGER trg_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_auth_user_created();

-- 3. Tabela de convites seguros por organização
CREATE TABLE IF NOT EXISTS public.organization_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'viewer'
    CHECK (role IN ('owner', 'admin', 'manager', 'technician', 'analyst', 'viewer')),
  token_hash TEXT NOT NULL UNIQUE,
  invited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_org_invitations_org_id
  ON public.organization_invitations (organization_id);
CREATE INDEX IF NOT EXISTS idx_org_invitations_email
  ON public.organization_invitations (lower(email));
CREATE INDEX IF NOT EXISTS idx_org_invitations_status
  ON public.organization_invitations (status);

CREATE TRIGGER trg_organization_invitations_updated_at
  BEFORE UPDATE ON public.organization_invitations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.organization_invitations ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organization_invitations TO authenticated;
GRANT ALL ON TABLE public.organization_invitations TO service_role;

CREATE POLICY "org_invitations_select_admin"
  ON public.organization_invitations
  FOR SELECT
  TO authenticated
  USING (
    public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
  );

CREATE POLICY "org_invitations_insert_admin"
  ON public.organization_invitations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
    AND (
      role <> 'owner'
      OR public.has_organization_role(organization_id, ARRAY['owner'])
    )
  );

CREATE POLICY "org_invitations_update_admin"
  ON public.organization_invitations
  FOR UPDATE
  TO authenticated
  USING (
    public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
  )
  WITH CHECK (
    public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
  );

CREATE POLICY "org_invitations_delete_admin"
  ON public.organization_invitations
  FOR DELETE
  TO authenticated
  USING (
    public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
  );

-- 4. Função segura para aceitar convite (valida usuário autenticado, e-mail e expiração)
CREATE OR REPLACE FUNCTION public.accept_organization_invitation(p_token_hash TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_user_email TEXT;
  v_invite public.organization_invitations%ROWTYPE;
BEGIN
  v_user_id := auth.uid();
  v_user_email := lower(COALESCE(auth.jwt() ->> 'email', ''));

  IF v_user_id IS NULL OR v_user_email = '' THEN
    RAISE EXCEPTION 'Usuário não autenticado.' USING ERRCODE = '42501';
  END IF;

  SELECT *
    INTO v_invite
    FROM public.organization_invitations
   WHERE token_hash = p_token_hash
     AND status = 'pending'
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Convite inválido ou já utilizado.' USING ERRCODE = 'P0002';
  END IF;

  IF v_invite.expires_at < now() THEN
    UPDATE public.organization_invitations
       SET status = 'expired'
     WHERE id = v_invite.id;
    RAISE EXCEPTION 'Este convite expirou.' USING ERRCODE = '22023';
  END IF;

  IF lower(v_invite.email) <> v_user_email THEN
    RAISE EXCEPTION 'Este convite pertence a outro endereço de e-mail.' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.profiles (id, email, status)
  VALUES (v_user_id, v_user_email, 'active')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.organization_members (organization_id, user_id, role, status)
  VALUES (v_invite.organization_id, v_user_id, v_invite.role, 'active')
  ON CONFLICT (organization_id, user_id) DO UPDATE
    SET status = 'active';

  UPDATE public.organization_invitations
     SET status = 'accepted',
         accepted_at = now()
   WHERE id = v_invite.id;

  RETURN v_invite.organization_id;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_organization_invitation(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_organization_invitation(TEXT) TO authenticated;
