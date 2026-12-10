-- ============================================================================
-- Migration: 0003_indexes_and_triggers.sql
-- Descrição: Índices de performance e triggers automáticos de updated_at
-- ============================================================================

-- Função genérica para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Triggers de updated_at
CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_organization_members_updated_at
  BEFORE UPDATE ON public.organization_members
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_organization_settings_updated_at
  BEFORE UPDATE ON public.organization_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Índices
-- ----------------------------------------------------------------------------

-- organizations (slug já possui índice UNIQUE)
CREATE INDEX IF NOT EXISTS idx_organizations_status
  ON public.organizations (status);
CREATE INDEX IF NOT EXISTS idx_organizations_created_at
  ON public.organizations (created_at DESC);

-- profiles
CREATE INDEX IF NOT EXISTS idx_profiles_status
  ON public.profiles (status);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at
  ON public.profiles (created_at DESC);

-- organization_members
CREATE INDEX IF NOT EXISTS idx_org_members_organization_id
  ON public.organization_members (organization_id);
CREATE INDEX IF NOT EXISTS idx_org_members_user_id
  ON public.organization_members (user_id);
CREATE INDEX IF NOT EXISTS idx_org_members_org_user_status
  ON public.organization_members (organization_id, user_id, status);
CREATE INDEX IF NOT EXISTS idx_org_members_created_at
  ON public.organization_members (created_at DESC);

-- organization_settings (organization_id já possui índice UNIQUE)
CREATE INDEX IF NOT EXISTS idx_org_settings_created_at
  ON public.organization_settings (created_at DESC);

-- audit_logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_organization_id
  ON public.audit_logs (organization_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id
  ON public.audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
  ON public.audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_org_created_at
  ON public.audit_logs (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_org_entity
  ON public.audit_logs (organization_id, entity_type, entity_id);
