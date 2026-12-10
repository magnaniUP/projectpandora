"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit";
import { checkUserAiAuthorization } from "./service";

export async function createConversationAction(title?: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }

  const orgId = ctx.activeOrganization.id;
  const authCheck = await checkUserAiAuthorization(
    orgId,
    ctx.user.id,
    ctx.activeOrganization.role
  );
  if (!authCheck.authorized) {
    return { ok: false as const, error: authCheck.reason };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("ai_conversations")
    .insert({
      organization_id: orgId,
      user_id: ctx.user.id,
      title: title?.trim().slice(0, 80) || "Nova conversa",
    })
    .select("id, title, provider, model, last_message_at, created_at")
    .single();

  if (error || !data) {
    return { ok: false as const, error: error?.message ?? "Erro ao criar conversa." };
  }

  revalidatePath("/ai");
  return {
    ok: true as const,
    conversation: {
      id: data.id,
      title: data.title,
      provider: data.provider,
      model: data.model,
      lastMessageAt: data.last_message_at,
      createdAt: data.created_at,
    },
  };
}

export async function deleteConversationAction(conversationId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }

  const orgId = ctx.activeOrganization.id;
  const authCheck = await checkUserAiAuthorization(
    orgId,
    ctx.user.id,
    ctx.activeOrganization.role
  );
  if (!authCheck.authorized) {
    return { ok: false as const, error: authCheck.reason };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("ai_conversations")
    .delete()
    .eq("id", conversationId)
    .eq("organization_id", orgId)
    .eq("user_id", ctx.user.id);

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "AI_CONVERSATION_DELETED",
    entityType: "ai_conversation",
    entityId: conversationId,
    description: "Conversa do Assistente de IA excluída pelo usuário.",
  });

  revalidatePath("/ai");
  return { ok: true as const };
}
