"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { tryGetPublicAppUrl } from "@/lib/env";
import {
  AlertTriangle,
  ArrowUpDown,
  Ban,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Loader2,
  MailPlus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import {
  AuthorizedInvitationItem,
  AuthorizedMemberItem,
} from "@/modules/users/queries";
import {
  createInvitationAction,
  removeMemberAction,
  resendInvitationAction,
  revokeInvitationAction,
  toggleMemberStatusAction,
  updateMemberRoleAction,
} from "@/modules/users/actions";
import { AuthenticatedOrganization } from "@/lib/auth/session";
import {
  canManageTargetRole,
  hasPermission,
  ROLE_LABELS,
} from "@/lib/permissions";
import {
  InvitationStatus,
  MemberStatus,
  OrganizationRole,
} from "@/types/database";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { FeedbackBanner } from "@/components/shared/feedback-banner";
import { ConfirmModal } from "@/components/shared/confirm-modal";

interface UsersManagerProps {
  members: AuthorizedMemberItem[];
  invitations: AuthorizedInvitationItem[];
  organizations: AuthenticatedOrganization[];
  currentUserId: string;
  activeOrganizationId: string;
}

const PAGE_SIZE = 8;

const ALL_ROLES: OrganizationRole[] = [
  "owner",
  "admin",
  "manager",
  "technician",
  "analyst",
  "viewer",
];

const INVITE_STATUS_META: Record<
  InvitationStatus,
  { label: string; variant: "primary" | "success" | "warning" | "neutral" }
> = {
  pending: { label: "Pendente", variant: "primary" },
  accepted: { label: "Aceito", variant: "success" },
  expired: { label: "Expirado", variant: "warning" },
  revoked: { label: "Cancelado", variant: "neutral" },
};

export function UsersManager({
  members,
  invitations,
  organizations,
  currentUserId,
  activeOrganizationId,
}: UsersManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [tab, setTab] = useState<"members" | "invitations">("members");
  const [search, setSearch] = useState("");
  const [orgFilter, setOrgFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<"all" | OrganizationRole>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | MemberStatus>("all");
  const [sortBy, setSortBy] = useState<"created_desc" | "name_asc">("created_desc");
  const [page, setPage] = useState(1);

  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);
  const [generatedInviteLink, setGeneratedInviteLink] = useState<string | null>(
    null
  );
  const [copiedLink, setCopiedLink] = useState(false);

  // Modals
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteOrgId, setInviteOrgId] = useState(activeOrganizationId);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<OrganizationRole>("viewer");
  const [inviteError, setInviteError] = useState<string | null>(null);

  const [roleTarget, setRoleTarget] = useState<AuthorizedMemberItem | null>(null);
  const [nextRole, setNextRole] = useState<OrganizationRole>("viewer");

  const [statusTarget, setStatusTarget] = useState<AuthorizedMemberItem | null>(
    null
  );
  const [removeTarget, setRemoveTarget] = useState<AuthorizedMemberItem | null>(
    null
  );
  const [revokeInviteTarget, setRevokeInviteTarget] =
    useState<AuthorizedInvitationItem | null>(null);

  const orgRoleMap = useMemo(() => {
    const map = new Map<string, OrganizationRole>();
    for (const org of organizations) {
      map.set(org.id, org.role);
    }
    return map;
  }, [organizations]);

  const invitableOrgs = useMemo(
    () =>
      organizations.filter((org) =>
        hasPermission(org.role, "invitations:manage")
      ),
    [organizations]
  );

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = members.filter((m) => {
      const matchesQuery =
        !q ||
        m.fullName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q);
      const matchesOrg =
        orgFilter === "all" || m.organizationId === orgFilter;
      const matchesRole = roleFilter === "all" || m.role === roleFilter;
      const matchesStatus =
        statusFilter === "all" || m.status === statusFilter;
      return matchesQuery && matchesOrg && matchesRole && matchesStatus;
    });

    list.sort((a, b) => {
      if (sortBy === "name_asc") {
        return a.fullName.localeCompare(b.fullName, "pt-BR");
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return list;
  }, [members, search, orgFilter, roleFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedMembers = filteredMembers.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const filteredInvitations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invitations.filter((inv) => {
      const matchesQuery = !q || inv.email.toLowerCase().includes(q);
      const matchesOrg =
        orgFilter === "all" || inv.organizationId === orgFilter;
      return matchesQuery && matchesOrg;
    });
  }, [invitations, search, orgFilter]);

  function handleOpenInvite() {
    setInviteOrgId(invitableOrgs[0]?.id ?? activeOrganizationId);
    setInviteEmail("");
    setInviteRole("viewer");
    setInviteError(null);
    setInviteOpen(true);
  }

  function handleSendInvite(e: React.FormEvent) {
    e.preventDefault();
    setInviteError(null);

    startTransition(async () => {
      const res = await createInvitationAction({
        organizationId: inviteOrgId,
        email: inviteEmail,
        role: inviteRole,
      });

      if (!res.ok) {
        setInviteError(res.error);
        return;
      }

      const resolvedUrl = tryGetPublicAppUrl();
      const fullUrl =
        res.inviteUrl ||
        (resolvedUrl.ok ? `${resolvedUrl.url}${res.invitePath}` : null);

      if (!fullUrl) {
        setInviteError(
          res.urlConfigError ||
            (!resolvedUrl.ok ? resolvedUrl.error : "URL pública da aplicação não configurada.")
        );
        return;
      }

      setInviteOpen(false);
      setGeneratedInviteLink(fullUrl);
      setCopiedLink(false);
      setFeedback({
        variant: "success",
        message: "Convite registrado com sucesso. Compartilhe o link seguro abaixo com o usuário.",
      });
      setTab("invitations");
      router.refresh();
    });
  }

  function handleResendInvite(invitationId: string) {
    startTransition(async () => {
      const res = await resendInvitationAction(invitationId);
      if (!res.ok) {
        setFeedback({ variant: "error", message: res.error });
        return;
      }

      const resolvedUrl = tryGetPublicAppUrl();
      const fullUrl =
        res.inviteUrl ||
        (resolvedUrl.ok ? `${resolvedUrl.url}${res.invitePath}` : null);

      if (!fullUrl) {
        setFeedback({
          variant: "error",
          message:
            res.urlConfigError ||
            (!resolvedUrl.ok ? resolvedUrl.error : "URL pública da aplicação não configurada."),
        });
        return;
      }

      setGeneratedInviteLink(fullUrl);
      setCopiedLink(false);
      setFeedback({
        variant: "success",
        message: "Convite renovado com novo token e validade de 7 dias.",
      });
      router.refresh();
    });
  }

  function handleConfirmRevokeInvite() {
    if (!revokeInviteTarget) return;
    startTransition(async () => {
      const res = await revokeInvitationAction(revokeInviteTarget.id);
      setRevokeInviteTarget(null);
      if (!res.ok) {
        setFeedback({ variant: "error", message: res.error });
        return;
      }
      setFeedback({ variant: "success", message: "Convite cancelado." });
      router.refresh();
    });
  }

  function handleConfirmRoleChange() {
    if (!roleTarget) return;
    startTransition(async () => {
      const res = await updateMemberRoleAction(roleTarget.id, nextRole);
      setRoleTarget(null);
      if (!res.ok) {
        setFeedback({ variant: "error", message: res.error });
        return;
      }
      setFeedback({
        variant: "success",
        message: "Função do membro atualizada com sucesso.",
      });
      router.refresh();
    });
  }

  function handleConfirmToggleStatus() {
    if (!statusTarget) return;
    const nextStatus = statusTarget.status === "active" ? "suspended" : "active";
    startTransition(async () => {
      const res = await toggleMemberStatusAction(statusTarget.id, nextStatus);
      setStatusTarget(null);
      if (!res.ok) {
        setFeedback({ variant: "error", message: res.error });
        return;
      }
      setFeedback({
        variant: "success",
        message:
          nextStatus === "active"
            ? "Associação reativada."
            : "Associação suspensa.",
      });
      router.refresh();
    });
  }

  function handleConfirmRemove() {
    if (!removeTarget) return;
    startTransition(async () => {
      const res = await removeMemberAction(removeTarget.id);
      setRemoveTarget(null);
      if (!res.ok) {
        setFeedback({ variant: "error", message: res.error });
        return;
      }
      setFeedback({
        variant: "success",
        message: "Membro removido da organização (identidade global preservada).",
      });
      router.refresh();
    });
  }

  async function handleCopyInviteLink() {
    if (!generatedInviteLink) return;
    await navigator.clipboard.writeText(generatedInviteLink);
    setCopiedLink(true);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#263445]">
            Usuários, Membros e Convites
          </h2>
          <p className="mt-0.5 text-xs text-[#8291A5]">
            Gerencie associações, papéis de acesso e convites por organização.
          </p>
        </div>

        {invitableOrgs.length > 0 && (
          <Button variant="primary" onClick={handleOpenInvite}>
            <MailPlus className="h-4 w-4" />
            Convidar usuário
          </Button>
        )}
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.variant} message={feedback.message} />
      )}

      {generatedInviteLink && (
        <Card className="border-[#BBDEFB] bg-[#E3F2FD]/60">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1976D2]">
                Link seguro de convite gerado (válido por 7 dias)
              </p>
              <p className="mt-1 truncate font-mono text-xs text-[#263445]">
                {generatedInviteLink}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="primary" size="sm" onClick={handleCopyInviteLink}>
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar link
                  </>
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setGeneratedInviteLink(null)}
                aria-label="Fechar link"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E3EAF2]">
        <button
          type="button"
          onClick={() => setTab("members")}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
            tab === "members"
              ? "border-[#2196F3] text-[#1976D2]"
              : "border-transparent text-[#8291A5] hover:text-[#263445]"
          }`}
        >
          Membros ({members.length})
        </button>
        {invitableOrgs.length > 0 && (
          <button
            type="button"
            onClick={() => setTab("invitations")}
            className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
              tab === "invitations"
                ? "border-[#2196F3] text-[#1976D2]"
                : "border-transparent text-[#8291A5] hover:text-[#263445]"
            }`}
          >
            Convites ({invitations.length})
          </button>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Pesquisar por nome ou e-mail..."
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-3 text-sm text-[#263445] placeholder:text-[#8291A5] focus:border-[#2196F3] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={orgFilter}
                onChange={(e) => {
                  setOrgFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filtrar por organização"
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
              >
                <option value="all">Todas as organizações</option>
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
              </select>
            </div>

            {tab === "members" && (
              <>
                <div className="md:col-span-2">
                  <select
                    value={roleFilter}
                    onChange={(e) => {
                      setRoleFilter(e.target.value as "all" | OrganizationRole);
                      setPage(1);
                    }}
                    aria-label="Filtrar por função"
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  >
                    <option value="all">Todas funções</option>
                    {ALL_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {ROLE_LABELS[role]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value as "all" | MemberStatus);
                      setPage(1);
                    }}
                    aria-label="Filtrar por status"
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  >
                    <option value="all">Todos status</option>
                    <option value="active">Ativo</option>
                    <option value="suspended">Suspenso</option>
                  </select>
                </div>

                <div className="md:col-span-1">
                  <button
                    type="button"
                    onClick={() =>
                      setSortBy((s) =>
                        s === "created_desc" ? "name_asc" : "created_desc"
                      )
                    }
                    title="Alternar ordenação"
                    className="flex h-9 w-full items-center justify-center rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] text-[#263445] hover:bg-[#E3F2FD] cursor-pointer"
                  >
                    <ArrowUpDown className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Members Table */}
      {tab === "members" ? (
        paginatedMembers.length === 0 ? (
          <EmptyState
            title="Nenhum membro encontrado"
            description="Ajuste os filtros ou convide novos usuários para suas organizações."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E3EAF2] bg-[#F5F9FF] text-xs font-semibold uppercase tracking-wider text-[#8291A5]">
                  <tr>
                    <th className="px-5 py-3.5">Usuário</th>
                    <th className="px-5 py-3.5">Organização</th>
                    <th className="px-5 py-3.5">Função</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Criado em</th>
                    <th className="px-5 py-3.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3EAF2] bg-white">
                  {paginatedMembers.map((member) => {
                    const actorRole = orgRoleMap.get(member.organizationId);
                    const isSelf = member.userId === currentUserId;
                    const canManage =
                      hasPermission(actorRole, "members:manage") &&
                      member.organizationStatus === "active" &&
                      actorRole &&
                      canManageTargetRole(actorRole, member.role);

                    return (
                      <tr key={member.id} className="hover:bg-[#F5F9FF]/60">
                        <td className="px-5 py-4">
                          <Link
                            href={`/users/${member.userId}`}
                            className="font-semibold text-[#263445] hover:text-[#2196F3] hover:underline"
                          >
                            {member.fullName}
                          </Link>
                          <p className="text-xs text-[#8291A5]">{member.email}</p>
                        </td>
                        <td className="px-5 py-4 text-xs font-medium text-[#263445]">
                          {member.organizationName}
                        </td>
                        <td className="px-5 py-4">
                          <Badge variant="primary">
                            {ROLE_LABELS[member.role]}
                          </Badge>
                        </td>
                        <td className="px-5 py-4">
                          <Badge
                            variant={
                              member.status === "active" ? "success" : "warning"
                            }
                          >
                            {member.status === "active" ? "Ativo" : "Suspenso"}
                          </Badge>
                        </td>
                        <td className="px-5 py-4 text-xs text-[#8291A5]">
                          {new Date(member.joinedAt).toLocaleDateString("pt-BR")}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <Link href={`/users/${member.userId}`}>
                              <Button
                                variant="ghost"
                                size="icon"
                                title="Detalhes do usuário"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </Link>

                            {canManage && !isSelf && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title="Alterar função"
                                  onClick={() => {
                                    setRoleTarget(member);
                                    setNextRole(member.role);
                                  }}
                                >
                                  <Shield className="h-4 w-4 text-[#2196F3]" />
                                </Button>

                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title={
                                    member.status === "active"
                                      ? "Suspender associação"
                                      : "Reativar associação"
                                  }
                                  onClick={() => setStatusTarget(member)}
                                >
                                  {member.status === "active" ? (
                                    <Ban className="h-4 w-4 text-[#EF6C00]" />
                                  ) : (
                                    <UserCheck className="h-4 w-4 text-[#2E7D32]" />
                                  )}
                                </Button>

                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title="Remover da organização"
                                  onClick={() => setRemoveTarget(member)}
                                >
                                  <Trash2 className="h-4 w-4 text-[#C62828]" />
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[#E3EAF2] px-5 py-3 text-xs text-[#8291A5]">
                <span>
                  Mostrando {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filteredMembers.length)} de{" "}
                  {filteredMembers.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Próxima
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </Card>
        )
      ) : filteredInvitations.length === 0 ? (
        <EmptyState
          title="Nenhum convite registrado"
          description="Envie convites para adicionar novos membros às suas organizações."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E3EAF2] bg-[#F5F9FF] text-xs font-semibold uppercase tracking-wider text-[#8291A5]">
                <tr>
                  <th className="px-5 py-3.5">E-mail convidado</th>
                  <th className="px-5 py-3.5">Organização</th>
                  <th className="px-5 py-3.5">Função</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Expira em</th>
                  <th className="px-5 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAF2] bg-white">
                {filteredInvitations.map((inv) => {
                  const meta = INVITE_STATUS_META[inv.status];
                  return (
                    <tr key={inv.id} className="hover:bg-[#F5F9FF]/60">
                      <td className="px-5 py-4 font-medium text-[#263445]">
                        {inv.email}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#263445]">
                        {inv.organizationName}
                      </td>
                      <td className="px-5 py-4">
                        <Badge variant="primary">{ROLE_LABELS[inv.role]}</Badge>
                      </td>
                      <td className="px-5 py-4">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </td>
                      <td className="px-5 py-4 text-xs text-[#8291A5]">
                        {new Date(inv.expiresAt).toLocaleDateString("pt-BR")}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          {(inv.status === "pending" ||
                            inv.status === "expired") && (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Reenviar / renovar convite"
                              onClick={() => handleResendInvite(inv.id)}
                              disabled={isPending}
                            >
                              <RefreshCw className="h-4 w-4 text-[#2196F3]" />
                            </Button>
                          )}
                          {inv.status === "pending" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Cancelar convite"
                              onClick={() => setRevokeInviteTarget(inv)}
                              disabled={isPending}
                            >
                              <XCircle className="h-4 w-4 text-[#C62828]" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Invite Modal */}
      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
              <h3 className="text-base font-bold text-[#263445]">
                Convidar usuário
              </h3>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-lg p-1 text-[#8291A5] hover:bg-[#F5F9FF] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {inviteError && (
              <div className="mt-4">
                <FeedbackBanner variant="error" message={inviteError} />
              </div>
            )}

            <form onSubmit={handleSendInvite} className="mt-4 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#263445]">
                  Organização *
                </label>
                <select
                  value={inviteOrgId}
                  onChange={(e) => setInviteOrgId(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                >
                  {invitableOrgs.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#263445]">
                  E-mail do convidado *
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colaborador@empresa.com.br"
                  className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#263445]">
                  Função inicial *
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) =>
                    setInviteRole(e.target.value as OrganizationRole)
                  }
                  className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                >
                  {ALL_ROLES.filter((role) => {
                    const actorRole = orgRoleMap.get(inviteOrgId);
                    return actorRole ? canManageTargetRole(actorRole, role) : false;
                  }).map((role) => (
                    <option key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </option>
                  ))}
                </select>
                {(inviteRole === "owner" || inviteRole === "admin") && (
                  <div className="mt-2 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      <strong>Atenção Multi-Tenant:</strong> Convidar um{" "}
                      <strong>{ROLE_LABELS[inviteRole]}</strong> por aqui
                      adiciona o usuário dentro da{" "}
                      <strong>mesma organização</strong> selecionada
                      (compartilhando todos os dados dela). Para criar uma nova
                      empresa isolada com seu próprio proprietário, utilize{" "}
                      <Link
                        href="/organizations"
                        className="font-semibold underline hover:text-amber-950"
                      >
                        Organizações → Nova Organização
                      </Link>
                      .
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#E3EAF2] pt-4">
                <Button
                  variant="outline"
                  onClick={() => setInviteOpen(false)}
                  disabled={isPending}
                >
                  Cancelar
                </Button>
                <Button type="submit" variant="primary" disabled={isPending}>
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Gerando...
                    </>
                  ) : (
                    "Gerar convite"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Role Change Modal */}
      {roleTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-[#263445]">
              Alterar função do membro
            </h3>
            <p className="mt-1 text-xs text-[#8291A5]">
              {roleTarget.fullName} — {roleTarget.organizationName}
            </p>

            <div className="mt-4 space-y-1">
              <label className="text-xs font-semibold text-[#263445]">
                Nova função
              </label>
              <select
                value={nextRole}
                onChange={(e) =>
                  setNextRole(e.target.value as OrganizationRole)
                }
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
              >
                {ALL_ROLES.filter((role) => {
                  const actorRole = orgRoleMap.get(roleTarget.organizationId);
                  return actorRole ? canManageTargetRole(actorRole, role) : false;
                }).map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setRoleTarget(null)}
                disabled={isPending}
              >
                Cancelar
              </Button>
              <Button
                variant="primary"
                onClick={handleConfirmRoleChange}
                disabled={isPending}
              >
                {isPending ? "Salvando..." : "Salvar função"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Suspend / Reactivate Confirm */}
      <ConfirmModal
        open={Boolean(statusTarget)}
        title={
          statusTarget?.status === "active"
            ? "Suspender associação?"
            : "Reativar associação?"
        }
        description={
          statusTarget?.status === "active"
            ? `${statusTarget?.fullName} perderá temporariamente o acesso à organização ${statusTarget?.organizationName}.`
            : `${statusTarget?.fullName} voltará a ter acesso à organização ${statusTarget?.organizationName}.`
        }
        confirmLabel={
          statusTarget?.status === "active" ? "Suspender" : "Reativar"
        }
        destructive={statusTarget?.status === "active"}
        loading={isPending}
        onConfirm={handleConfirmToggleStatus}
        onCancel={() => setStatusTarget(null)}
      />

      {/* Remove Member Confirm */}
      <ConfirmModal
        open={Boolean(removeTarget)}
        title="Remover membro da organização?"
        description={`O vínculo de ${removeTarget?.fullName} com ${removeTarget?.organizationName} será removido. Sua identidade global no sistema será preservada.`}
        confirmLabel="Remover vínculo"
        destructive
        loading={isPending}
        onConfirm={handleConfirmRemove}
        onCancel={() => setRemoveTarget(null)}
      />

      {/* Revoke Invite Confirm */}
      <ConfirmModal
        open={Boolean(revokeInviteTarget)}
        title="Cancelar convite pendente?"
        description={`O convite enviado para ${revokeInviteTarget?.email} será invalidado imediatamente.`}
        confirmLabel="Cancelar convite"
        destructive
        loading={isPending}
        onConfirm={handleConfirmRevokeInvite}
        onCancel={() => setRevokeInviteTarget(null)}
      />
    </div>
  );
}
