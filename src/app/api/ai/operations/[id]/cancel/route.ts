import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { recordAuditLog } from "@/lib/audit";
import { checkUserAiAuthorization } from "@/modules/ai/service";

export async function POST(
  _request: Request,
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
  if (!authCheck.authorized) {
    return NextResponse.json({ error: authCheck.reason }, { status: 403 });
  }

  const { id: opId } = await context.params;
  const supabase = await createSupabaseServerClient();

  const { data: updated, error } = await supabase
    .from("ai_pending_operations")
    .update({ status: "cancelled" })
    .eq("id", opId)
    .eq("organization_id", orgId)
    .eq("user_id", ctx.user.id)
    .eq("status", "pending_confirmation")
    .select("id, operation_type")
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      { error: "Operação não encontrada ou não está mais pendente de confirmação." },
      { status: 404 }
    );
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "AI_OPERATION_CANCELLED",
    entityType: "ai_pending_operation",
    entityId: opId,
    description: `Operação IA (${updated.operation_type}) cancelada pelo usuário.`,
  });

  return NextResponse.json({ ok: true, status: "cancelled" });
}
