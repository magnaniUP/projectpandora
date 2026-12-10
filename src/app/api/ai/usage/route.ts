import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { checkRateLimit, getClientIp } from "@/lib/agents/rate-limit";
import { getAiAdminOverview } from "@/modules/ai/queries";

export async function GET(request: Request) {
  const rl = checkRateLimit(`ai_usage:${getClientIp(request)}`, 60, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit excedido." }, { status: 429 });
  }

  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (!hasPermission(ctx.activeOrganization.role, "ai:manage")) {
    return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  }

  const overview = await getAiAdminOverview(
    ctx.activeOrganization.id,
    ctx.user.id,
    ctx.user.email,
    ctx.activeOrganization.role
  );

  return NextResponse.json({
    ok: true,
    organization_id: ctx.activeOrganization.id,
    globalLimits: overview.globalLimits,
    orgLimits: overview.orgLimits,
    usageSummary: overview.usageSummary,
  });
}
