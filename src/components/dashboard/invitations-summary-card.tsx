import Link from "next/link";
import { Mail, ShieldCheck } from "lucide-react";
import { InvitationSummary } from "@/modules/dashboard/queries";
import { ROLE_LABELS } from "@/lib/permissions";
import { OrganizationRole } from "@/types/database";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";

interface InvitationsSummaryCardProps {
  canManageInvitations: boolean;
  summary: InvitationSummary | null;
  activeRole: OrganizationRole;
}

export function InvitationsSummaryCard({
  canManageInvitations,
  summary,
  activeRole,
}: InvitationsSummaryCardProps) {
  if (!canManageInvitations) {
    return (
      <Card className="h-full">
        <CardHeader className="flex flex-row items-start justify-between gap-2">
          <div>
            <CardTitle>Escopo de acesso</CardTitle>
            <CardDescription>
              Permissões atribuídas ao seu usuário na organização ativa
            </CardDescription>
          </div>
          <Badge variant="primary">{ROLE_LABELS[activeRole]}</Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-3 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-4 text-xs leading-relaxed text-[#263445]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2196F3]" />
            <div>
              <p className="font-semibold">Acesso controlado por função</p>
              <p className="mt-1 text-[#8291A5]">
                Seu papel atual (<strong>{ROLE_LABELS[activeRole]}</strong>) permite consultar as informações autorizadas da organização. A gestão de convites é restrita a Proprietários e Administradores.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const items = summary
    ? [
        { label: "Pendentes", value: summary.pending, color: "#2196F3" },
        { label: "Aceitos", value: summary.accepted, color: "#2E7D32" },
        { label: "Expirados", value: summary.expired, color: "#EF6C00" },
        { label: "Cancelados", value: summary.revoked, color: "#8291A5" },
      ]
    : [];

  const total = summary?.total ?? 0;

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>Situação dos convites</CardTitle>
          <CardDescription>
            Acompanhamento real dos convites da organização
          </CardDescription>
        </div>
        <Badge variant="neutral">{total} total</Badge>
      </CardHeader>

      <CardContent>
        {!summary || total === 0 ? (
          <EmptyState
            title="Nenhum convite registrado"
            description="Quando novos colaboradores forem convidados, o resumo aparecerá aqui."
            className="min-h-[190px]"
            action={
              <Link href="/users">
                <Button variant="soft" size="sm">
                  <Mail className="h-3.5 w-3.5" />
                  Ir para Usuários e Convites
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {items.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#8291A5]">
                      {item.label}
                    </span>
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                  </div>
                  <p className="mt-1.5 text-2xl font-bold text-[#263445]">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            <Link href="/users" className="block">
              <Button variant="outline" size="sm" className="w-full">
                Gerenciar convites em Usuários
              </Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
