"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { tryGetPublicAppUrl } from "@/lib/env";
import {
  ArrowUpDown,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  Eye,
  Loader2,
  Plus,
  Power,
  Search,
  Users,
  X,
} from "lucide-react";
import { OrganizationListItem } from "@/modules/organizations/queries";
import {
  createOrganizationAction,
  OrganizationFormPayload,
  toggleOrganizationStatusAction,
  updateOrganizationAction,
} from "@/modules/organizations/actions";
import { hasPermission, ROLE_LABELS } from "@/lib/permissions";
import { OrganizationRole, OrganizationStatus } from "@/types/database";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { FeedbackBanner } from "@/components/shared/feedback-banner";
import { ConfirmModal } from "@/components/shared/confirm-modal";

interface OrganizationsManagerProps {
  organizations: OrganizationListItem[];
  activeRole: OrganizationRole;
}

const PAGE_SIZE = 8;

const STATUS_META: Record<
  OrganizationStatus,
  { label: string; variant: "success" | "warning" | "neutral" }
> = {
  active: { label: "Ativa", variant: "success" },
  suspended: { label: "Suspensa", variant: "warning" },
  inactive: { label: "Inativa", variant: "neutral" },
};

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const EMPTY_FORM: OrganizationFormPayload = {
  name: "",
  slug: "",
  legalName: "",
  taxId: "",
  email: "",
  phone: "",
  website: "",
  address: "",
  city: "",
  state: "",
  country: "Brasil",
  status: "active",
};

export function OrganizationsManager({
  organizations,
  activeRole,
}: OrganizationsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | OrganizationStatus>("all");
  const [sortBy, setSortBy] = useState<"created_desc" | "name_asc" | "members_desc">("created_desc");
  const [page, setPage] = useState(1);

  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<OrganizationListItem | null>(null);
  const [form, setForm] = useState<OrganizationFormPayload>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [ownerInviteLink, setOwnerInviteLink] = useState<string | null>(null);
  const [copiedOwnerLink, setCopiedOwnerLink] = useState(false);

  const [toggleTarget, setToggleTarget] = useState<OrganizationListItem | null>(null);

  const canCreate = hasPermission(activeRole, "org:manage");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = organizations.filter((org) => {
      const matchesQuery =
        !query ||
        org.name.toLowerCase().includes(query) ||
        org.slug.toLowerCase().includes(query) ||
        (org.legalName?.toLowerCase().includes(query) ?? false);
      const matchesStatus =
        statusFilter === "all" || org.status === statusFilter;
      return matchesQuery && matchesStatus;
    });

    list.sort((a, b) => {
      if (sortBy === "name_asc") return a.name.localeCompare(b.name, "pt-BR");
      if (sortBy === "members_desc") return b.memberCount - a.memberCount;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return list;
  }, [organizations, search, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  function openCreateModal() {
    setEditingOrg(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormModalOpen(true);
  }

  function openEditModal(org: OrganizationListItem) {
    setEditingOrg(org);
    setForm({
      name: org.name,
      slug: org.slug,
      legalName: org.legalName ?? "",
      taxId: org.taxId ?? "",
      email: org.email ?? "",
      phone: org.phone ?? "",
      website: org.website ?? "",
      address: org.address ?? "",
      city: org.city ?? "",
      state: org.state ?? "",
      country: org.country ?? "Brasil",
      status: org.status,
    });
    setFormError(null);
    setFormModalOpen(true);
  }

  function handleSubmitForm(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!form.name.trim() || !form.slug.trim()) {
      setFormError("Nome da organização e identificador (slug) são obrigatórios.");
      return;
    }

    startTransition(async () => {
      const result = editingOrg
        ? await updateOrganizationAction(editingOrg.id, form)
        : await createOrganizationAction(form);

      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      setFormModalOpen(false);
      if (
        !editingOrg &&
        "ownerInvitePath" in result &&
        typeof result.ownerInvitePath === "string"
      ) {
        const resolvedUrl = tryGetPublicAppUrl();
        const fullUrl =
          ("ownerInviteUrl" in result && typeof result.ownerInviteUrl === "string"
            ? result.ownerInviteUrl
            : null) ||
          (resolvedUrl.ok
            ? `${resolvedUrl.url}${result.ownerInvitePath}`
            : null);

        if (!fullUrl) {
          setFeedback({
            variant: "error",
            message:
              ("urlConfigError" in result && typeof result.urlConfigError === "string"
                ? result.urlConfigError
                : null) ||
              (!resolvedUrl.ok ? resolvedUrl.error : "URL pública da aplicação não configurada."),
          });
          return;
        }
        setOwnerInviteLink(fullUrl);
        setCopiedOwnerLink(false);
        setFeedback({
          variant: "success",
          message:
            "Organização criada com acesso independente. Compartilhe o link abaixo com o proprietário inicial.",
        });
      } else {
        setFeedback({
          variant: "success",
          message: editingOrg
            ? "Organização atualizada com sucesso."
            : "Organização criada com sucesso.",
        });
      }
      router.refresh();
    });
  }

  function handleConfirmToggleStatus() {
    if (!toggleTarget) return;
    const nextStatus = toggleTarget.status === "active" ? "inactive" : "active";

    startTransition(async () => {
      const result = await toggleOrganizationStatusAction(
        toggleTarget.id,
        nextStatus
      );
      setToggleTarget(null);

      if (!result.ok) {
        setFeedback({ variant: "error", message: result.error });
        return;
      }

      setFeedback({
        variant: "success",
        message:
          nextStatus === "active"
            ? "Organização reativada com sucesso."
            : "Organização desativada com sucesso.",
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#263445]">
            Gerenciamento de Organizações
          </h2>
          <p className="mt-0.5 text-xs text-[#8291A5]">
            Visualize e administre as organizações autorizadas para sua conta.
          </p>
        </div>

        {canCreate && (
          <Button variant="primary" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Nova organização
          </Button>
        )}
      </div>

      {feedback && (
        <FeedbackBanner
          variant={feedback.variant}
          message={feedback.message}
        />
      )}

      {ownerInviteLink && (
        <Card className="border-[#BBDEFB] bg-[#E3F2FD]/60">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1976D2]">
                Link de acesso exclusivo do Proprietário (válido por 7 dias)
              </p>
              <p className="mt-1 truncate font-mono text-xs text-[#263445]">
                {ownerInviteLink}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="primary"
                size="sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(ownerInviteLink);
                  setCopiedOwnerLink(true);
                }}
              >
                {copiedOwnerLink ? (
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
                onClick={() => setOwnerInviteLink(null)}
                aria-label="Fechar link"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Pesquisar por nome, razão social ou identificador..."
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-3 text-sm text-[#263445] placeholder:text-[#8291A5] focus:border-[#2196F3] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as "all" | OrganizationStatus);
                  setPage(1);
                }}
                aria-label="Filtrar por status"
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
              >
                <option value="all">Todos os status</option>
                <option value="active">Ativas</option>
                <option value="inactive">Inativas</option>
                <option value="suspended">Suspensas</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <div className="relative">
                <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]" />
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as "created_desc" | "name_asc" | "members_desc"
                    )
                  }
                  aria-label="Ordenar organizações"
                  className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                >
                  <option value="created_desc">Mais recentes</option>
                  <option value="name_asc">Nome (A-Z)</option>
                  <option value="members_desc">Mais usuários</option>
                </select>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table / Empty State */}
      {paginated.length === 0 ? (
        <EmptyState
          title="Nenhuma organização encontrada"
          description="Ajuste os filtros de busca ou verifique suas associações organizacionais."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E3EAF2] bg-[#F5F9FF] text-xs font-semibold uppercase tracking-wider text-[#8291A5]">
                <tr>
                  <th className="px-5 py-3.5">Organização</th>
                  <th className="px-5 py-3.5">Identificador</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Usuários</th>
                  <th className="px-5 py-3.5">Seu Papel</th>
                  <th className="px-5 py-3.5">Criada em</th>
                  <th className="px-5 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAF2] bg-white">
                {paginated.map((org) => {
                  const statusMeta = STATUS_META[org.status];
                  const canEdit =
                    hasPermission(org.currentUserRole, "org:update") &&
                    org.status === "active";
                  const canToggle = hasPermission(
                    org.currentUserRole,
                    "org:manage"
                  );

                  return (
                    <tr
                      key={org.id}
                      className="transition-colors hover:bg-[#F5F9FF]/60"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
                            <Building2 className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/organizations/${org.id}`}
                              className="font-semibold text-[#263445] hover:text-[#2196F3] hover:underline"
                            >
                              {org.name}
                            </Link>
                            {org.legalName && (
                              <p className="truncate text-xs text-[#8291A5]">
                                {org.legalName}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-[#8291A5]">
                        {org.slug}
                      </td>
                      <td className="px-5 py-4">
                        <Badge variant={statusMeta.variant}>
                          {statusMeta.label}
                        </Badge>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#263445]">
                          <Users className="h-3.5 w-3.5 text-[#2196F3]" />
                          {org.memberCount}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-[#263445]">
                        {org.currentUserRole
                          ? ROLE_LABELS[org.currentUserRole]
                          : "—"}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#8291A5]">
                        {new Date(org.createdAt).toLocaleDateString("pt-BR")}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link href={`/organizations/${org.id}`}>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Ver detalhes"
                              aria-label={`Ver detalhes de ${org.name}`}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>

                          {canEdit && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditModal(org)}
                              title="Editar organização"
                              aria-label={`Editar ${org.name}`}
                            >
                              <Edit3 className="h-4 w-4" />
                            </Button>
                          )}

                          {canToggle && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setToggleTarget(org)}
                              title={
                                org.status === "active"
                                  ? "Desativar organização"
                                  : "Reativar organização"
                              }
                              aria-label={
                                org.status === "active"
                                  ? `Desativar ${org.name}`
                                  : `Reativar ${org.name}`
                              }
                            >
                              <Power
                                className={`h-4 w-4 ${
                                  org.status === "active"
                                    ? "text-[#EF6C00]"
                                    : "text-[#2E7D32]"
                                }`}
                              />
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#E3EAF2] px-5 py-3 text-xs text-[#8291A5]">
              <span>
                Mostrando {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filtered.length)} de{" "}
                {filtered.length}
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
      )}

      {/* Create / Edit Modal */}
      {formModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#263445]">
                  {editingOrg ? "Editar organização" : "Nova organização"}
                </h3>
                <p className="text-xs text-[#8291A5]">
                  Preencha os dados cadastrais da empresa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="rounded-lg p-1 text-[#8291A5] hover:bg-[#F5F9FF] cursor-pointer"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mt-4">
                <FeedbackBanner variant="error" message={formError} />
              </div>
            )}

            <form onSubmit={handleSubmitForm} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Nome da organização *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        name: nextName,
                        slug: editingOrg ? prev.slug : slugify(nextName),
                      }));
                    }}
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Identificador (slug) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.slug}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, slug: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 font-mono text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Razão social
                  </label>
                  <input
                    type="text"
                    value={form.legalName ?? ""}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, legalName: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Identificador fiscal (CNPJ / Tax ID)
                  </label>
                  <input
                    type="text"
                    value={form.taxId ?? ""}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, taxId: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    E-mail corporativo
                  </label>
                  <input
                    type="email"
                    value={form.email ?? ""}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Telefone
                  </label>
                  <input
                    type="text"
                    value={form.phone ?? ""}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-[#263445]">
                    Endereço
                  </label>
                  <input
                    type="text"
                    value={form.address ?? ""}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, address: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Cidade
                  </label>
                  <input
                    type="text"
                    value={form.city ?? ""}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, city: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Estado / Região
                  </label>
                  <input
                    type="text"
                    value={form.state ?? ""}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, state: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    País
                  </label>
                  <input
                    type="text"
                    value={form.country ?? "Brasil"}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, country: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>

                {!editingOrg && (
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-semibold text-[#263445]">
                      E-mail do Proprietário inicial (opcional — para acesso exclusivo desta empresa)
                    </label>
                    <input
                      type="email"
                      value={form.ownerEmail ?? ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          ownerEmail: e.target.value,
                        }))
                      }
                      placeholder="Deixe vazio para vincular à sua conta atual, ou informe outro e-mail"
                      className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] placeholder:text-[#8291A5] focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#E3EAF2] pt-4">
                <Button
                  variant="outline"
                  onClick={() => setFormModalOpen(false)}
                  disabled={isPending}
                >
                  Cancelar
                </Button>
                <Button type="submit" variant="primary" disabled={isPending}>
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Salvando...
                    </>
                  ) : editingOrg ? (
                    "Salvar alterações"
                  ) : (
                    "Criar organização"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activate / Deactivate Confirmation */}
      <ConfirmModal
        open={Boolean(toggleTarget)}
        title={
          toggleTarget?.status === "active"
            ? "Desativar organização?"
            : "Reativar organização?"
        }
        description={
          toggleTarget?.status === "active"
            ? `Ao desativar "${toggleTarget?.name}", novas operações administrativas e operacionais ficarão bloqueadas até a reativação. Os dados históricos são preservados.`
            : `Ao reativar "${toggleTarget?.name}", os membros autorizados poderão voltar a operar normalmente nesta organização.`
        }
        confirmLabel={
          toggleTarget?.status === "active" ? "Desativar" : "Reativar"
        }
        destructive={toggleTarget?.status === "active"}
        loading={isPending}
        onConfirm={handleConfirmToggleStatus}
        onCancel={() => setToggleTarget(null)}
      />
    </div>
  );
}
