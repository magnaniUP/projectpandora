import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  Mail,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/permissions";
import { getIntegratedDashboardData } from "@/modules/dashboard/queries";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/shared/feedback-banner";
import { RoleDistributionChart } from "@/components/dashboard/role-distribution-chart";
import { InvitationsSummaryCard } from "@/components/dashboard/invitations-summary-card";
import { AuditActivityCard } from "@/components/dashboard/audit-activity-card";
import { QuickActionsCard } from "@/components/dashboard/quick-actions-card";

export const dynamic = "force-dynamic";

const ORG_STATUS_LABEL = {
  active: { label: "Ativa", variant: "success" as const },
  suspended: { label: "Suspensa", variant: "warning" as const },
  inactive: { label: "Inativa", variant: "neutral" as const },
};

export default async function DashboardPage() {
  const authContext = await getAuthenticatedContext();
  if (!authContext) {
    redirect("/login");
  }
  if (authContext.activeScope === "platform") {
    redirect("/super-admin");
  }
  if (!authContext.activeOrganization) {
    redirect("/login");
  }

  const data = await getIntegratedDashboardData(authContext);
  const activeOrg = authContext.activeOrganization;
  const statusMeta = ORG_STATUS_LABEL[data.organization.status];
  const activePct =
    data.metrics.totalMembers > 0
      ? Math.round((data.metrics.activeMembers / data.metrics.totalMembers) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* 1. Cabeçalho do Dashboard */}
      <section
        aria-label="Cabeçalho do Dashboard"
        className="rounded-2xl border border-[#BBDEFB] bg-gradient-to-r from-[#2196F3] to-[#1976D2] p-5 sm:p-6 text-white shadow-[0_6px_24px_rgba(33,150,243,0.18)]"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
                <Building2 className="h-3.5 w-3.5" />
                {data.organization.name} ({data.organization.slug})
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E3F2FD] px-3 py-1 text-xs font-semibold text-[#1976D2]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {ROLE_LABELS[activeOrg.role]}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              Dashboard
            </h2>
            <p className="max-w-2xl text-sm text-[#E3F2FD]">
              Bem-vindo(a), {authContext.user.fullName}. Visão consolidada dos usuários, convites, papéis e atividades administrativas da organização ativa.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link href={`/organizations/${data.organization.id}`}>
              <Button
                variant="outline"
                className="border-white/30 bg-white text-[#1976D2] hover:bg-[#E3F2FD] hover:border-white"
              >
                <Building2 className="h-4 w-4" />
                Ver organização
              </Button>
            </Link>
            <Link href="/users">
              <Button className="bg-[#1565C0] text-white hover:bg-[#0D47A1] border border-white/20">
                <Users className="h-4 w-4" />
                Usuários e convites
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {data.queryError && (
        <FeedbackBanner variant="warning" message={data.queryError} />
      )}

      {/* 2. Indicadores Principais Reais */}
      <section aria-label="Indicadores principais">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Total de usuários vinculados */}
          <Card>
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[#8291A5]">
                    Usuários vinculados
                  </p>
                  <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#263445]">
                    {data.metrics.totalMembers}
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#2196F3]">
                  <Users className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-4 border-t border-[#E3EAF2] pt-3 text-xs text-[#8291A5]">
                {data.metrics.suspendedMembers > 0
                  ? `${data.metrics.suspendedMembers} associação(ões) suspensa(s)`
                  : "Todas as associações sem suspensão"}
              </div>
            </CardContent>
          </Card>

          {/* Usuários ativos */}
          <Card>
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[#8291A5]">
                    Usuários ativos
                  </p>
                  <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#263445]">
                    {data.metrics.activeMembers}
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E1F5FE] text-[#1976D2]">
                  <UserCheck className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-4 border-t border-[#E3EAF2] pt-3 text-xs text-[#1976D2] font-medium">
                {activePct}% do total vinculado
              </div>
            </CardContent>
          </Card>

          {/* Convites pendentes (Owner/Admin) ou Papel do usuário */}
          {data.canManageInvitations && data.invitationSummary ? (
            <Card>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-[#8291A5]">
                      Convites pendentes
                    </p>
                    <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#263445]">
                      {data.invitationSummary.pending}
                    </p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#2196F3]">
                    <Mail className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-4 border-t border-[#E3EAF2] pt-3 text-xs text-[#8291A5]">
                  {data.invitationSummary.accepted} convite(s) aceito(s) no histórico
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-[#8291A5]">
                      Seu papel
                    </p>
                    <p className="mt-2 text-xl sm:text-2xl font-bold text-[#263445]">
                      {ROLE_LABELS[activeOrg.role]}
                    </p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#2196F3]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-4 border-t border-[#E3EAF2] pt-3 text-xs text-[#8291A5]">
                  Acesso validado por RLS
                </div>
              </CardContent>
            </Card>
          )}

          {/* Situação da organização */}
          <Card>
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[#8291A5]">
                    Situação da organização
                  </p>
                  <div className="mt-2.5">
                    <Badge variant={statusMeta.variant} className="text-sm px-3 py-1">
                      {statusMeta.label}
                    </Badge>
                  </div>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5E9] text-[#2E7D32]">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-4 border-t border-[#E3EAF2] pt-3 text-xs text-[#8291A5]">
                Criada em{" "}
                {new Date(data.organization.createdAt).toLocaleDateString("pt-BR")}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* 3. Gráficos / Distribuições Reais */}
      <section
        aria-label="Distribuição e convites"
        className="grid grid-cols-1 gap-6 lg:grid-cols-2"
      >
        <RoleDistributionChart
          data={data.roleDistribution}
          activeMembers={data.metrics.activeMembers}
        />
        <InvitationsSummaryCard
          canManageInvitations={data.canManageInvitations}
          summary={data.invitationSummary}
          activeRole={activeOrg.role}
        />
      </section>

      {/* 4. Atividades Recentes & Acesso Rápido */}
      <section
        aria-label="Atividades e acesso rápido"
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <div className="lg:col-span-7">
          <AuditActivityCard
            canReadAudit={data.canReadAudit}
            activities={data.recentActivities}
          />
        </div>
        <div className="lg:col-span-5">
          <QuickActionsCard
            organizationId={data.organization.id}
            activeRole={activeOrg.role}
          />
        </div>
      </section>
    </div>
  );
}
