-- ============================================================================
-- Migration: 0024_enterprise_ai_governance.sql
-- Descrição: Etapa 17.5 — Governança, Monitoramento, Custos, Retenção e Alertas do Enterprise AI
-- ============================================================================

-- 1. Estender ai_usage_limits com políticas de provedores/modelos permitidos,
--    limites operacionais (requisições/dia, concorrência, contexto) e retenção.
ALTER TABLE public.ai_usage_limits
  ADD COLUMN IF NOT EXISTS allowed_providers TEXT[] DEFAULT ARRAY['gemini', 'openai']::TEXT[],
  ADD COLUMN IF NOT EXISTS allowed_models TEXT[] DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS max_requests_per_day INT CHECK (max_requests_per_day IS NULL OR max_requests_per_day >= 10),
  ADD COLUMN IF NOT EXISTS max_concurrent_operations INT NOT NULL DEFAULT 5 CHECK (max_concurrent_operations BETWEEN 1 AND 50),
  ADD COLUMN IF NOT EXISTS max_context_tokens INT NOT NULL DEFAULT 32768 CHECK (max_context_tokens BETWEEN 1024 AND 1048576),
  ADD COLUMN IF NOT EXISTS retention_days_conversations INT NOT NULL DEFAULT 180 CHECK (retention_days_conversations BETWEEN 7 AND 3650),
  ADD COLUMN IF NOT EXISTS retention_days_usage_records INT NOT NULL DEFAULT 365 CHECK (retention_days_usage_records BETWEEN 30 AND 3650);

-- 2. Tabela de Alertas de Governança do Enterprise AI
CREATE TABLE IF NOT EXISTS public.ai_governance_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL CHECK (
    alert_type IN (
      'quota_near_limit',
      'quota_reached',
      'unusual_usage_spike',
      'provider_unavailable',
      'consecutive_failures',
      'high_latency',
      'auth_error',
      'incomplete_config',
      'unauthorized_attempt'
    )
  ),
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  provider TEXT,
  model TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved')),
  acknowledged_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  acknowledged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_gov_alerts_org_created
  ON public.ai_governance_alerts (organization_id, status, created_at DESC);

ALTER TABLE public.ai_governance_alerts ENABLE ROW LEVEL SECURITY;
GRANT SELECT, UPDATE ON TABLE public.ai_governance_alerts TO authenticated;
GRANT ALL ON TABLE public.ai_governance_alerts TO service_role;

DROP POLICY IF EXISTS "ai_governance_alerts_select" ON public.ai_governance_alerts;
CREATE POLICY "ai_governance_alerts_select" ON public.ai_governance_alerts
  FOR SELECT USING (
    (organization_id IS NULL AND public.is_platform_admin())
    OR (organization_id IS NOT NULL AND public.is_organization_member(organization_id))
  );

DROP POLICY IF EXISTS "ai_governance_alerts_update" ON public.ai_governance_alerts;
CREATE POLICY "ai_governance_alerts_update" ON public.ai_governance_alerts
  FOR UPDATE USING (
    (organization_id IS NULL AND public.is_platform_admin())
    OR (organization_id IS NOT NULL AND public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  )
  WITH CHECK (
    (organization_id IS NULL AND public.is_platform_admin())
    OR (organization_id IS NOT NULL AND public.has_organization_role(organization_id, ARRAY['owner', 'admin']))
  );

-- 3. Feedback opcional dos usuários sobre respostas da IA (sem classificação automática falsa)
CREATE TABLE IF NOT EXISTS public.ai_message_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  message_id UUID NOT NULL REFERENCES public.ai_messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating TEXT NOT NULL CHECK (rating IN ('positive', 'negative')),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_ai_feedback_msg_user UNIQUE (message_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_ai_feedback_org_created
  ON public.ai_message_feedback (organization_id, created_at DESC);

ALTER TABLE public.ai_message_feedback ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ai_message_feedback TO authenticated;
GRANT ALL ON TABLE public.ai_message_feedback TO service_role;

DROP POLICY IF EXISTS "ai_message_feedback_select" ON public.ai_message_feedback;
CREATE POLICY "ai_message_feedback_select" ON public.ai_message_feedback
  FOR SELECT USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "ai_message_feedback_write" ON public.ai_message_feedback;
CREATE POLICY "ai_message_feedback_write" ON public.ai_message_feedback
  FOR ALL USING (
    public.is_organization_member(organization_id)
    AND user_id = auth.uid()
  )
  WITH CHECK (
    public.is_organization_member(organization_id)
    AND user_id = auth.uid()
  );

-- 4. Atualizar RPC reserve_ai_usage_quota para incluir concorrência e requisições/dia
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
  v_max_req_day INT;
  v_max_concurrent INT;
  v_max_context INT;
  v_block BOOLEAN;
  v_month_used BIGINT;
  v_day_used BIGINT;
  v_day_reqs INT;
  v_active_concurrent INT;
  v_user_day_used BIGINT;
  v_rec_id UUID;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(p_org_id::text));

  SELECT id INTO v_rec_id
  FROM public.ai_usage_records
  WHERE organization_id = p_org_id AND request_id = p_request_id;

  SELECT * INTO v_global_limit FROM public.ai_usage_limits WHERE organization_id IS NULL LIMIT 1;
  SELECT * INTO v_limit FROM public.ai_usage_limits WHERE organization_id = p_org_id LIMIT 1;

  v_monthly_limit := LEAST(
    COALESCE(v_limit.monthly_token_limit, v_global_limit.monthly_token_limit, 500000),
    COALESCE(v_global_limit.monthly_token_limit, 1000000)
  );
  v_daily_limit := CASE
    WHEN v_limit.daily_token_limit IS NOT NULL AND v_global_limit.daily_token_limit IS NOT NULL
      THEN LEAST(v_limit.daily_token_limit, v_global_limit.daily_token_limit)
    ELSE COALESCE(v_limit.daily_token_limit, v_global_limit.daily_token_limit)
  END;
  v_per_req_limit := LEAST(
    COALESCE(v_limit.per_request_token_limit, v_global_limit.per_request_token_limit, 8192),
    COALESCE(v_global_limit.per_request_token_limit, 32768)
  );
  v_per_user_daily := CASE
    WHEN v_limit.per_user_daily_token_limit IS NOT NULL AND v_global_limit.per_user_daily_token_limit IS NOT NULL
      THEN LEAST(v_limit.per_user_daily_token_limit, v_global_limit.per_user_daily_token_limit)
    ELSE COALESCE(v_limit.per_user_daily_token_limit, v_global_limit.per_user_daily_token_limit)
  END;
  v_max_req_day := CASE
    WHEN v_limit.max_requests_per_day IS NOT NULL AND v_global_limit.max_requests_per_day IS NOT NULL
      THEN LEAST(v_limit.max_requests_per_day, v_global_limit.max_requests_per_day)
    ELSE COALESCE(v_limit.max_requests_per_day, v_global_limit.max_requests_per_day)
  END;
  v_max_concurrent := LEAST(
    COALESCE(v_limit.max_concurrent_operations, v_global_limit.max_concurrent_operations, 5),
    COALESCE(v_global_limit.max_concurrent_operations, 10)
  );
  v_max_context := LEAST(
    COALESCE(v_limit.max_context_tokens, v_global_limit.max_context_tokens, 32768),
    COALESCE(v_global_limit.max_context_tokens, 1048576)
  );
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

  IF p_estimated_tokens > v_per_req_limit OR p_estimated_tokens > v_max_context THEN
    RETURN QUERY SELECT false, 'Limite de tokens/contexto por solicitação excedido.', NULL::UUID, v_month_used, v_monthly_limit;
    RETURN;
  END IF;

  SELECT COUNT(*)::INT INTO v_active_concurrent
  FROM public.ai_usage_records
  WHERE organization_id = p_org_id
    AND status = 'reserved'
    AND created_at >= now() - interval '5 minutes';

  IF v_active_concurrent >= v_max_concurrent THEN
    RETURN QUERY SELECT false, 'Limite de operações simultâneas em execução atingido. Aguarde a conclusão.', NULL::UUID, v_month_used, v_monthly_limit;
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

  IF v_block AND v_max_req_day IS NOT NULL THEN
    SELECT COUNT(*)::INT INTO v_day_reqs
    FROM public.ai_usage_records
    WHERE organization_id = p_org_id
      AND status IN ('reserved', 'completed')
      AND created_at >= date_trunc('day', now());

    IF v_day_reqs >= v_max_req_day THEN
      RETURN QUERY SELECT false, 'Limite diário de requisições de IA da organização atingido.', NULL::UUID, v_month_used, v_monthly_limit;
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

-- 5. Seed opcional de tarifas de referência (USD, marcadas claramente em source_note)
INSERT INTO public.ai_pricing_rates (
  provider, model_pattern, input_cost_per_1m_usd, output_cost_per_1m_usd, cache_cost_per_1m_usd, source_note
)
VALUES
  ('gemini', 'gemini-3.5-flash-lite', 0.075000, 0.300000, 0.018750, 'Tarifa de referência estimada em USD (não representa fatura oficial).'),
  ('gemini', 'gemini-3.5-flash', 0.150000, 0.600000, 0.037500, 'Tarifa de referência estimada em USD (não representa fatura oficial).'),
  ('openai', 'gpt-4o-mini', 0.150000, 0.600000, 0.075000, 'Tarifa de referência estimada em USD (não representa fatura oficial).')
ON CONFLICT (provider, model_pattern) DO NOTHING;
