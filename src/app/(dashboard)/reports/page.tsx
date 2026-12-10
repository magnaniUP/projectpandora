import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { getReportsAnalyticsData } from "@/modules/reports/queries";
import { ReportPeriodPreset } from "@/modules/reports/constants";
import { ReportsManager } from "@/components/reports/reports-manager";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; start?: string; end?: string }>;
}) {
  const sp = await searchParams;
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login?redirectTo=%2Freports");
  }

  if (!ctx.activeOrganization) {
    return (
      <Card className="p-6 text-sm text-[#607286]">
        Nenhuma organização ativa selecionada.
      </Card>
    );
  }

  const role = ctx.activeOrganization.role;
  if (!hasPermission(role, "reports:read")) {
    return (
      <Card className="p-6 text-sm text-rose-700">
        Seu perfil não possui permissão para acessar Relatórios & Analytics.
      </Card>
    );
  }

  const period = (sp.period as ReportPeriodPreset) || "all";
  const data = await getReportsAnalyticsData({
    organizationId: ctx.activeOrganization.id,
    userId: ctx.user.id,
    userRole: role,
    organizationsCount: ctx.organizations.length,
    period,
    customStart: sp.start,
    customEnd: sp.end,
  });

  return (
    <ReportsManager
      executive={data.executive}
      allowedModules={data.allowedModules}
      moduleDatasets={data.moduleDatasets}
      savedConfigs={data.savedConfigs}
      schedules={data.schedules}
      executionHistory={data.executionHistory}
      activePeriod={period}
      customStart={sp.start ?? ""}
      customEnd={sp.end ?? ""}
      canBuild={hasPermission(role, "reports:build")}
      canExport={hasPermission(role, "reports:export")}
      canSchedule={hasPermission(role, "reports:schedule")}
    />
  );
}
