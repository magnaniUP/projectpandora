import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasPermission } from "@/lib/permissions";
import { checkUserAiAuthorization } from "@/modules/ai/service";
import {
  listConversationMessages,
  listUserConversations,
  resolveActiveProviderForChat,
} from "@/modules/ai/chat-queries";
import { AiChatWorkspace } from "@/components/ai/ai-chat-workspace";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AiAssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login?redirectTo=%2Fai");
  }

  if (!ctx.activeOrganization) {
    return (
      <Card className="p-6 text-sm text-[#607286]">
        Nenhuma organização ativa selecionada. Selecione uma organização para acessar o Assistente de IA.
      </Card>
    );
  }

  const orgId = ctx.activeOrganization.id;
  const authCheck = await checkUserAiAuthorization(
    orgId,
    ctx.user.id,
    ctx.activeOrganization.role
  );

  if (!authCheck.authorized) {
    return (
      <Card className="p-6 text-sm text-rose-700">
        Acesso negado: apenas administradores ou técnicos expressamente autorizados podem utilizar o Assistente de IA.
      </Card>
    );
  }

  const resolvedParams = await searchParams;
  const requestedConvId =
    typeof resolvedParams.c === "string" && resolvedParams.c.trim()
      ? resolvedParams.c.trim()
      : null;

  const [conversations, activeProvider] = await Promise.all([
    listUserConversations(orgId, ctx.user.id),
    resolveActiveProviderForChat(orgId),
  ]);

  const validConvId =
    requestedConvId && conversations.some((c) => c.id === requestedConvId)
      ? requestedConvId
      : conversations[0]?.id ?? null;

  const initialMessages = validConvId
    ? await listConversationMessages(orgId, ctx.user.id, validConvId)
    : [];

  let initialPendingOperation = null;
  if (validConvId) {
    const supabase = await createSupabaseServerClient();
    const { data: opRow } = await supabase
      .from("ai_pending_operations")
      .select("*")
      .eq("organization_id", orgId)
      .eq("user_id", ctx.user.id)
      .eq("conversation_id", validConvId)
      .eq("status", "pending_confirmation")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (opRow) {
      const summary =
        opRow.preview_summary &&
        typeof opRow.preview_summary === "object" &&
        !Array.isArray(opRow.preview_summary)
          ? (opRow.preview_summary as Record<string, unknown>)
          : {};
      initialPendingOperation = {
        id: opRow.id,
        module: opRow.module,
        operationType: opRow.operation_type,
        operationLabel: opRow.operation_label,
        targetRecordLabel: opRow.target_record_label,
        currentValues:
          opRow.current_values &&
          typeof opRow.current_values === "object" &&
          !Array.isArray(opRow.current_values)
            ? (opRow.current_values as Record<string, unknown>)
            : null,
        proposedPayload:
          opRow.proposed_payload &&
          typeof opRow.proposed_payload === "object" &&
          !Array.isArray(opRow.proposed_payload)
            ? (opRow.proposed_payload as Record<string, unknown>)
            : {},
        changedFields: Array.isArray(summary.changedFields)
          ? (summary.changedFields as string[])
          : [],
        warnings: Array.isArray(summary.warnings)
          ? (summary.warnings as string[])
          : [],
        consequences: Array.isArray(summary.consequences)
          ? (summary.consequences as string[])
          : [],
        payloadHash: opRow.payload_hash,
        status: opRow.status,
        expiresAt: opRow.expires_at,
      };
    }
  }

  return (
    <AiChatWorkspace
      organizationName={ctx.activeOrganization.name}
      userName={ctx.user.fullName}
      userRole={ctx.activeOrganization.role}
      canManageAi={hasPermission(ctx.activeOrganization.role, "ai:manage")}
      canConfirmOperations={authCheck.canConfirmOperations}
      activeProviderInfo={
        activeProvider
          ? { provider: activeProvider.provider, model: activeProvider.model }
          : null
      }
      initialConversations={conversations}
      initialConversationId={validConvId}
      initialMessages={initialMessages}
      initialPendingOperation={initialPendingOperation}
    />
  );
}
