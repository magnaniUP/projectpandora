import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Building2, Mail, User } from "lucide-react";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getUserDetails } from "@/modules/users/queries";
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

interface UserDetailsPageProps {
  params: Promise<{ id: string }>;
}

export default async function UserDetailsPage({ params }: UserDetailsPageProps) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login");
  }

  const { id } = await params;
  const user = await getUserDetails(id);

  if (!user) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2196F3] text-white">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#263445]">{user.fullName}</h2>
            <p className="flex items-center gap-1.5 text-xs text-[#8291A5]">
              <Mail className="h-3.5 w-3.5" />
              {user.email}
            </p>
          </div>
        </div>

        <Link href="/users">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Voltar aos usuários
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Organizações vinculadas</CardTitle>
          <CardDescription>
            Associações visíveis conforme suas permissões Multi-Tenant
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-y border-[#E3EAF2] bg-[#F5F9FF] text-xs font-semibold uppercase tracking-wider text-[#8291A5]">
                <tr>
                  <th className="px-4 py-3">Organização</th>
                  <th className="px-4 py-3">Função</th>
                  <th className="px-4 py-3">Status do vínculo</th>
                  <th className="px-4 py-3">Data de entrada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAF2]">
                {user.memberships.map((m) => (
                  <tr key={m.memberId} className="hover:bg-[#F5F9FF]/60">
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/organizations/${m.organizationId}`}
                        className="inline-flex items-center gap-2 font-semibold text-[#263445] hover:text-[#2196F3] hover:underline"
                      >
                        <Building2 className="h-4 w-4 text-[#2196F3]" />
                        {m.organizationName}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant="primary">{ROLE_LABELS[m.role]}</Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={m.status === "active" ? "success" : "warning"}
                      >
                        {m.status === "active"
                          ? "Ativo"
                          : m.status === "suspended"
                            ? "Suspenso"
                            : "Convidado"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#8291A5]">
                      {new Date(m.joinedAt).toLocaleDateString("pt-BR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
