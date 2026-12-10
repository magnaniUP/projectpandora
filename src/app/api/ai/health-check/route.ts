import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { checkRateLimit, getClientIp } from "@/lib/agents/rate-limit";
import { testAiProviderConnectionAction } from "@/modules/ai/actions";
import type { AiProviderId } from "@/lib/ai/types";

export async function POST(request: Request) {
  const rl = checkRateLimit(`ai_health:${getClientIp(request)}`, 20, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit excedido." }, { status: 429 });
  }

  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (!hasPermission(ctx.activeOrganization.role, "ai:manage")) {
    return NextResponse.json({ error: "Sem permissão para testar provedores de IA." }, { status: 403 });
  }

  let body: { provider?: unknown; model?: unknown };
  try {
    body = (await request.json()) as { provider?: unknown; model?: unknown };
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  if (body.provider !== "gemini" && body.provider !== "openai") {
    return NextResponse.json({ error: "Provedor inválido." }, { status: 400 });
  }
  if (typeof body.model !== "string" || !body.model.trim()) {
    return NextResponse.json({ error: "Modelo obrigatório." }, { status: 400 });
  }

  const res = await testAiProviderConnectionAction({
    provider: body.provider as AiProviderId,
    model: body.model.trim(),
  });

  return NextResponse.json(res, { status: res.ok ? 200 : 400 });
}
