import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { getSettingsOverviewData } from "@/modules/settings/queries";
import { getAiAdminOverview } from "@/modules/ai/queries";
import { SettingsManager } from "@/components/settings/settings-manager";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login?redirectTo=%2Fsettings");
  }

  if (!ctx.activeOrganization) {
    return (
      <Card className="p-6 text-sm text-[#607286]">
        Nenhuma organização ativa selecionada. Selecione uma organização para acessar as Configurações.
      </Card>
    );
  }

  const canRead = hasPermission(ctx.activeOrganization.role, "settings:read");
  if (!canRead) {
    return (
      <Card className="p-6 text-sm text-rose-700">
        Seu perfil não possui permissão para visualizar as Configurações da Plataforma.
      </Card>
    );
  }

  const canManageOrg = hasPermission(ctx.activeOrganization.role, "settings:manage");
  const canManageSla =
    canManageOrg || hasPermission(ctx.activeOrganization.role, "incidents:manage_sla");

  const [data, aiOverview] = await Promise.all([
    getSettingsOverviewData(
      ctx.activeOrganization.id,
      ctx.activeOrganization.name,
      ctx.user.id,
      ctx.user.email
    ),
    getAiAdminOverview(
      ctx.activeOrganization.id,
      ctx.user.id,
      ctx.user.email,
      ctx.activeOrganization.role
    ),
  ]);

  return (
    <SettingsManager
      organizationName={ctx.activeOrganization.name}
      userRole={ctx.activeOrganization.role}
      isPlatformAdmin={data.isPlatformAdmin}
      canManageOrg={canManageOrg}
      canManageSla={canManageSla}
      platformSettings={data.platformSettings}
      orgSettings={data.orgSettings}
      slaCalendars={data.slaCalendars}
      slaPolicies={data.slaPolicies}
      orgNotifications={data.orgNotifications}
      userNotifications={data.userNotifications}
      emailProviderConfigured={data.emailProviderConfigured}
      apiKeys={data.apiKeys}
      webhooks={data.webhooks}
      webhookDeliveries={data.webhookDeliveries}
      recentAudits={data.recentAudits}
      aiOverview={aiOverview}
    />
  );
}
