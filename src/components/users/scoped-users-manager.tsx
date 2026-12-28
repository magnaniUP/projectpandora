"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Mail,
  PauseCircle,
  PlayCircle,
  Plus,
  Sliders,
  Trash2,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  PermissionOption,
  PendingInvitationItem,
  RoleOption,
  ScopedMemberItem,
} from "@/modules/users/queries";
import { OrganizationSummary } from "@/modules/organizations/queries";
import { BranchItem } from "@/modules/branches/queries";
import {
  createScopedInvitationAction,
  revokeScopedInvitationAction,
  setMemberPermissionOverrideAction,
  updateScopedMemberRoleAction,
  updateScopedMemberStatusAction,
} from "@/modules/users/actions";

interface ScopedUsersManagerProps {
  members: ScopedMemberItem[];
  invitations: PendingInvitationItem[];
  roles: RoleOption[];
  permissions: PermissionOption[];
  organizations: OrganizationSummary[];
  branches: BranchItem[];
  activeScope: "platform" | "organization" | "branch";
  activeOrganizationId?: string | null;
  activeBranchId?: string | null;
  canCreate: boolean;
  canManage: boolean;
}

export function ScopedUsersManager({
  members,
  invitations,
  roles,
  permissions,
  organizations,
  branches,
  activeScope,
  activeOrganizationId,
  activeBranchId,
  canCreate,
  canManage,
}: ScopedUsersManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showInvite, setShowInvite] = useState(false);
  const [email, setEmail] = useState("");
  const [targetType, setTargetType] = useState<"organization_member" | "branch_member">(
    activeScope === "branch" ? "branch_member" : "organization_member"
  );
  const [orgId, setOrgId] = useState(activeOrganizationId || organizations[0]?.id || "");
  const [branchId, setBranchId] = useState(activeBranchId || branches[0]?.id || "");
  const [roleId, setRoleId] = useState("");
  const [editingMember, setEditingMember] = useState<ScopedMemberItem | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);

  const availableBranches = branches.filter((b) => !orgId || b.organizationId === orgId);
  const availableRoles = roles.filter(
    (r) => r.scope === (targetType === "organization_member" ? "organization" : "branch")
  );
  const effectiveRoleId = availableRoles.some((r) => r.id === roleId)
    ? roleId
    : availableRoles[0]?.id || "";

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setInviteUrl(null);
    startTransition(async () => {
      const res = await createScopedInvitationAction({
        email,
        organizationId: orgId,
        branchId: targetType === "branch_member" ? branchId : null,
        targetType,
        roleId: effectiveRoleId,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setEmail("");
      setShowInvite(false);
      setInviteUrl(res.inviteUrl);
      setFeedback({ type: "ok", text: "Convite criado com sucesso." });
      router.refresh();
    });
  }

  function handleToggleStatus(m: ScopedMemberItem) {
    const nextStatus = m.status === "active" ? "suspended" : "active";
    startTransition(async () => {
      const res = await updateScopedMemberStatusAction({
        memberId: m.id,
        memberType: m.memberType,
        organizationId: m.organizationId,
        branchId: m.branchId,
        status: nextStatus,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setFeedback({
        type: "ok",
        text: nextStatus === "suspended" ? "Usuário suspenso." : "Usuário reativado.",
      });
      router.refresh();
    });
  }

  function handleRoleChange(m: ScopedMemberItem, newRoleId: string) {
    startTransition(async () => {
      const res = await updateScopedMemberRoleAction({
        memberId: m.id,
        memberType: m.memberType,
        organizationId: m.organizationId,
        branchId: m.branchId,
        roleId: newRoleId,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setFeedback({ type: "ok", text: "Perfil de acesso atualizado." });
      router.refresh();
    });
  }

  function handleOverrideChange(
    m: ScopedMemberItem,
    permissionId: string,
    effect: "allow" | "deny" | "inherit"
  ) {
    startTransition(async () => {
      const res = await setMemberPermissionOverrideAction({
        memberId: m.id,
        memberType: m.memberType,
        organizationId: m.organizationId,
        branchId: m.branchId,
        permissionId,
        effect,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      router.refresh();
    });
  }

  function handleRevokeInvite(id: string) {
    startTransition(async () => {
      const res = await revokeScopedInvitationAction(id);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setFeedback({ type: "ok", text: "Convite revogado." });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#263445]">Usuários e Permissões (RBAC)</h2>
            <p className="text-xs text-[#8291A5]">
              Gerencie responsáveis da organização, usuários de filiais e permissões individuais.
            </p>
          </div>
        </div>
        {canCreate && (
          <Button onClick={() => setShowInvite((v) => !v)} disabled={isPending}>
            <Plus className="mr-1.5 h-4 w-4" />
            Convidar Usuário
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

      {inviteUrl && (
        <div className="rounded-xl border border-[#BBDEFB] bg-[#E3F2FD] px-4 py-3 text-xs text-[#1565C0]">
          <p className="font-semibold">Link seguro de convite gerado:</p>
          <p className="mt-1 break-all font-mono">{inviteUrl}</p>
        </div>
      )}

      {showInvite && (
        <Card className="p-5">
          <h3 className="text-sm font-bold text-[#263445]">Enviar Convite</h3>
          <form onSubmit={handleInvite} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-[#263445]">E-mail</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@empresa.com"
                className="mt-1 w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm focus:border-[#2196F3] focus:outline-none"
              />
            </div>

            {activeScope !== "branch" && (
              <div>
                <label className="block text-xs font-medium text-[#263445]">Nível do Vínculo</label>
                <select
                  value={targetType}
                  onChange={(e) =>
                    setTargetType(e.target.value as "organization_member" | "branch_member")
                  }
                  className="mt-1 w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm focus:border-[#2196F3] focus:outline-none"
                >
                  <option value="organization_member">Responsável da Organização</option>
                  <option value="branch_member">Usuário de Filial</option>
                </select>
              </div>
            )}

            {organizations.length > 1 && (
              <div>
                <label className="block text-xs font-medium text-[#263445]">Organização</label>
                <select
                  value={orgId}
                  onChange={(e) => setOrgId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm focus:border-[#2196F3] focus:outline-none"
                >
                  {organizations.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {targetType === "branch_member" && (
              <div>
                <label className="block text-xs font-medium text-[#263445]">Filial</label>
                <select
                  required
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm focus:border-[#2196F3] focus:outline-none"
                >
                  {availableBranches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#263445]">Perfil de Acesso</label>
              <select
                required
                value={effectiveRoleId}
                onChange={(e) => setRoleId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm focus:border-[#2196F3] focus:outline-none"
              >
                {availableRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowInvite(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending}>
                Gerar Convite
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Lista de Membros */}
      <Card className="p-5">
        <h3 className="text-sm font-bold text-[#263445] mb-4">Usuários Vinculados</h3>
        {members.length === 0 ? (
          <p className="text-sm text-[#8291A5]">Nenhum usuário encontrado neste escopo.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E3EAF2] text-xs uppercase text-[#8291A5]">
                  <th className="py-2.5 pr-4">Usuário</th>
                  <th className="py-2.5 pr-4">Escopo</th>
                  <th className="py-2.5 pr-4">Perfil</th>
                  <th className="py-2.5 pr-4">Status</th>
                  {canManage && <th className="py-2.5 text-right">Ações</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAF2]">
                {members.map((m) => (
                  <tr key={`${m.memberType}-${m.id}`}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-[#263445]">{m.fullName}</p>
                      <p className="text-xs text-[#8291A5]">{m.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#607D8B]">
                      {m.memberType === "organization"
                        ? `${m.organizationName} (Organização)`
                        : `${m.organizationName} • ${m.branchName}`}
                    </td>
                    <td className="py-3 pr-4">
                      {canManage ? (
                        <select
                          value={m.roleId || ""}
                          disabled={isPending}
                          onChange={(e) => handleRoleChange(m, e.target.value)}
                          className="rounded-lg border border-[#E3EAF2] px-2 py-1 text-xs"
                        >
                          {roles
                            .filter((r) => r.scope === m.memberType)
                            .map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name}
                              </option>
                            ))}
                        </select>
                      ) : (
                        <Badge variant="info">{m.roleName}</Badge>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant={m.status === "active" ? "success" : "warning"}>
                        {m.status === "active" ? "Ativo" : "Suspenso"}
                      </Badge>
                    </td>
                    {canManage && (
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isPending}
                            onClick={() =>
                              setEditingMember(editingMember?.id === m.id ? null : m)
                            }
                            title="Permissões individuais"
                          >
                            <Sliders className="h-4 w-4 text-[#1976D2]" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isPending}
                            onClick={() => handleToggleStatus(m)}
                            title={m.status === "active" ? "Suspender" : "Reativar"}
                          >
                            {m.status === "active" ? (
                              <PauseCircle className="h-4 w-4 text-[#EF6C00]" />
                            ) : (
                              <PlayCircle className="h-4 w-4 text-[#2E7D32]" />
                            )}
                          </Button>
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

      {/* Painel de Permissões Individuais (Overrides Granulares) */}
      {editingMember && (
        <Card className="p-5 border-[#BBDEFB]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#263445]">
                Permissões Individuais — {editingMember.fullName}
              </h3>
              <p className="text-xs text-[#8291A5]">
                Sobrescreva permissões específicas além do perfil {editingMember.roleName}.
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setEditingMember(null)}>
              Fechar
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-80 overflow-y-auto pr-1">
            {permissions
              .filter(
                (p) => editingMember.memberType === "organization" || p.scope === "branch"
              )
              .map((p) => {
                const current =
                  editingMember.overrides.find((o) => o.permissionId === p.id)?.effect ||
                  "inherit";
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-lg border border-[#E3EAF2] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-mono font-semibold text-[#263445] truncate">
                        {p.code}
                      </p>
                      <p className="text-[11px] text-[#8291A5] truncate">{p.description}</p>
                    </div>
                    <select
                      value={current}
                      disabled={isPending}
                      onChange={(e) =>
                        handleOverrideChange(
                          editingMember,
                          p.id,
                          e.target.value as "allow" | "deny" | "inherit"
                        )
                      }
                      className="rounded border border-[#E3EAF2] px-1.5 py-1 text-[11px]"
                    >
                      <option value="inherit">Herdar</option>
                      <option value="allow">Permitir</option>
                      <option value="deny">Negar</option>
                    </select>
                  </div>
                );
              })}
          </div>
        </Card>
      )}

      {/* Convites Pendentes */}
      {invitations.length > 0 && (
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <Mail className="h-4 w-4 text-[#2196F3]" />
            <h3 className="text-sm font-bold text-[#263445]">Convites Pendentes</h3>
          </div>
          <div className="space-y-2">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E3EAF2] px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#263445]">{inv.email}</p>
                  <p className="text-[#8291A5]">
                    {inv.organizationName}
                    {inv.branchName ? ` • ${inv.branchName}` : " (Organização)"} —{" "}
                    {inv.roleName}
                  </p>
                </div>
                {canManage && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => handleRevokeInvite(inv.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-[#C62828]" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
