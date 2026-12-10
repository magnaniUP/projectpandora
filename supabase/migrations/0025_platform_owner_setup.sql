-- ============================================================================
-- Migration: 0025_platform_owner_setup.sql
-- Descrição: Etapa 15.3 — Platform Owner (Proprietário Inicial Único da Plataforma)
-- ============================================================================

-- 1. Coluna global_role em profiles + índice único parcial para garantir 1 único platform_owner inicial
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS global_role TEXT NOT NULL DEFAULT 'user'
  CHECK (global_role IN ('user', 'platform_owner'));

CREATE UNIQUE INDEX IF NOT EXISTS uq_profiles_single_platform_owner
  ON public.profiles ((true))
  WHERE global_role = 'platform_owner';

-- 2. Campos de registro de inicialização em platform_settings (singleton 'global')
ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS initialized_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS initialized_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 3. Atualizar public.is_platform_admin() para reconhecer global_role = 'platform_owner'
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND (is_platform_admin = true OR global_role = 'platform_owner')
      AND status = 'active'
  );
$$;

-- 4. Proteção contra auto-promoção e remoção acidental do Platform Owner
CREATE OR REPLACE FUNCTION public.protect_platform_owner_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_jwt_role TEXT;
BEGIN
  v_jwt_role := COALESCE(current_setting('request.jwt.claim.role', true), '');

  IF TG_OP = 'UPDATE' THEN
    -- Usuários autenticados comuns/org admins não podem alterar global_role ou is_platform_admin
    IF (NEW.global_role IS DISTINCT FROM OLD.global_role OR NEW.is_platform_admin IS DISTINCT FROM OLD.is_platform_admin)
       AND v_jwt_role NOT IN ('service_role', 'supabase_admin', '') THEN
      RAISE EXCEPTION 'Alteração de papel global da plataforma não autorizada.';
    END IF;

    -- Impede rebaixamento acidental do último platform_owner
    IF OLD.global_role = 'platform_owner' AND NEW.global_role <> 'platform_owner' THEN
      IF NOT EXISTS (
        SELECT 1 FROM public.profiles WHERE global_role = 'platform_owner' AND id <> OLD.id
      ) THEN
        RAISE EXCEPTION 'Não é permitido remover o único Platform Owner da plataforma.';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF OLD.global_role = 'platform_owner' THEN
      RAISE EXCEPTION 'Não é permitido excluir o Platform Owner da plataforma.';
    END IF;
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_platform_owner ON public.profiles;
CREATE TRIGGER trg_protect_platform_owner
  BEFORE UPDATE OR DELETE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_platform_owner_changes();

-- 5. Função atômica (com advisory lock) para reivindicar a inicialização única da plataforma
CREATE OR REPLACE FUNCTION public.claim_platform_initialization(p_user_id UUID)
RETURNS TABLE (
  claimed BOOLEAN,
  reason TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_owner UUID;
  v_initialized_at TIMESTAMPTZ;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('enterprise_cmdb_platform_setup_lock'));

  SELECT id INTO v_existing_owner
  FROM public.profiles
  WHERE global_role = 'platform_owner'
  LIMIT 1;

  SELECT initialized_at INTO v_initialized_at
  FROM public.platform_settings
  WHERE id = 'global';

  IF v_existing_owner IS NOT NULL OR v_initialized_at IS NOT NULL THEN
    RETURN QUERY SELECT false, 'already_initialized';
    RETURN;
  END IF;

  UPDATE public.profiles
  SET global_role = 'platform_owner',
      is_platform_admin = true,
      status = 'active'
  WHERE id = p_user_id;

  INSERT INTO public.platform_settings (id, initialized_at, initialized_by)
  VALUES ('global', now(), p_user_id)
  ON CONFLICT (id) DO UPDATE
    SET initialized_at = COALESCE(public.platform_settings.initialized_at, now()),
        initialized_by = COALESCE(public.platform_settings.initialized_by, p_user_id);

  RETURN QUERY SELECT true, 'initialized';
END;
$$;
