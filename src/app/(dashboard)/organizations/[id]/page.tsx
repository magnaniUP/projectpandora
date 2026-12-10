import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Building2, ShieldCheck, Users } from "lucide-react";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getOrganizationDetails } from "@/modules/organizations/queries";
import { ROLE_LABELS } from "@/lib/permissions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface OrganizationDetailsPageProps {
  params: Promise<{ id: string }>;
}

export default async function OrganizationDetailsPage({
  params,
}: OrganizationDetailsPageProps) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login");
  }

  const { id } = await params;
  const org = await getOrganizationDetails(id, ctx.user.id);

  if (!org) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2196F3] text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-[#263445]">{org.name}</h2>
              <Badge
                variant={
                  org.status === "active"
                    ? "success"
                    : org.status === "suspended"
                      ? "warning"
                      : "neutral"
                }
              >
                {org.status === "active"
                  ? "Ativa"
                  : org.status === "suspended"
                    ? "Suspensa"
                    : "Inativa"}
              </Badge>
            </div>
            <p className="font-mono text-xs text-[#8291A5]">{org.slug}</p>
          </div>
        </div>

        <Link href="/organizations">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Voltar às organizações
          </Button>
        </Link>
      </div>

      {/* Cadastral & Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Dados cadastrais</CardTitle>
            <CardDescription>
              Informações institucionais registradas para a organização
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
            <div>
              <p className="text-xs text-[#8291A5]">Razão social</p>
              <p className="font-medium text-[#263445]">
                {org.legalName || "Não informado"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Identificador fiscal</p>
              <p className="font-medium text-[#263445]">
                {org.taxId || "Não informado"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">E-mail corporativo</p>
              <p className="font-medium text-[#263445]">
                {org.email || "Não informado"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Telefone</p>
              <p className="font-medium text-[#263445]">
                {org.phone || "Não informado"}
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-[#8291A5]">Endereço</p>
              <p className="font-medium text-[#263445]">
                {[org.address, org.city, org.state, org.country]
                  .filter(Boolean)
                  .join(", ") || "Não informado"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resumo administrativo</CardTitle>
            <CardDescription>Membros e governança</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex items-center justify-between rounded-xl bg-[#F5F9FF] p-3 border border-[#E3EAF2]">
              <span className="flex items-center gap-2 text-xs text-[#8291A5]">
                <Users className="h-4 w-4 text-[#2196F3]" />
                Usuários ativos
              </span>
              <span className="font-bold text-[#263445]">{org.memberCount}</span>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Data de criação</p>
              <p className="font-medium text-[#263445]">
                {new Date(org.createdAt).toLocaleDateString("pt-BR")}
              </p>
            </div>
            <div>
              <p className="mb-2 text-xs text-[#8291A5]">
                Administradores (Owner / Admin)
              </p>
              <ul className="space-y-1.5">
                {org.admins.map((admin) => (
                  <li
                    key={admin.id}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="truncate font-medium text-[#263445]">
                      {admin.fullName}
                    </span>
                    <Badge variant="primary">{ROLE_LABELS[admin.role]}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Members List */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Membros da organização</CardTitle>
            <CardDescription>
              Lista completa de usuários associados e respectivas funções
            </CardDescription>
          </div>
          <Link href="/users">
            <Button variant="soft" size="sm">
              <ShieldCheck className="h-4 w-4" />
              Gerenciar em Usuários
            </Button>
          </Link>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-y border-[#E3EAF2] bg-[#F5F9FF] text-xs font-semibold uppercase tracking-wider text-[#8291A5]">
              <tr>
                <th className="px-5 py-3">Nome</th>
                <th className="px-5 py-3">E-mail</th>
                <th className="px-5 py-3">Função</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Entrada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3EAF2] bg-white">
              {org.members.map((member) => (
                <tr key={member.id} className="hover:bg-[#F5F9FF]/60">
                  <td className="px-5 py-3.5 font-medium text-[#263445]">
                    <Link
                      href={`/users/${member.userId}`}
                      className="hover:text-[#2196F3] hover:underline"
                    >
                      {member.fullName}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#8291A5]">
                    {member.email}
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge variant="primary">{ROLE_LABELS[member.role]}</Badge>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge
                      variant={
                        member.status === "active" ? "success" : "warning"
                      }
                    >
                      {member.status === "active"
                        ? "Ativo"
                        : member.status === "suspended"
                          ? "Suspenso"
                          : "Convidado"}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#8291A5]">
                    {new Date(member.joinedAt).toLocaleDateString("pt-BR")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
