import { redirect } from "next/navigation";
import { FileText } from "lucide-react";
import { getAuthenticatedContext, hasContextPermission } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) redirect("/login");

  if (!ctx.user.isPlatformOwner && !hasContextPermission(ctx, "audit.view")) {
    redirect("/dashboard");
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  let query = supabase
    .from("audit_logs")
    .select(
      "id, actor_type, action, module, resource_id, created_at, profiles(full_name, email), organizations(name), branches(name)"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (!ctx.user.isPlatformOwner) {
    if (ctx.activeBranch) {
      query = query.eq("branch_id", ctx.activeBranch.id);
    } else if (ctx.activeOrganization) {
      query = query.eq("organization_id", ctx.activeOrganization.id);
    }
  }

  const { data: logs } = await query;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
          <FileText className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#263445]">Trilha de Auditoria</h2>
          <p className="text-xs text-[#8291A5]">
            Registros imutáveis filtrados pelo seu escopo hierárquico autorizado.
          </p>
        </div>
      </div>

      <Card className="p-5">
        {!logs || logs.length === 0 ? (
          <p className="text-sm text-[#8291A5]">Nenhum evento de auditoria registrado.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E3EAF2] text-xs uppercase text-[#8291A5]">
                  <th className="py-2.5 pr-4">Data/Hora</th>
                  <th className="py-2.5 pr-4">Ator</th>
                  <th className="py-2.5 pr-4">Escopo</th>
                  <th className="py-2.5 pr-4">Módulo</th>
                  <th className="py-2.5 pr-4">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAF2]">
                {logs.map((log: Record<string, unknown>) => {
                  const actor = Array.isArray(log.profiles) ? log.profiles[0] : log.profiles;
                  const org = Array.isArray(log.organizations) ? log.organizations[0] : log.organizations;
                  const br = Array.isArray(log.branches) ? log.branches[0] : log.branches;
                  return (
                    <tr key={String(log.id)}>
                      <td className="py-2.5 pr-4 whitespace-nowrap text-[#607D8B]">
                        {new Date(String(log.created_at)).toLocaleString("pt-BR")}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-[#263445]">
                        {(actor as Record<string, string>)?.full_name ||
                          (actor as Record<string, string>)?.email ||
                          "Sistema"}
                      </td>
                      <td className="py-2.5 pr-4 text-[#607D8B]">
                        {(org as Record<string, string>)?.name || "Plataforma"}
                        {(br as Record<string, string>)?.name
                          ? ` • ${(br as Record<string, string>).name}`
                          : ""}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs">{String(log.module)}</td>
                      <td className="py-2.5 pr-4">
                        <Badge variant="info">{String(log.action)}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
