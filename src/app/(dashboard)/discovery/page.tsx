import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { listDiscoveryData } from "@/modules/discovery/queries";
import { listEndpointAgentsData } from "@/modules/agents/queries";
import { DiscoveryManager } from "@/components/discovery/discovery-manager";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function DiscoveryPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login?redirectTo=%2Fdiscovery");
  }

  if (!ctx.activeOrganization) {
    return (
      <Card className="p-6 text-sm text-[#607286]">
        Nenhuma organização ativa selecionada. Selecione uma organização para acessar o módulo Discovery & Inventory Automation.
      </Card>
    );
  }

  const canRead = hasPermission(ctx.activeOrganization.role, "discovery:read");
  if (!canRead) {
    return (
      <Card className="p-6 text-sm text-rose-700">
        Seu perfil não possui permissão para visualizar o módulo Discovery & Inventory Automation.
      </Card>
    );
  }

  const canManage = hasPermission(ctx.activeOrganization.role, "discovery:manage");
  const [data, agentData] = await Promise.all([
    listDiscoveryData(ctx.activeOrganization.id),
    listEndpointAgentsData(ctx.activeOrganization.id),
  ]);

  return (
    <DiscoveryManager
      configurations={data.configurations}
      jobs={data.jobs}
      results={data.results}
      findings={data.findings}
      itamCrossCheck={data.itamCrossCheck}
      metrics={data.metrics}
      credentials={data.credentials}
      agents={agentData.agents}
      agentTokens={agentData.tokens}
      canManage={canManage}
    />
  );
}
