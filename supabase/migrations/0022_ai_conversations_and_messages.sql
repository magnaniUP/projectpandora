-- ============================================================================
-- Migration: 0022_ai_conversations_and_messages.sql
-- Descrição: Persistência de conversas e mensagens do Assistente de IA (Modo Somente Leitura)
--   1. ai_conversations (por organização e usuário responsável)
--   2. ai_messages (mensagens user/assistant, provedor, modelo, tokens)
--   3. Políticas RLS multi-tenant e por usuário
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Nova conversa',
  provider TEXT CHECK (provider IN ('gemini', 'openai')),
  model TEXT,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  provider TEXT CHECK (provider IN ('gemini', 'openai')),
  model TEXT,
  input_tokens INT NOT NULL DEFAULT 0,
  output_tokens INT NOT NULL DEFAULT 0,
  total_tokens INT NOT NULL DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Garantir integridade multi-tenant entre ai_messages e ai_conversations
CREATE OR REPLACE FUNCTION public.enforce_ai_message_same_org()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_org UUID;
  v_user UUID;
BEGIN
  SELECT organization_id, user_id
  INTO v_org, v_user
  FROM public.ai_conversations
  WHERE id = NEW.conversation_id;

  IF v_org IS NULL OR v_org <> NEW.organization_id THEN
    RAISE EXCEPTION 'Conversa pertence a outra organização.';
  END IF;
  IF v_user IS NULL OR v_user <> NEW.user_id THEN
    RAISE EXCEPTION 'Conversa pertence a outro usuário.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ai_message_same_org ON public.ai_messages;
CREATE TRIGGER trg_ai_message_same_org
  BEFORE INSERT ON public.ai_messages
  FOR EACH ROW EXECUTE FUNCTION public.enforce_ai_message_same_org();

DROP TRIGGER IF EXISTS trg_ai_conversations_updated_at ON public.ai_conversations;
CREATE TRIGGER trg_ai_conversations_updated_at
  BEFORE UPDATE ON public.ai_conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Índices
CREATE INDEX IF NOT EXISTS idx_ai_conversations_org_user
  ON public.ai_conversations(organization_id, user_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_messages_conv_created
  ON public.ai_messages(conversation_id, created_at ASC);

-- RLS
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ai_conversations TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.ai_messages TO authenticated;

GRANT ALL ON TABLE public.ai_conversations TO service_role;
GRANT ALL ON TABLE public.ai_messages TO service_role;

DROP POLICY IF EXISTS "ai_conversations_owner_select" ON public.ai_conversations;
CREATE POLICY "ai_conversations_owner_select" ON public.ai_conversations
  FOR SELECT USING (
    user_id = auth.uid()
    AND public.is_organization_member(organization_id)
  );

DROP POLICY IF EXISTS "ai_conversations_owner_insert" ON public.ai_conversations;
CREATE POLICY "ai_conversations_owner_insert" ON public.ai_conversations
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND public.is_organization_member(organization_id)
  );

DROP POLICY IF EXISTS "ai_conversations_owner_update" ON public.ai_conversations;
CREATE POLICY "ai_conversations_owner_update" ON public.ai_conversations
  FOR UPDATE USING (
    user_id = auth.uid()
    AND public.is_organization_member(organization_id)
  )
  WITH CHECK (
    user_id = auth.uid()
    AND public.is_organization_member(organization_id)
  );

DROP POLICY IF EXISTS "ai_conversations_owner_delete" ON public.ai_conversations;
CREATE POLICY "ai_conversations_owner_delete" ON public.ai_conversations
  FOR DELETE USING (
    user_id = auth.uid()
    AND public.is_organization_member(organization_id)
  );

DROP POLICY IF EXISTS "ai_messages_owner_select" ON public.ai_messages;
CREATE POLICY "ai_messages_owner_select" ON public.ai_messages
  FOR SELECT USING (
    user_id = auth.uid()
    AND public.is_organization_member(organization_id)
  );

DROP POLICY IF EXISTS "ai_messages_owner_insert" ON public.ai_messages;
CREATE POLICY "ai_messages_owner_insert" ON public.ai_messages
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND public.is_organization_member(organization_id)
  );

DROP POLICY IF EXISTS "ai_messages_owner_delete" ON public.ai_messages;
CREATE POLICY "ai_messages_owner_delete" ON public.ai_messages
  FOR DELETE USING (
    user_id = auth.uid()
    AND public.is_organization_member(organization_id)
  );
