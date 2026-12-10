import { Activity, Lock } from "lucide-react";
import { AuditActivityEntry } from "@/modules/dashboard/queries";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";

interface AuditActivityCardProps {
  canReadAudit: boolean;
  activities: AuditActivityEntry[] | null;
}

const ACTION_LABELS: Record<string, string> = {
  CREATE_ORGANIZATION: "Organização criada",
  UPDATE_ORGANIZATION: "Organização editada",
  ACTIVATE_ORGANIZATION: "Organização ativada",
  DEACTIVATE_ORGANIZATION: "Organização desativada",
  SEND_INVITATION: "Convite enviado",
  RESEND_INVITATION: "Convite reenviado",
  REVOKE_INVITATION: "Convite cancelado",
  ACCEPT_INVITATION: "Convite aceito",
  UPDATE_MEMBER_ROLE: "Função alterada",
  SUSPEND_MEMBER: "Membro suspenso",
  REACTIVATE_MEMBER: "Membro reativado",
  REMOVE_MEMBER: "Membro removido",
};

export function AuditActivityCard({
  canReadAudit,
  activities,
}: AuditActivityCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>Atividades administrativas recentes</CardTitle>
          <CardDescription>
            Registros de auditoria da organização ativa
          </CardDescription>
        </div>
        {canReadAudit && (
          <Badge variant="primary">
            {activities?.length ?? 0} registros
          </Badge>
        )}
      </CardHeader>

      <CardContent>
        {!canReadAudit ? (
          <div className="flex min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD8E6] bg-[#F5F9FF]/60 p-6 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
              <Lock className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#263445]">
              Visualização restrita
            </p>
            <p className="mt-1 max-w-sm text-xs text-[#8291A5]">
              O histórico de auditoria administrativa é acessível apenas para Proprietários, Administradores e Gerentes.
            </p>
          </div>
        ) : !activities || activities.length === 0 ? (
          <EmptyState
            title="Nenhuma atividade registrada"
            description="As operações administrativas realizadas nesta organização serão exibidas aqui."
            className="min-h-[180px]"
          />
        ) : (
          <ul className="divide-y divide-[#E3EAF2]">
            {activities.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
                  <Activity className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#263445]">
                      {ACTION_LABELS[item.action] ?? item.action}
                    </p>
                    <Badge variant="neutral">{item.entityType}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-[#8291A5]">
                    {item.description}
                  </p>
                  <p className="mt-1 text-[11px] text-[#8291A5]">
                    <span className="font-medium text-[#263445]">
                      {item.actorName}
                    </span>{" "}
                    •{" "}
                    {new Date(item.createdAt).toLocaleString("pt-BR", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
