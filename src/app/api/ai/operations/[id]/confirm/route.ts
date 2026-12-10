import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import { checkUserAiAuthorization } from "@/modules/ai/service";
import { getAiWriteTool } from "@/modules/ai/tools/write-registry";
import { computeOperationPayloadHash } from "@/modules/ai/tools/write-types";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const orgId = ctx.activeOrganization.id;
  const authCheck = await checkUserAiAuthorization(
    orgId,
    ctx.user.id,
    ctx.activeOrganization.role
  );
  if (!authCheck.authorized || !authCheck.canConfirmOperations) {
    return NextResponse.json(
      { error: "Usuário não autorizado a confirmar operações via Assistente de IA." },
      { status: 403 }
    );
  }

  let body: { payloadHash?: unknown };
  try {
    body = (await request.json()) as { payloadHash?: unknown };
  } catch {
    return NextResponse.json({ error: "Payload JSON inválido." }, { status: 400 });
  }

  const expectedHash =
    typeof body.payloadHash === "string" ? body.payloadHash.trim() : "";
  if (!expectedHash) {
    return NextResponse.json(
      { error: "Hash criptográfico do payload é obrigatório para confirmar." },
      { status: 400 }
    );
  }

  const { id: opId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();

  const { data: claimRows, error: claimErr } = await supabase.rpc(
    "claim_ai_pending_operation",
    {
      p_op_id: opId,
      p_org_id: orgId,
      p_user_id: ctx.user.id,
      p_expected_hash: expectedHash,
    }
  );

  const claimed = Array.isArray(claimRows) ? claimRows[0] : null;
  if (claimErr || !claimed || !claimed.claimed) {
    return NextResponse.json(
      { error: claimed?.reason ?? claimErr?.message ?? "Operação não pode ser confirmada." },
      { status: 409 }
    );
  }

  const toolName = claimed.operation_type ?? "";
  const tool = getAiWriteTool(toolName);
  if (!tool) {
    await admin
      .from("ai_pending_operations")
      .update({ status: "failed", error_message: "Ferramenta não encontrada." })
      .eq("id", opId);
    return NextResponse.json({ error: "Ferramenta inválida." }, { status: 400 });
  }

  // Revalidação imediata de permissão antes da execução
  if (!hasPermission(ctx.activeOrganization.role, tool.requiredPermission)) {
    await admin
      .from("ai_pending_operations")
      .update({
        status: "failed",
        error_message: `Permissão ${tool.requiredPermission} revogada antes da execução.`,
      })
      .eq("id", opId);
    return NextResponse.json(
      { error: `Sem permissão (${tool.requiredPermission}) para executar esta operação.` },
      { status: 403 }
    );
  }

  const payloadObj =
    claimed.proposed_payload &&
    typeof claimed.proposed_payload === "object" &&
    !Array.isArray(claimed.proposed_payload)
      ? (claimed.proposed_payload as Record<string, unknown>)
      : {};

  // Recalcular hash criptográfico no servidor antes da execução
  const recomputedHash = computeOperationPayloadHash({
    organizationId: orgId,
    userId: ctx.user.id,
    module: claimed.module ?? tool.module,
    operationType: toolName,
    targetRecordId: claimed.target_record_id,
    proposedPayload: payloadObj,
  });

  if (recomputedHash !== expectedHash) {
    await admin
      .from("ai_pending_operations")
      .update({
        status: "failed",
        error_message: "Hash recalculado no servidor divergiu da prévia aprovada.",
      })
      .eq("id", opId);
    return NextResponse.json(
      { error: "Integridade do payload falhou no recálculo do servidor." },
      { status: 409 }
    );
  }

  const execRes = await tool.execute(
    {
      organizationId: orgId,
      organizationName: ctx.activeOrganization.name,
      userId: ctx.user.id,
      userName: ctx.user.fullName,
      userEmail: ctx.user.email,
      userRole: ctx.activeOrganization.role,
    },
    claimed.target_record_id,
    payloadObj
  );

  const nowIso = new Date().toISOString();
  await admin
    .from("ai_pending_operations")
    .update({
      status: execRes.ok ? "completed" : "failed",
      executed_at: nowIso,
      result_record_id: execRes.resultRecordId ?? null,
      result_href: execRes.resultHref ?? null,
      result_message: execRes.ok ? execRes.message : null,
      error_message: execRes.ok ? null : execRes.error ?? execRes.message,
    })
    .eq("id", opId);

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: execRes.ok ? "AI_OPERATION_EXECUTED" : "AI_OPERATION_FAILED",
    entityType: "ai_pending_operation",
    entityId: opId,
    description: execRes.ok
      ? `Operação IA confirmada e executada (${tool.name}): ${execRes.message}`
      : `Falha ao executar operação IA (${tool.name}): ${execRes.error ?? execRes.message}`,
    metadata: {
      tool: tool.name,
      module: tool.module,
      payloadHash: expectedHash,
      resultRecordId: execRes.resultRecordId ?? null,
    },
  });

  if (!execRes.ok) {
    return NextResponse.json(
      { ok: false, error: execRes.error ?? execRes.message },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    status: "completed",
    message: execRes.message,
    resultRecordId: execRes.resultRecordId ?? null,
    resultHref: execRes.resultHref ?? null,
  });
}
