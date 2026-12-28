"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { GitBranch, PauseCircle, PlayCircle, Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BranchItem } from "@/modules/branches/queries";
import { OrganizationSummary } from "@/modules/organizations/queries";
import {
  createBranchAction,
  softDeleteBranchAction,
  updateBranchStatusAction,
} from "@/modules/branches/actions";

interface BranchesManagerProps {
  branches: BranchItem[];
  organizations: OrganizationSummary[];
  defaultOrgId?: string | null;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export function BranchesManager({
  branches,
  organizations,
  defaultOrgId,
  canCreate,
  canEdit,
  canDelete,
}: BranchesManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showCreate, setShowCreate] = useState(false);
  const [organizationId, setOrganizationId] = useState(
    defaultOrgId || organizations[0]?.id || ""
  );
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createBranchAction({
        organizationId,
        name,
        slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        city: city || undefined,
        state: state || undefined,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setName("");
      setSlug("");
      setCity("");
      setState("");
      setShowCreate(false);
      setFeedback({ type: "ok", text: "Filial criada com sucesso." });
      router.refresh();
    });
  }

  function handleToggleStatus(branch: BranchItem) {
    const nextStatus = branch.status === "active" ? "suspended" : "active";
    startTransition(async () => {
      const res = await updateBranchStatusAction({
        branchId: branch.id,
        organizationId: branch.organizationId,
        status: nextStatus,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setFeedback({
        type: "ok",
        text: nextStatus === "suspended" ? "Filial suspensa." : "Filial reativada.",
      });
      router.refresh();
    });
  }

  function handleDelete(branch: BranchItem) {
    if (!confirm(`Confirmar exclusão lógica da filial "${branch.name}"?`)) return;
    startTransition(async () => {
      const res = await softDeleteBranchAction({
        branchId: branch.id,
        organizationId: branch.organizationId,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setFeedback({ type: "ok", text: "Filial removida." });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
            <GitBranch className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#263445]">Filiais da Organização</h2>
            <p className="text-xs text-[#8291A5]">
              Cada filial possui isolamento operacional estrito para seus usuários e ativos.
            </p>
          </div>
        </div>
        {canCreate && organizations.length > 0 && (
          <Button onClick={() => setShowCreate((v) => !v)} disabled={isPending}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nova Filial
          </Button>
        )}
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

      {showCreate && (
        <Card className="p-5">
          <h3 className="text-sm font-bold text-[#263445]">Cadastrar Nova Filial</h3>
          <form onSubmit={handleCreate} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {organizations.length > 1 && (
              <div>
                <label className="block text-xs font-medium text-[#263445]">Organização</label>
                <select
                  value={organizationId}
                  onChange={(e) => setOrganizationId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm focus:border-[#2196F3] focus:outline-none"
                >
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[#263445]">Nome da Filial</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Filial São Paulo"
                className="mt-1 w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm focus:border-[#2196F3] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#263445]">Slug</label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="filial-sp"
                className="mt-1 w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm focus:border-[#2196F3] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#263445]">Cidade / UF</label>
              <div className="mt-1 flex gap-2">
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="São Paulo"
                  className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm focus:border-[#2196F3] focus:outline-none"
                />
                <input
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="SP"
                  className="w-16 rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm focus:border-[#2196F3] focus:outline-none"
                />
              </div>
            </div>
            <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending}>
                Salvar Filial
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="p-5">
        {branches.length === 0 ? (
          <p className="text-sm text-[#8291A5]">Nenhuma filial cadastrada.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E3EAF2] text-xs uppercase text-[#8291A5]">
                  <th className="py-2.5 pr-4">Filial</th>
                  <th className="py-2.5 pr-4">Organização</th>
                  <th className="py-2.5 pr-4">Localidade</th>
                  <th className="py-2.5 pr-4">Usuários</th>
                  <th className="py-2.5 pr-4">Status</th>
                  {(canEdit || canDelete) && <th className="py-2.5 text-right">Ações</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAF2]">
                {branches.map((br) => (
                  <tr key={br.id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-[#263445]">{br.name}</p>
                      <p className="font-mono text-xs text-[#8291A5]">{br.slug}</p>
                    </td>
                    <td className="py-3 pr-4 text-[#607D8B]">{br.organizationName}</td>
                    <td className="py-3 pr-4 text-[#607D8B]">
                      {br.city ? `${br.city}${br.state ? `/${br.state}` : ""}` : "—"}
                    </td>
                    <td className="py-3 pr-4">{br.memberCount}</td>
                    <td className="py-3 pr-4">
                      <Badge variant={br.status === "active" ? "success" : "warning"}>
                        {br.status === "active" ? "Ativa" : "Suspensa"}
                      </Badge>
                    </td>
                    {(canEdit || canDelete) && (
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {canEdit && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isPending}
                              onClick={() => handleToggleStatus(br)}
                              title={br.status === "active" ? "Suspender" : "Reativar"}
                            >
                              {br.status === "active" ? (
                                <PauseCircle className="h-4 w-4 text-[#EF6C00]" />
                              ) : (
                                <PlayCircle className="h-4 w-4 text-[#2E7D32]" />
                              )}
                            </Button>
                          )}
                          {canDelete && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isPending}
                              onClick={() => handleDelete(br)}
                              title="Excluir"
                            >
                              <Trash2 className="h-4 w-4 text-[#C62828]" />
                            </Button>
                          )}
                        </div>
                      </td>
                    )}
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
