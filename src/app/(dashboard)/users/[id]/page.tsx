import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, User } from "lucide-react";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { listScopedUsers } from "@/modules/users/queries";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function UserDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) redirect("/login");

  const { id } = await params;
  const { members } = await listScopedUsers();
  const userMemberships = members.filter((m) => m.userId === id || m.id === id);

  if (userMemberships.length === 0) notFound();
  const primary = userMemberships[0];

  return (
    <div className="space-y-6">
      <Link
        href="/users"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1976D2] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Voltar para Usuários
      </Link>

      <Card className="p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#263445]">{primary.fullName}</h2>
            <p className="text-xs text-[#8291A5]">{primary.email}</p>
          </div>
        </div>

        <div className="mt-5 space-y-2">
          <h3 className="text-xs font-semibold uppercase text-[#8291A5]">
            Vínculos Hierárquicos
          </h3>
          {userMemberships.map((m) => (
            <div
              key={`${m.memberType}-${m.id}`}
              className="flex items-center justify-between rounded-xl border border-[#E3EAF2] px-3 py-2 text-xs"
            >
              <div>
                <p className="font-semibold text-[#263445]">
                  {m.organizationName}
                  {m.branchName ? ` • ${m.branchName}` : " (Organização)"}
                </p>
                <p className="text-[#8291A5]">{m.roleName}</p>
              </div>
              <Badge variant={m.status === "active" ? "success" : "warning"}>
                {m.status === "active" ? "Ativo" : "Suspenso"}
              </Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
