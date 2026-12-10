import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import {
  getAgentDistributionManifest,
  listEndpointAgentsData,
} from "@/modules/agents/queries";
import { AgentPortal } from "@/components/agents/agent-portal";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AgentsPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login?redirectTo=%2Fagents");
  }

  if (!ctx.activeOrganization) {
    return (
      <Card className="p-6 text-sm text-[#607286]">
        Nenhuma organização ativa selecionada. Selecione uma organização para acessar o Agente de Inventário.
      </Card>
    );
  }

  const canRead = hasPermission(ctx.activeOrganization.role, "discovery:read");
  if (!canRead) {
    return (
      <Card className="p-6 text-sm text-rose-700">
        Seu perfil não possui permissão para visualizar o Agente de Inventário.
      </Card>
    );
  }

  const canManage = hasPermission(ctx.activeOrganization.role, "discovery:manage");
  const [data, manifest] = await Promise.all([
    listEndpointAgentsData(
      ctx.activeOrganization.id,
      ctx.activeOrganization.name
    ),
    Promise.resolve(getAgentDistributionManifest()),
  ]);

  return (
    <AgentPortal
      organizationName={ctx.activeOrganization.name}
      agents={data.agents}
      tokens={data.tokens}
      jobs={data.jobs}
      audits={data.audits}
      manifest={manifest}
      canManage={canManage}
    />
  );
}
