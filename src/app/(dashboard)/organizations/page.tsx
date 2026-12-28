import { redirect } from "next/navigation";
import { getAuthenticatedContext, hasContextPermission } from "@/lib/auth/session";
import { listOrganizations } from "@/modules/organizations/queries";
import { listAccessibleBranches } from "@/modules/branches/queries";
import { SuperAdminPanel } from "@/components/super-admin/super-admin-panel";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2 } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function OrganizationsPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) redirect("/login");

  if (ctx.user.isPlatformOwner) {
    const [organizations, branches] = await Promise.all([
      listOrganizations(),
      listAccessibleBranches(),
    ]);
    return (
      <SuperAdminPanel
        organizations={organizations}
        branches={branches}
        totalUsers={organizations.reduce((acc, o) => acc + o.memberCount, 0)}
      />
    );
  }

  if (!hasContextPermission(ctx, "organizations.view")) {
    redirect("/dashboard");
  }

  const organizations = await listOrganizations();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
          <Building2 className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#263445]">Minha Organização</h2>
          <p className="text-xs text-[#8291A5]">
            Dados cadastrais e resumo de filiais da organização ativa.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {organizations.map((org) => (
          <Card key={org.id} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-[#263445]">{org.name}</h3>
                  <Badge variant={org.status === "active" ? "success" : "warning"}>
                    {org.status === "active" ? "Ativa" : "Suspensa"}
                  </Badge>
                </div>
                <p className="mt-1 font-mono text-xs text-[#8291A5]">{org.slug}</p>
              </div>
              <Link
                href={`/organizations/${org.id}`}
                className="rounded-xl border border-[#E3EAF2] px-3 py-2 text-xs font-semibold text-[#1976D2] hover:bg-[#F5F9FF]"
              >
                Ver Detalhes
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
