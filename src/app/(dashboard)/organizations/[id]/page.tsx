import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Building2, GitBranch } from "lucide-react";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getOrganizationById } from "@/modules/organizations/queries";
import { listAccessibleBranches } from "@/modules/branches/queries";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function OrganizationDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) redirect("/login");

  const { id } = await params;
  const [org, branches] = await Promise.all([
    getOrganizationById(id),
    listAccessibleBranches(id),
  ]);

  if (!org) notFound();

  return (
    <div className="space-y-6">
      <Link
        href="/organizations"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1976D2] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Voltar para Organizações
      </Link>

      <Card className="p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#263445]">{org.name}</h2>
              <p className="font-mono text-xs text-[#8291A5]">{org.slug}</p>
            </div>
          </div>
          <Badge variant={org.status === "active" ? "success" : "warning"}>
            {org.status === "active" ? "Ativa" : "Suspensa"}
          </Badge>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3 text-[#607D8B]">
          <div>
            <span className="font-semibold text-[#263445]">Razão Social:</span>{" "}
            {org.legalName || "—"}
          </div>
          <div>
            <span className="font-semibold text-[#263445]">CNPJ / Tax ID:</span>{" "}
            {org.taxId || "—"}
          </div>
          <div>
            <span className="font-semibold text-[#263445]">E-mail:</span>{" "}
            {org.email || "—"}
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <GitBranch className="h-4 w-4 text-[#2196F3]" />
          <h3 className="text-sm font-bold text-[#263445]">
            Filiais ({branches.length})
          </h3>
        </div>
        {branches.length === 0 ? (
          <p className="text-xs text-[#8291A5]">Nenhuma filial cadastrada.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {branches.map((br) => (
              <div
                key={br.id}
                className="rounded-xl border border-[#E3EAF2] p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#263445]">{br.name}</span>
                  <Badge variant={br.status === "active" ? "success" : "warning"}>
                    {br.status === "active" ? "Ativa" : "Suspensa"}
                  </Badge>
                </div>
                <p className="mt-1 text-[#8291A5]">
                  {br.city ? `${br.city}${br.state ? `/${br.state}` : ""}` : br.slug}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
