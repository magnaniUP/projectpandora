import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/agents/rate-limit";
import { checkUserAiAuthorization } from "@/modules/ai/service";

export async function POST(request: Request) {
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

  const rl = checkRateLimit(`ai_feedback:${ctx.user.id}`, 30, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Muitas avaliações seguidas." }, { status: 429 });
  }

  let body: { messageId?: unknown; rating?: unknown; comment?: unknown };
  try {
    body = (await request.json()) as {
      messageId?: unknown;
      rating?: unknown;
      comment?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const messageId = typeof body.messageId === "string" ? body.messageId.trim() : "";
  const rating = body.rating === "positive" || body.rating === "negative" ? body.rating : null;
  const comment =
    typeof body.comment === "string" && body.comment.trim()
      ? body.comment.trim().slice(0, 500)
      : null;

  if (!messageId || !rating) {
    return NextResponse.json({ error: "messageId e rating são obrigatórios." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: msg } = await supabase
    .from("ai_messages")
    .select("id, organization_id, role")
    .eq("id", messageId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!msg || msg.role !== "assistant") {
    return NextResponse.json({ error: "Mensagem de resposta não encontrada." }, { status: 404 });
  }

  const { error } = await supabase.from("ai_message_feedback").upsert(
    {
      organization_id: orgId,
      message_id: messageId,
      user_id: ctx.user.id,
      rating,
      comment,
    },
    { onConflict: "message_id,user_id" }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, rating });
}
