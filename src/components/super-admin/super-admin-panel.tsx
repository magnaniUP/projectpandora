"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  GitBranch,
  LogIn,
  PauseCircle,
  PlayCircle,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OrganizationSummary } from "@/modules/organizations/queries";
import { BranchItem } from "@/modules/branches/queries";
import {
  createOrganizationAction,
  softDeleteOrganizationAction,
  updateOrganizationAction,
} from "@/modules/organizations/actions";
import { switchActiveScopeAction } from "@/lib/auth/actions";

interface SuperAdminPanelProps {
  organizations: OrganizationSummary[];
  branches: BranchItem[];
  totalUsers: number;
}

export function SuperAdminPanel({
  organizations,
  branches,
  totalUsers,
}: SuperAdminPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [lastInviteUrl, setLastInviteUrl] = useState<string | null>(null);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setLastInviteUrl(null);
    startTransition(async () => {
      const res = await createOrganizationAction({
        name,
        slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        adminEmail: adminEmail || undefined,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setName("");
      setSlug("");
      setAdminEmail("");
      setShowCreate(false);
      setLastInviteUrl(res.inviteUrl ?? null);
      setFeedback({ type: "ok", text: "Organização criada com sucesso." });
      router.refresh();
    });
  }

  function handleToggleStatus(org: OrganizationSummary) {
    const nextStatus = org.status === "active" ? "suspended" : "active";
    startTransition(async () => {
      const res = await updateOrganizationAction(org.id, { status: nextStatus });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setFeedback({
        type: "ok",
        text: nextStatus === "suspended" ? "Organização suspensa." : "Organização reativada.",
      });
      router.refresh();
    });
  }

  function handleDelete(org: OrganizationSummary) {
    if (!confirm(`Confirmar exclusão lógica da organização "${org.name}"?`)) return;
    startTransition(async () => {
      const res = await softDeleteOrganizationAction(org.id);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setFeedback({ type: "ok", text: "Organização removida." });
      router.refresh();
    });
  }

  function handleAccessOrg(orgId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await switchActiveScopeAction({
        scope: "organization",
        organizationId: orgId,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="border-[#BBDEFB] bg-gradient-to-r from-[#E3F2FD] to-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1976D2] text-white shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#263445]">
                Painel Super Admin (Platform Owner)
              </h2>
              <p className="text-xs text-[#607D8B]">
                Controle global de organizações, filiais, usuários e auditoria da plataforma.
              </p>
            </div>
          </div>
          <Button onClick={() => setShowCreate((v) => !v)} disabled={isPending}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nova Organização
          </Button>
        </div>
      </Card>

      {/* KPIs Globais */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#8291A5]">Organizações</p>
              <p className="mt-1 text-2xl font-bold text-[#263445]">{organizations.length}</p>
            </div>
            <Building2 className="h-8 w-8 text-[#2196F3]/80" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#8291A5]">Filiais Cadastradas</p>
              <p className="mt-1 text-2xl font-bold text-[#263445]">{branches.length}</p>
            </div>
            <GitBranch className="h-8 w-8 text-[#2196F3]/80" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#8291A5]">Usuários na Plataforma</p>
              <p className="mt-1 text-2xl font-bold text-[#263445]">{totalUsers}</p>
            </div>
            <Users className="h-8 w-8 text-[#2196F3]/80" />
          </div>
        </Card>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "ok"
              ? "border-[#C8E6C9] bg-[#E8F5E9] text-[#2E7D32]"
              : "border-[#FFCDD2] bg-[#FFEBEE] text-[#C62828]"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {lastInviteUrl && (
        <div className="rounded-xl border border-[#BBDEFB] bg-[#E3F2FD] px-4 py-3 text-xs text-[#1565C0]">
          <p className="font-semibold">Link de convite gerado para o administrador da organização:</p>
          <p className="mt-1 break-all font-mono">{lastInviteUrl}</p>
        </div>
      )}

      {showCreate && (
        <Card className="p-5">
          <h3 className="text-sm font-bold text-[#263445]">Cadastrar Nova Organização</h3>
          <form onSubmit={handleCreate} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#263445]">Nome da Empresa</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Empresa ABC"
                className="mt-1 w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm focus:border-[#2196F3] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#263445]">Slug</label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="empresa-abc"
                className="mt-1 w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm focus:border-[#2196F3] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#263445]">
                E-mail do Admin Inicial (opcional)
              </label>
              <input
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@empresa.com"
                className="mt-1 w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm focus:border-[#2196F3] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-3 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending}>
                Criar Organização
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Lista de Organizações */}
      <Card className="p-5">
        <h3 className="text-sm font-bold text-[#263445] mb-4">Organizações da Plataforma</h3>
        {organizations.length === 0 ? (
          <p className="text-sm text-[#8291A5]">Nenhuma organização cadastrada ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E3EAF2] text-xs uppercase text-[#8291A5]">
                  <th className="py-2.5 pr-4">Organização</th>
                  <th className="py-2.5 pr-4">Slug</th>
                  <th className="py-2.5 pr-4">Filiais</th>
                  <th className="py-2.5 pr-4">Admins Org</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAF2]">
                {organizations.map((org) => (
                  <tr key={org.id}>
                    <td className="py-3 pr-4 font-semibold text-[#263445]">{org.name}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#607D8B]">{org.slug}</td>
                    <td className="py-3 pr-4">{org.branchCount}</td>
                    <td className="py-3 pr-4">{org.memberCount}</td>
                    <td className="py-3 pr-4">
                      <Badge variant={org.status === "active" ? "success" : "warning"}>
                        {org.status === "active" ? "Ativa" : "Suspensa"}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => handleAccessOrg(org.id)}
                          title="Acessar organização"
                        >
                          <LogIn className="mr-1 h-3.5 w-3.5 text-[#1976D2]" />
                          Acessar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => handleToggleStatus(org)}
                          title={org.status === "active" ? "Suspender" : "Reativar"}
                        >
                          {org.status === "active" ? (
                            <PauseCircle className="h-4 w-4 text-[#EF6C00]" />
                          ) : (
                            <PlayCircle className="h-4 w-4 text-[#2E7D32]" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => handleDelete(org)}
                          title="Excluir"
                        >
                          <Trash2 className="h-4 w-4 text-[#C62828]" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
