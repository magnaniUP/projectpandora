import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import { getAgentDistributionManifest } from "@/modules/agents/queries";

export async function GET(
  _request: Request,
  context: { params: Promise<{ artifact: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  if (!hasPermission(ctx.activeOrganization.role, "discovery:read")) {
    return NextResponse.json(
      { error: "Sem permissão para baixar instaladores do agente." },
      { status: 403 }
    );
  }

  const { artifact } = await context.params;
  const safeName = path.basename(artifact || "");
  const manifest = getAgentDistributionManifest();
  const matched = manifest.artifacts.find((a) => a.filename === safeName && a.available);

  if (!matched) {
    return NextResponse.json(
      { error: "Instalador não encontrado ou ainda não gerado no build." },
      { status: 404 }
    );
  }

  const filePath = path.join(process.cwd(), "agent", "dist", safeName);
  if (!fs.existsSync(filePath)) {
    return NextResponse.json(
      { error: "Arquivo de instalação indisponível no disco." },
      { status: 404 }
    );
  }

  const buffer = fs.readFileSync(filePath);

  await recordAuditLog({
    organizationId: ctx.activeOrganization.id,
    userId: ctx.user.id,
    action: "AGENT_PACKAGE_DOWNLOADED",
    entityType: "endpoint_agent",
    description: `Download do pacote ${safeName} (v${manifest.agentVersion}).`,
    metadata: {
      filename: safeName,
      os: matched.os,
      format: matched.format,
      sha256: matched.sha256,
    },
  });

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "Content-Length": String(buffer.byteLength),
      "X-Checksum-SHA256": matched.sha256,
      "Cache-Control": "no-store",
    },
  });
}
