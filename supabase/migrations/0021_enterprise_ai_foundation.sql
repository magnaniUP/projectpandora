-- ============================================================================
-- Migration: 0021_enterprise_ai_foundation.sql
-- Descrição: Etapa 17 — Enterprise AI Assistant (Fundação, Provedores, Limites e Multi-Tenant)
--   1. ai_provider_settings (configuração global e override por organização)
--   2. ai_provider_credentials (credenciais cifradas AES-256-GCM no servidor)
--   3. ai_provider_health (status real de conectividade e latência)
--   4. ai_pricing_rates (tabela configurável de preços por provedor/modelo)
--   5. ai_usage_limits (limites globais e por organização)
--   6. ai_usage_records (contabilização idempotente e sem cobrança duplicada)
--   7. ai_authorized_users (autorização explícita de técnicos/usuários)
--   8. reserve_ai_usage_quota (controle atômico de concorrência com advisory lock)
-- ============================================================================

-- 1. Configurações de Provedores
CREATE TABLE IF NOT EXISTS public.ai_provider_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('gemini', 'openai')),
  model TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT false,
  is_default BOOLEAN NOT NULL DEFAULT false,
  preferences JSONB NOT NULL DEFAULT '{"temperature": 0.2, "maxOutputTokens": 2048}'::jsonb,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_provider_global
  ON public.ai_provider_settings (provider)
  WHERE organization_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_provider_org
  ON public.ai_provider_settings (organization_id, provider)
  WHERE organization_id IS NOT NULL;

-- 2. Credenciais Cifradas (acesso exclusivo via service_role / servidor)
CREATE TABLE IF NOT EXISTS public.ai_provider_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('gemini', 'openai')),
  key_prefix TEXT NOT NULL,
  encrypted_api_key TEXT NOT NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_cred_global
  ON public.ai_provider_credentials (provider)
  WHERE organization_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_cred_org
  ON public.ai_provider_credentials (organization_id, provider)
  WHERE organization_id IS NOT NULL;

-- 3. Saúde / Conectividade dos Provedores
CREATE TABLE IF NOT EXISTS public.ai_provider_health (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('gemini', 'openai')),
  model TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('connected', 'unavailable', 'unconfigured', 'disabled', 'error')),
  latency_ms INT,
  last_checked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_error TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_health_global
  ON public.ai_provider_health (provider)
  WHERE organization_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_health_org
  ON public.ai_provider_health (organization_id, provider)
  WHERE organization_id IS NOT NULL;

-- 4. Tabela Configurável de Preços (sem valores inventados por padrão)
CREATE TABLE IF NOT EXISTS public.ai_pricing_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL CHECK (provider IN ('gemini', 'openai')),
  model_pattern TEXT NOT NULL,
  input_cost_per_1m_usd NUMERIC(12, 6),
  output_cost_per_1m_usd NUMERIC(12, 6),
  cache_cost_per_1m_usd NUMERIC(12, 6),
  source_note TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_ai_pricing_provider_model UNIQUE (provider, model_pattern)
);

-- 5. Limites de Consumo (global quando organization_id IS NULL)
CREATE TABLE IF NOT EXISTS public.ai_usage_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  monthly_token_limit BIGINT NOT NULL DEFAULT 500000 CHECK (monthly_token_limit >= 1000),
  daily_token_limit BIGINT CHECK (daily_token_limit IS NULL OR daily_token_limit >= 500),
  per_request_token_limit INT NOT NULL DEFAULT 8192 CHECK (per_request_token_limit >= 256),
  per_user_daily_token_limit BIGINT CHECK (per_user_daily_token_limit IS NULL OR per_user_daily_token_limit >= 500),
  alert_threshold_percent INT NOT NULL DEFAULT 80 CHECK (alert_threshold_percent BETWEEN 10 AND 100),
  block_on_limit BOOLEAN NOT NULL DEFAULT true,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_limits_global
  ON public.ai_usage_limits ((true))
  WHERE organization_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_limits_org
  ON public.ai_usage_limits (organization_id)
  WHERE organization_id IS NOT NULL;

INSERT INTO public.ai_usage_limits (organization_id, monthly_token_limit, per_request_token_limit)
SELECT NULL, 1000000, 8192
WHERE NOT EXISTS (SELECT 1 FROM public.ai_usage_limits WHERE organization_id IS NULL);

-- 6. Registros de Consumo por Organização (idempotente por request_id)
CREATE TABLE IF NOT EXISTS public.ai_usage_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  request_id TEXT NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('gemini', 'openai')),
  model TEXT NOT NULL,
  operation_type TEXT NOT NULL,
  input_tokens INT NOT NULL DEFAULT 0,
  output_tokens INT NOT NULL DEFAULT 0,
  cached_tokens INT NOT NULL DEFAULT 0,
  total_tokens INT NOT NULL DEFAULT 0,
  token_accounting_source TEXT NOT NULL DEFAULT 'provider_reported'
    CHECK (token_accounting_source IN ('provider_reported', 'internal_estimate')),
  estimated_cost_usd NUMERIC(12, 6),
  status TEXT NOT NULL DEFAULT 'reserved'
    CHECK (status IN ('reserved', 'completed', 'failed', 'blocked')),
  latency_ms INT,
  error_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_ai_usage_org_request UNIQUE (organization_id, request_id)
);

-- 7. Usuários Expressamente Autorizados por Organização (ex.: Técnicos)
CREATE TABLE IF NOT EXISTS public.ai_authorized_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  can_use_assistant BOOLEAN NOT NULL DEFAULT true,
  can_confirm_operations BOOLEAN NOT NULL DEFAULT false,
  granted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_ai_auth_org_user UNIQUE (organization_id, user_id)
);

-- 8. Controle Atômico de Concorrência para Reserva de Cota
CREATE OR REPLACE FUNCTION public.reserve_ai_usage_quota(
  p_org_id UUID,
  p_user_id UUID,
  p_request_id TEXT,
  p_provider TEXT,
  p_model TEXT,
  p_operation_type TEXT,
  p_estimated_tokens INT
)
RETURNS TABLE (
  allowed BOOLEAN,
  reason TEXT,
  record_id UUID,
  monthly_used BIGINT,
  monthly_limit BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limit RECORD;
  v_global_limit RECORD;
  v_monthly_limit BIGINT;
  v_daily_limit BIGINT;
  v_per_req_limit INT;
  v_per_user_daily BIGINT;
  v_block BOOLEAN;
  v_month_used BIGINT;
  v_day_used BIGINT;
  v_user_day_used BIGINT;
  v_rec_id UUID;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(p_org_id::text));

  -- Idempotência: se request_id já existe, retorna sem duplicar
  SELECT id INTO v_rec_id
  FROM public.ai_usage_records
  WHERE organization_id = p_org_id AND request_id = p_request_id;

  SELECT * INTO v_global_limit FROM public.ai_usage_limits WHERE organization_id IS NULL LIMIT 1;
  SELECT * INTO v_limit FROM public.ai_usage_limits WHERE organization_id = p_org_id LIMIT 1;

  v_monthly_limit := LEAST(
    COALESCE(v_limit.monthly_token_limit, v_global_limit.monthly_token_limit, 500000),
    COALESCE(v_global_limit.monthly_token_limit, 1000000)
  );
  v_daily_limit := COALESCE(v_limit.daily_token_limit, v_global_limit.daily_token_limit);
  v_per_req_limit := COALESCE(v_limit.per_request_token_limit, v_global_limit.per_request_token_limit, 8192);
  v_per_user_daily := COALESCE(v_limit.per_user_daily_token_limit, v_global_limit.per_user_daily_token_limit);
  v_block := COALESCE(v_limit.block_on_limit, v_global_limit.block_on_limit, true);

  SELECT COALESCE(SUM(total_tokens), 0) INTO v_month_used
  FROM public.ai_usage_records
  WHERE organization_id = p_org_id
    AND status IN ('reserved', 'completed')
    AND created_at >= date_trunc('month', now());

  IF v_rec_id IS NOT NULL THEN
    RETURN QUERY SELECT true, 'idempotent_existing', v_rec_id, v_month_used, v_monthly_limit;
    RETURN;
  END IF;

  IF p_estimated_tokens > v_per_req_limit THEN
    RETURN QUERY SELECT false, 'Limite de tokens por solicitação excedido.', NULL::UUID, v_month_used, v_monthly_limit;
    RETURN;
  END IF;

  IF v_block AND (v_month_used + p_estimated_tokens) > v_monthly_limit THEN
    RETURN QUERY SELECT false, 'Limite mensal de tokens da organização atingido.', NULL::UUID, v_month_used, v_monthly_limit;
    RETURN;
  END IF;

  IF v_block AND v_daily_limit IS NOT NULL THEN
    SELECT COALESCE(SUM(total_tokens), 0) INTO v_day_used
    FROM public.ai_usage_records
    WHERE organization_id = p_org_id
      AND status IN ('reserved', 'completed')
      AND created_at >= date_trunc('day', now());

    IF (v_day_used + p_estimated_tokens) > v_daily_limit THEN
      RETURN QUERY SELECT false, 'Limite diário de tokens da organização atingido.', NULL::UUID, v_month_used, v_monthly_limit;
      RETURN;
    END IF;
  END IF;

  IF v_block AND v_per_user_daily IS NOT NULL AND p_user_id IS NOT NULL THEN
    SELECT COALESCE(SUM(total_tokens), 0) INTO v_user_day_used
    FROM public.ai_usage_records
    WHERE organization_id = p_org_id
      AND user_id = p_user_id
      AND status IN ('reserved', 'completed')
      AND created_at >= date_trunc('day', now());

    IF (v_user_day_used + p_estimated_tokens) > v_per_user_daily THEN
      RETURN QUERY SELECT false, 'Limite diário de tokens do usuário atingido.', NULL::UUID, v_month_used, v_monthly_limit;
      RETURN;
    END IF;
  END IF;

  INSERT INTO public.ai_usage_records (
    organization_id, user_id, request_id, provider, model, operation_type, total_tokens, token_accounting_source, status
  )
  VALUES (
    p_org_id, p_user_id, p_request_id, p_provider, p_model, p_operation_type, GREATEST(0, p_estimated_tokens), 'internal_estimate', 'reserved'
  )
  RETURNING id INTO v_rec_id;

  RETURN QUERY SELECT true, 'reserved', v_rec_id, (v_month_used + p_estimated_tokens), v_monthly_limit;
END;
$$;

-- Triggers updated_at
DROP TRIGGER IF EXISTS trg_ai_provider_settings_updated_at ON public.ai_provider_settings;
CREATE TRIGGER trg_ai_provider_settings_updated_at
  BEFORE UPDATE ON public.ai_provider_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_ai_provider_credentials_updated_at ON public.ai_provider_credentials;
CREATE TRIGGER trg_ai_provider_credentials_updated_at
  BEFORE UPDATE ON public.ai_provider_credentials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_ai_usage_limits_updated_at ON public.ai_usage_limits;
CREATE TRIGGER trg_ai_usage_limits_updated_at
  BEFORE UPDATE ON public.ai_usage_limits
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_ai_authorized_users_updated_at ON public.ai_authorized_users;
CREATE TRIGGER trg_ai_authorized_users_updated_at
  BEFORE UPDATE ON public.ai_authorized_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Índices
CREATE INDEX IF NOT EXISTS idx_ai_usage_records_org_created ON public.ai_usage_records(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_records_user_created ON public.ai_usage_records(organization_id, user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_authorized_users_org ON public.ai_authorized_users(organization_id, user_id);

-- RLS
ALTER TABLE public.ai_provider_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_provider_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_provider_health ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_pricing_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_authorized_users ENABLE ROW LEVEL SECURITY;

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ai_provider_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ai_provider_health TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ai_pricing_rates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ai_usage_limits TO authenticated;
GRANT SELECT ON TABLE public.ai_usage_records TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ai_authorized_users TO authenticated;
-- ai_provider_credentials: SEM GRANT direto para authenticated (acesso exclusivo via service_role no servidor)

GRANT ALL ON TABLE public.ai_provider_settings TO service_role;
GRANT ALL ON TABLE public.ai_provider_credentials TO service_role;
GRANT ALL ON TABLE public.ai_provider_health TO service_role;
GRANT ALL ON TABLE public.ai_pricing_rates TO service_role;
GRANT ALL ON TABLE public.ai_usage_limits TO service_role;
GRANT ALL ON TABLE public.ai_usage_records TO service_role;
GRANT ALL ON TABLE public.ai_authorized_users TO service_role;

-- Policies
DROP POLICY IF EXISTS "ai_provider_settings_select" ON public.ai_provider_settings;
CREATE POLICY "ai_provider_settings_select" ON public.ai_provider_settings
  FOR SELECT USING (
    (organization_id IS NULL AND auth.uid() IS NOT NULL)
    OR (organization_id IS NOT NULL AND public.is_organization_member(organization_id))
  );

DROP POLICY IF EXISTS "ai_provider_settings_write" ON public.ai_provider_settings;
CREATE POLICY "ai_provider_settings_write" ON public.ai_provider_settings
  FOR ALL USING (
    (organization_id IS NULL AND public.is_platform_admin())
    OR (organization_id IS NOT NULL AND public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  )
  WITH CHECK (
    (organization_id IS NULL AND public.is_platform_admin())
    OR (organization_id IS NOT NULL AND public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  );

-- ai_provider_credentials: nenhuma policy aberta para authenticated (apenas service_role)
DROP POLICY IF EXISTS "ai_provider_credentials_deny_all" ON public.ai_provider_credentials;
CREATE POLICY "ai_provider_credentials_deny_all" ON public.ai_provider_credentials
  FOR ALL USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "ai_provider_health_select" ON public.ai_provider_health;
CREATE POLICY "ai_provider_health_select" ON public.ai_provider_health
  FOR SELECT USING (
    (organization_id IS NULL AND auth.uid() IS NOT NULL)
    OR (organization_id IS NOT NULL AND public.is_organization_member(organization_id))
  );

DROP POLICY IF EXISTS "ai_pricing_rates_select" ON public.ai_pricing_rates;
CREATE POLICY "ai_pricing_rates_select" ON public.ai_pricing_rates
  FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "ai_pricing_rates_write" ON public.ai_pricing_rates;
CREATE POLICY "ai_pricing_rates_write" ON public.ai_pricing_rates
  FOR ALL USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS "ai_usage_limits_select" ON public.ai_usage_limits;
CREATE POLICY "ai_usage_limits_select" ON public.ai_usage_limits
  FOR SELECT USING (
    (organization_id IS NULL AND auth.uid() IS NOT NULL)
    OR (organization_id IS NOT NULL AND public.is_organization_member(organization_id))
  );

DROP POLICY IF EXISTS "ai_usage_limits_write" ON public.ai_usage_limits;
CREATE POLICY "ai_usage_limits_write" ON public.ai_usage_limits
  FOR ALL USING (
    (organization_id IS NULL AND public.is_platform_admin())
    OR (organization_id IS NOT NULL AND public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  )
  WITH CHECK (
    (organization_id IS NULL AND public.is_platform_admin())
    OR (organization_id IS NOT NULL AND public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  );

DROP POLICY IF EXISTS "ai_usage_records_select" ON public.ai_usage_records;
CREATE POLICY "ai_usage_records_select" ON public.ai_usage_records
  FOR SELECT USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "ai_authorized_users_select" ON public.ai_authorized_users;
CREATE POLICY "ai_authorized_users_select" ON public.ai_authorized_users
  FOR SELECT USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "ai_authorized_users_write" ON public.ai_authorized_users;
CREATE POLICY "ai_authorized_users_write" ON public.ai_authorized_users
  FOR ALL USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin']));
