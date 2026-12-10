import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/agents/rate-limit";
import { getAiAdminOverview } from "@/modules/ai/queries";

export async function GET(request: Request) {
  const rl = checkRateLimit(`ai_status:${getClientIp(request)}`, 60, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit excedido." }, { status: 429 });
  }

  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const overview = await getAiAdminOverview(
    ctx.activeOrganization.id,
    ctx.user.id,
    ctx.user.email,
    ctx.activeOrganization.role
  );

  if (!overview.canUseAi && !overview.canManageAi) {
    return NextResponse.json(
      { error: "Usuário sem autorização para acessar o Enterprise AI Assistant." },
      { status: 403 }
    );
  }

  return NextResponse.json({
    ok: true,
    organization_id: ctx.activeOrganization.id,
    can_use_ai: overview.canUseAi,
    can_manage_ai: overview.canManageAi,
    providers: overview.providers.map((p) => ({
      provider: p.provider,
      displayName: p.displayName,
      model: p.model,
      isActive: p.isActive,
      isDefault: p.isDefault,
      hasCredential: p.hasCredential,
      healthStatus: p.healthStatus,
      latencyMs: p.latencyMs,
      lastCheckedAt: p.lastCheckedAt,
    })),
    usageSummary: {
      monthlyUsedTokens: overview.usageSummary.monthlyUsedTokens,
      dailyUsedTokens: overview.usageSummary.dailyUsedTokens,
      monthlyCostUsd: overview.usageSummary.monthlyCostUsd,
    },
  });
}
