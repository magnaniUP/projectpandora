-- ============================================================================
-- Migration: 0006_org_address_and_admin_guards.sql
-- Descrição:
--   1. Adiciona campos de endereço cadastral em public.organizations
--   2. Protege contra remoção, suspensão ou rebaixamento do último OWNER ativo
--   3. Adiciona RPC segura create_organization_with_owner para criação autorizada
-- ============================================================================

-- 1. Campos cadastrais de endereço em organizations
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS country TEXT DEFAULT 'Brasil';

-- 2. Proteção contra remoção/rebaixamento/suspensão do último OWNER ativo
CREATE OR REPLACE FUNCTION public.prevent_last_owner_removal()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_remaining_owners INT;
BEGIN
  IF OLD.role = 'owner' AND OLD.status = 'active' THEN
    IF TG_OP = 'DELETE' OR NEW.role <> 'owner' OR NEW.status <> 'active' THEN
      SELECT COUNT(*)
        INTO v_remaining_owners
        FROM public.organization_members om
       WHERE om.organization_id = OLD.organization_id
         AND om.id <> OLD.id
         AND om.role = 'owner'
         AND om.status = 'active';

      IF v_remaining_owners = 0 THEN
        RAISE EXCEPTION 'Não é possível remover, suspender ou rebaixar o último proprietário (owner) ativo da organização.'
          USING ERRCODE = '23514';
      END IF;
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_last_owner_removal ON public.organization_members;
CREATE TRIGGER trg_prevent_last_owner_removal
  BEFORE UPDATE OR DELETE ON public.organization_members
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_last_owner_removal();

-- 3. Criação autorizada de organização (somente usuários que já são OWNER ativos)
CREATE OR REPLACE FUNCTION public.create_organization_with_owner(
  p_name TEXT,
  p_slug TEXT,
  p_legal_name TEXT DEFAULT NULL,
  p_tax_id TEXT DEFAULT NULL,
  p_email TEXT DEFAULT NULL,
  p_phone TEXT DEFAULT NULL,
  p_website TEXT DEFAULT NULL,
  p_address TEXT DEFAULT NULL,
  p_city TEXT DEFAULT NULL,
  p_state TEXT DEFAULT NULL,
  p_country TEXT DEFAULT 'Brasil',
  p_status TEXT DEFAULT 'active'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_is_owner BOOLEAN;
  v_org_id UUID;
  v_clean_slug TEXT;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado.' USING ERRCODE = '42501';
  END IF;

  SELECT EXISTS (
    SELECT 1
      FROM public.organization_members om
     WHERE om.user_id = v_user_id
       AND om.role = 'owner'
       AND om.status = 'active'
  ) INTO v_is_owner;

  IF NOT v_is_owner THEN
    RAISE EXCEPTION 'Apenas proprietários (owner) autorizados podem criar novas organizações.'
      USING ERRCODE = '42501';
  END IF;

  v_clean_slug := lower(trim(p_slug));
  IF trim(COALESCE(p_name, '')) = '' OR v_clean_slug = '' THEN
    RAISE EXCEPTION 'Nome e identificador (slug) da organização são obrigatórios.'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.organizations (
    name, slug, legal_name, tax_id, email, phone, website,
    address, city, state, country, status
  )
  VALUES (
    trim(p_name),
    v_clean_slug,
    NULLIF(trim(COALESCE(p_legal_name, '')), ''),
    NULLIF(trim(COALESCE(p_tax_id, '')), ''),
    NULLIF(trim(COALESCE(p_email, '')), ''),
    NULLIF(trim(COALESCE(p_phone, '')), ''),
    NULLIF(trim(COALESCE(p_website, '')), ''),
    NULLIF(trim(COALESCE(p_address, '')), ''),
    NULLIF(trim(COALESCE(p_city, '')), ''),
    NULLIF(trim(COALESCE(p_state, '')), ''),
    COALESCE(NULLIF(trim(COALESCE(p_country, '')), ''), 'Brasil'),
    CASE WHEN p_status IN ('active', 'suspended', 'inactive') THEN p_status ELSE 'active' END
  )
  RETURNING id INTO v_org_id;

  INSERT INTO public.organization_settings (organization_id)
  VALUES (v_org_id)
  ON CONFLICT (organization_id) DO NOTHING;

  INSERT INTO public.organization_members (organization_id, user_id, role, status)
  VALUES (v_org_id, v_user_id, 'owner', 'active');

  INSERT INTO public.audit_logs (
    organization_id, user_id, action, entity_type, entity_id, description
  )
  VALUES (
    v_org_id,
    v_user_id,
    'CREATE_ORGANIZATION',
    'organization',
    v_org_id::text,
    'Organização criada: ' || trim(p_name)
  );

  RETURN v_org_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_organization_with_owner(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.create_organization_with_owner(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT
) TO authenticated;
