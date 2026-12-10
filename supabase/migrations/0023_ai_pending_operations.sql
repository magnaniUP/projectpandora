-- ============================================================================
-- Migration: 0023_ai_pending_operations.sql
-- Descrição: Etapa 17.2 — Execução de Operações com Confirmação Explícita
--   1. ai_pending_operations (prévia, hash SHA-256 do payload, validade, status)
--   2. claim_ai_pending_operation (lock atômico de uso único e validação de hash/TTL)
--   3. Políticas RLS multi-tenant e por usuário
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.ai_pending_operations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  conversation_id UUID REFERENCES public.ai_conversations(id) ON DELETE SET NULL,
  module TEXT NOT NULL,
  operation_type TEXT NOT NULL,
  operation_label TEXT NOT NULL,
  target_record_id UUID,
  target_record_label TEXT,
  current_values JSONB,
  proposed_payload JSONB NOT NULL,
  payload_hash TEXT NOT NULL,
  preview_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending_confirmation'
    CHECK (status IN (
      'pending_confirmation',
      'confirmed',
      'cancelled',
      'expired',
      'executing',
      'completed',
      'failed'
    )),
  expires_at TIMESTAMPTZ NOT NULL,
  confirmed_at TIMESTAMPTZ,
  executed_at TIMESTAMPTZ,
  result_record_id UUID,
  result_href TEXT,
  result_message TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.claim_ai_pending_operation(
  p_op_id UUID,
  p_org_id UUID,
  p_user_id UUID,
  p_expected_hash TEXT
)
RETURNS TABLE (
  claimed BOOLEAN,
  reason TEXT,
  module TEXT,
  operation_type TEXT,
  target_record_id UUID,
  proposed_payload JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_op RECORD;
BEGIN
  SELECT * INTO v_op
  FROM public.ai_pending_operations
  WHERE id = p_op_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'Operação pendente não encontrada.', NULL::TEXT, NULL::TEXT, NULL::UUID, NULL::JSONB;
    RETURN;
  END IF;

  IF v_op.organization_id <> p_org_id OR v_op.user_id <> p_user_id THEN
    RETURN QUERY SELECT false, 'Operação pertence a outro usuário ou organização.', NULL::TEXT, NULL::TEXT, NULL::UUID, NULL::JSONB;
    RETURN;
  END IF;

  IF v_op.status <> 'pending_confirmation' THEN
    RETURN QUERY SELECT false, format('Operação não pode ser confirmada (status atual: %s).', v_op.status), NULL::TEXT, NULL::TEXT, NULL::UUID, NULL::JSONB;
    RETURN;
  END IF;

  IF v_op.expires_at <= now() THEN
    UPDATE public.ai_pending_operations
    SET status = 'expired'
    WHERE id = p_op_id;
    RETURN QUERY SELECT false, 'Prazo de confirmação expirado. Solicite uma nova prévia.', NULL::TEXT, NULL::TEXT, NULL::UUID, NULL::JSONB;
    RETURN;
  END IF;

  IF v_op.payload_hash <> p_expected_hash THEN
    RETURN QUERY SELECT false, 'Payload divergente da prévia apresentada. Gere uma nova confirmação.', NULL::TEXT, NULL::TEXT, NULL::UUID, NULL::JSONB;
    RETURN;
  END IF;

  UPDATE public.ai_pending_operations
  SET status = 'executing',
      confirmed_at = now()
  WHERE id = p_op_id;

  RETURN QUERY SELECT true, 'claimed', v_op.module, v_op.operation_type, v_op.target_record_id, v_op.proposed_payload;
END;
$$;

DROP TRIGGER IF EXISTS trg_ai_pending_operations_updated_at ON public.ai_pending_operations;
CREATE TRIGGER trg_ai_pending_operations_updated_at
  BEFORE UPDATE ON public.ai_pending_operations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_ai_pending_ops_org_user
  ON public.ai_pending_operations(organization_id, user_id, created_at DESC);

ALTER TABLE public.ai_pending_operations ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON TABLE public.ai_pending_operations TO authenticated;
GRANT ALL ON TABLE public.ai_pending_operations TO service_role;

DROP POLICY IF EXISTS "ai_pending_ops_owner_select" ON public.ai_pending_operations;
CREATE POLICY "ai_pending_ops_owner_select" ON public.ai_pending_operations
  FOR SELECT USING (
    user_id = auth.uid()
    AND public.is_organization_member(organization_id)
  );

DROP POLICY IF EXISTS "ai_pending_ops_owner_insert" ON public.ai_pending_operations;
CREATE POLICY "ai_pending_ops_owner_insert" ON public.ai_pending_operations
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND public.is_organization_member(organization_id)
  );

DROP POLICY IF EXISTS "ai_pending_ops_owner_update" ON public.ai_pending_operations;
CREATE POLICY "ai_pending_ops_owner_update" ON public.ai_pending_operations
  FOR UPDATE USING (
    user_id = auth.uid()
    AND public.is_organization_member(organization_id)
  )
  WITH CHECK (
    user_id = auth.uid()
    AND public.is_organization_member(organization_id)
  );
