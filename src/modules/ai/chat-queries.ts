import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AiProviderId } from "@/lib/ai/types";
import { resolveProviderCredential } from "./service";

export interface AiConversationDto {
  id: string;
  title: string;
  provider: AiProviderId | null;
  model: string | null;
  lastMessageAt: string;
  createdAt: string;
}

export interface AiMessageDto {
  id: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  provider: AiProviderId | null;
  model: string | null;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  errorMessage: string | null;
  createdAt: string;
}

export async function listUserConversations(
  organizationId: string,
  userId: string
): Promise<AiConversationDto[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("ai_conversations")
    .select("id, title, provider, model, last_message_at, created_at")
    .eq("organization_id", organizationId)
    .eq("user_id", userId)
    .order("last_message_at", { ascending: false })
    .limit(50);

  return (data ?? []).map((c) => ({
    id: c.id,
    title: c.title,
    provider: c.provider,
    model: c.model,
    lastMessageAt: c.last_message_at,
    createdAt: c.created_at,
  }));
}

export async function listConversationMessages(
  organizationId: string,
  userId: string,
  conversationId: string
): Promise<AiMessageDto[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("ai_messages")
    .select(
      "id, conversation_id, role, content, provider, model, input_tokens, output_tokens, total_tokens, error_message, created_at"
    )
    .eq("organization_id", organizationId)
    .eq("user_id", userId)
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(100);

  return (data ?? []).map((m) => ({
    id: m.id,
    conversationId: m.conversation_id,
    role: m.role,
    content: m.content,
    provider: m.provider,
    model: m.model,
    inputTokens: m.input_tokens,
    outputTokens: m.output_tokens,
    totalTokens: m.total_tokens,
    errorMessage: m.error_message,
    createdAt: m.created_at,
  }));
}

export async function resolveActiveProviderForChat(
  organizationId: string
): Promise<{ provider: AiProviderId; model: string; apiKey: string } | null> {
  const supabase = await createSupabaseServerClient();
  const [{ data: settings }, { data: limits }] = await Promise.all([
    supabase
      .from("ai_provider_settings")
      .select("organization_id, provider, model, is_active, is_default")
      .or(`organization_id.is.null,organization_id.eq.${organizationId}`),
    supabase
      .from("ai_usage_limits")
      .select("organization_id, allowed_providers, allowed_models")
      .or(`organization_id.is.null,organization_id.eq.${organizationId}`),
  ]);

  const globalLimit = (limits ?? []).find((l) => l.organization_id === null);
  const orgLimit = (limits ?? []).find((l) => l.organization_id === organizationId);

  const isProviderAllowed = (p: string) => {
    const gAllowed = globalLimit?.allowed_providers;
    if (Array.isArray(gAllowed) && gAllowed.length > 0 && !gAllowed.includes(p)) {
      return false;
    }
    const oAllowed = orgLimit?.allowed_providers;
    if (Array.isArray(oAllowed) && oAllowed.length > 0 && !oAllowed.includes(p)) {
      return false;
    }
    return true;
  };

  const isModelAllowed = (m: string) => {
    const gModels = globalLimit?.allowed_models;
    if (Array.isArray(gModels) && gModels.length > 0 && !gModels.includes(m)) {
      return false;
    }
    const oModels = orgLimit?.allowed_models;
    if (Array.isArray(oModels) && oModels.length > 0 && !oModels.includes(m)) {
      return false;
    }
    return true;
  };

  const list = settings ?? [];
  const candidates = [
    ...list.filter((s) => s.organization_id === organizationId && s.is_active && s.is_default),
    ...list.filter((s) => s.organization_id === organizationId && s.is_active),
    ...list.filter((s) => s.organization_id === null && s.is_active && s.is_default),
    ...list.filter((s) => s.organization_id === null && s.is_active),
  ];

  for (const cand of candidates) {
    if (!isProviderAllowed(cand.provider) || !isModelAllowed(cand.model)) {
      continue;
    }
    const cred = await resolveProviderCredential(organizationId, cand.provider);
    if (cred.apiKey) {
      return {
        provider: cand.provider,
        model: cand.model,
        apiKey: cred.apiKey,
      };
    }
  }

  return null;
}
