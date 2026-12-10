import Link from "next/link";
import { ArrowRight, Building2, Eye, Users } from "lucide-react";
import { hasPermission } from "@/lib/permissions";
import { OrganizationRole } from "@/types/database";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface QuickActionsCardProps {
  organizationId: string;
  activeRole: OrganizationRole;
}

export function QuickActionsCard({
  organizationId,
  activeRole,
}: QuickActionsCardProps) {
  const canReadMembers = hasPermission(activeRole, "members:read");

  const actions = [
    {
      title: "Detalhes da organização",
      description: "Consultar dados cadastrais, administradores e membros.",
      href: `/organizations/${organizationId}`,
      icon: Eye,
      visible: true,
    },
    {
      title: "Gerenciar organizações",
      description: "Visualizar organizações autorizadas, editar ou cadastrar.",
      href: "/organizations",
      icon: Building2,
      visible: true,
    },
    {
      title: "Usuários e convites",
      description: "Consultar membros, papéis e convites da organização.",
      href: "/users",
      icon: Users,
      visible: canReadMembers,
    },
  ].filter((a) => a.visible);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Acesso rápido</CardTitle>
        <CardDescription>
          Módulos ativos e autorizados para seu perfil
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className="group flex items-center justify-between gap-3 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF]/70 p-3.5 transition-all hover:border-[#64B5F6] hover:bg-[#E3F2FD]/50"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#263445]">
                    {action.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#8291A5]">
                    {action.description}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#8291A5] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1976D2]" />
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}
