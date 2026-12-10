import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { listSoftwareData } from "@/modules/sam/queries";
import {
  listConfigurationItems,
  listOrganizationOwnerOptions,
} from "@/modules/cmdb/queries";
import { listAssetSuppliers } from "@/modules/assets/queries";
import { SamManager } from "@/components/sam/sam-manager";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function SoftwarePage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login?redirectTo=%2Fsoftware");
  }

  if (!ctx.activeOrganization) {
    return (
      <Card className="p-6 text-sm text-[#607286]">
        Nenhuma organização ativa selecionada. Selecione ou crie uma organização para acessar o módulo Software Asset Management (SAM).
      </Card>
    );
  }

  const orgId = ctx.activeOrganization.id;
  const canRead = hasPermission(ctx.activeOrganization.role, "sam:read");
  if (!canRead) {
    return (
      <Card className="p-6 text-sm text-rose-700">
        Seu perfil não possui permissão para visualizar o módulo Software Asset Management (SAM).
      </Card>
    );
  }

  const canWrite = hasPermission(ctx.activeOrganization.role, "sam:write");

  const [samData, cis, suppliers, owners] = await Promise.all([
    listSoftwareData(orgId),
    listConfigurationItems(orgId),
    listAssetSuppliers(orgId),
    listOrganizationOwnerOptions(orgId),
  ]);

  return (
    <SamManager
      products={samData.products}
      licenses={samData.licenses}
      installations={samData.installations}
      assignments={samData.assignments}
      saasSubscriptions={samData.saasSubscriptions}
      reconciliation={samData.reconciliation}
      metrics={samData.metrics}
      cis={cis}
      suppliers={suppliers}
      owners={owners}
      canWrite={canWrite}
    />
  );
}
