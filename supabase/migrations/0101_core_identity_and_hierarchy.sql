-- ============================================================================
-- Migration: 0101_core_identity_and_hierarchy.sql
-- Descrição: Etapa 3/5 — Identidade, Platform Owner, Organizações, Filiais e
--            Vínculos Hierárquicos (OWNER -> ORGANIZAÇÃO -> FILIAL -> USUÁRIO)
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Função utilitária de updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2. Perfis Globais (identidade única por usuário do Supabase Auth)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  phone TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'invited', 'suspended', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_email ON public.profiles (lower(email));
CREATE INDEX idx_profiles_status ON public.profiles (status);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Trigger para criar/sincronizar profile automaticamente ao criar usuário em auth.users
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
    NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), ''),
    'active'
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name);
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_created();

-- 3. Platform Owners (Identidade exclusiva de plataforma, independente de organizações)
CREATE TABLE public.platform_owners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE RESTRICT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  notes TEXT,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Garante apenas 1 Platform Owner ativo na plataforma
CREATE UNIQUE INDEX uq_single_active_platform_owner
  ON public.platform_owners ((true))
  WHERE is_active = true;

CREATE TRIGGER trg_platform_owners_updated_at
  BEFORE UPDATE ON public.platform_owners
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Proteção contra criação/alteração/exclusão de Platform Owner por usuários comuns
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
  IF v_jwt_role NOT IN ('service_role', 'supabase_admin', '') THEN
    RAISE EXCEPTION 'Operação não autorizada: apenas o sistema pode gerenciar o Platform Owner.'
      USING ERRCODE = '42501';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Não é permitido excluir o registro do Platform Owner.'
      USING ERRCODE = '42501';
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.is_active = true AND NEW.is_active = false THEN
    RAISE EXCEPTION 'Não é permitido desativar o único Platform Owner ativo.'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_platform_owner_changes
  BEFORE INSERT OR UPDATE OR DELETE ON public.platform_owners
  FOR EACH ROW EXECUTE FUNCTION public.protect_platform_owner_changes();

-- 4. Configurações Globais da Plataforma (Singleton 'global')
CREATE TABLE public.platform_settings (
  id TEXT PRIMARY KEY DEFAULT 'global' CHECK (id = 'global'),
  platform_display_name TEXT NOT NULL DEFAULT 'Enterprise CMDB',
  default_language TEXT NOT NULL DEFAULT 'pt-BR',
  default_date_format TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
  default_time_format TEXT NOT NULL DEFAULT '24h' CHECK (default_time_format IN ('24h', '12h')),
  default_timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  presentation_preferences JSONB NOT NULL DEFAULT '{"compactTables": false, "showBreadcrumbs": true}'::jsonb,
  operational_settings JSONB NOT NULL DEFAULT '{"enforceSessionTimeoutMinutes": 480}'::jsonb,
  initialized_at TIMESTAMPTZ,
  initialized_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_platform_settings_updated_at
  BEFORE UPDATE ON public.platform_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Organizações (Empresas cadastradas pelo Owner)
CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  legal_name TEXT,
  tax_id TEXT,
  email TEXT,
  phone TEXT,
  website TEXT,
  logo_url TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  country TEXT DEFAULT 'Brasil',
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended', 'deleted')),
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_organizations_slug_format
    CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

CREATE INDEX idx_organizations_status ON public.organizations (status);

CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. Configurações por Organização
CREATE TABLE public.organization_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL UNIQUE REFERENCES public.organizations(id) ON DELETE CASCADE,
  display_name TEXT,
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  language TEXT NOT NULL DEFAULT 'pt-BR',
  date_format TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
  time_format TEXT NOT NULL DEFAULT '24h' CHECK (time_format IN ('24h', '12h')),
  logo_url TEXT,
  primary_color TEXT NOT NULL DEFAULT '#2196F3',
  secondary_color TEXT NOT NULL DEFAULT '#64B5F6',
  presentation_preferences JSONB NOT NULL DEFAULT '{"showOrgBadge": true, "compactDensity": false}'::jsonb,
  operational_params JSONB NOT NULL DEFAULT '{"autoAssignAgentCis": false, "requireApprovalForChanges": true}'::jsonb,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_organization_settings_updated_at
  BEFORE UPDATE ON public.organization_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Membros Administrativos da Organização (Nível 3 — sem filial)
CREATE TABLE public.organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'invited', 'suspended')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  invited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_organization_members_org_user UNIQUE (organization_id, user_id)
);

CREATE INDEX idx_org_members_org ON public.organization_members (organization_id, status);
CREATE INDEX idx_org_members_user ON public.organization_members (user_id, status);

CREATE TRIGGER trg_organization_members_updated_at
  BEFORE UPDATE ON public.organization_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. Filiais (Nível 4 — vinculadas a uma Organização)
CREATE TABLE public.branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT,
  slug TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  country TEXT DEFAULT 'Brasil',
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended', 'deleted')),
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_branches_org_slug UNIQUE (organization_id, slug),
  -- Chave composta usada para garantir integridade referencial org <-> filial
  CONSTRAINT uq_branches_id_org UNIQUE (id, organization_id),
  CONSTRAINT chk_branches_slug_format
    CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

CREATE INDEX idx_branches_org_status ON public.branches (organization_id, status);

CREATE TRIGGER trg_branches_updated_at
  BEFORE UPDATE ON public.branches
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. Membros das Filiais (Nível 5 — vínculo estrito à organização + filial)
CREATE TABLE public.branch_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  branch_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'invited', 'suspended')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  invited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_branch_members_branch_user UNIQUE (branch_id, user_id),
  -- Impede vincular um usuário a uma filial de outra organização
  CONSTRAINT fk_branch_members_branch_org
    FOREIGN KEY (branch_id, organization_id)
    REFERENCES public.branches(id, organization_id)
    ON DELETE CASCADE
);

CREATE INDEX idx_branch_members_branch ON public.branch_members (branch_id, status);
CREATE INDEX idx_branch_members_org ON public.branch_members (organization_id, status);
CREATE INDEX idx_branch_members_user ON public.branch_members (user_id, status);

CREATE TRIGGER trg_branch_members_updated_at
  BEFORE UPDATE ON public.branch_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. Departamentos por Filial
CREATE TABLE public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  branch_id UUID NOT NULL,
  name TEXT NOT NULL,
  code TEXT,
  description TEXT,
  manager_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_departments_branch_name UNIQUE (branch_id, name),
  CONSTRAINT fk_departments_branch_org
    FOREIGN KEY (branch_id, organization_id)
    REFERENCES public.branches(id, organization_id)
    ON DELETE CASCADE
);

CREATE INDEX idx_departments_branch ON public.departments (branch_id, status);

CREATE TRIGGER trg_departments_updated_at
  BEFORE UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 11. Preservação automática do Platform Owner existente (Tiago Barreto)
DO $$
DECLARE
  v_owner_id UUID := '711027f1-83f6-45ad-92fe-8436b367f114';
  v_owner_email TEXT;
  v_owner_name TEXT;
BEGIN
  SELECT id, email, COALESCE(NULLIF(trim(raw_user_meta_data ->> 'full_name'), ''), 'Tiago Barreto')
    INTO v_owner_id, v_owner_email, v_owner_name
    FROM auth.users
   WHERE id = v_owner_id
      OR lower(email) = 't.pereira160327@gmail.com'
   LIMIT 1;

  IF v_owner_id IS NOT NULL THEN
    INSERT INTO public.profiles (id, email, full_name, status)
    VALUES (v_owner_id, v_owner_email, v_owner_name, 'active')
    ON CONFLICT (id) DO UPDATE
      SET email = EXCLUDED.email,
          full_name = COALESCE(public.profiles.full_name, EXCLUDED.full_name),
          status = 'active';

    INSERT INTO public.platform_owners (user_id, is_active, notes)
    VALUES (v_owner_id, true, 'Proprietário original preservado durante reestruturação')
    ON CONFLICT (user_id) DO UPDATE
      SET is_active = true;

    INSERT INTO public.platform_settings (id, initialized_at, initialized_by)
    VALUES ('global', now(), v_owner_id)
    ON CONFLICT (id) DO UPDATE
      SET initialized_at = COALESCE(public.platform_settings.initialized_at, now()),
          initialized_by = COALESCE(public.platform_settings.initialized_by, v_owner_id);
  ELSE
    INSERT INTO public.platform_settings (id) VALUES ('global') ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;

COMMIT;
