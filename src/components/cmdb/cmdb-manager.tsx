"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Database,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  CiOwnerOption,
  CiTypeOption,
  ConfigurationItemListRow,
} from "@/modules/cmdb/queries";
import {
  deleteConfigurationItemAction,
  updateCiStatusAction,
} from "@/modules/cmdb/actions";
import {
  CI_CRITICALITY_META,
  CI_ENVIRONMENT_LABELS,
  CI_LIFECYCLE_STATUS_META,
  CI_OPERATIONAL_STATUS_META,
} from "@/modules/cmdb/constants";
import { hasPermission } from "@/lib/permissions";
import {
  CiLifecycleStatus,
  CiOperationalStatus,
  OrganizationRole,
} from "@/types/database";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { FeedbackBanner } from "@/components/shared/feedback-banner";
import { ConfirmModal } from "@/components/shared/confirm-modal";
import { CiFormModal } from "./ci-form-modal";

interface CmdbManagerProps {
  items: ConfigurationItemListRow[];
  ciTypes: CiTypeOption[];
  owners: CiOwnerOption[];
  activeRole: OrganizationRole;
  organizationName: string;
}

const PAGE_SIZE = 8;

export function CmdbManager({
  items,
  ciTypes,
  owners,
  activeRole,
  organizationName,
}: CmdbManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [opStatusFilter, setOpStatusFilter] = useState<
    "all" | CiOperationalStatus
  >("all");
  const [lifecycleFilter, setLifecycleFilter] = useState<
    "all" | CiLifecycleStatus
  >("all");
  const [sortBy, setSortBy] = useState<"updated_desc" | "name_asc" | "code_asc">(
    "updated_desc"
  );
  const [page, setPage] = useState(1);

  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] =
    useState<ConfigurationItemListRow | null>(null);

  const [archiveTarget, setArchiveTarget] =
    useState<ConfigurationItemListRow | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<ConfigurationItemListRow | null>(null);

  const canWrite = hasPermission(activeRole, "cmdb:write");
  const canDelete = hasPermission(activeRole, "org:update");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q);
      const matchesType =
        typeFilter === "all" || item.ciTypeId === typeFilter;
      const matchesOp =
        opStatusFilter === "all" || item.operationalStatus === opStatusFilter;
      const matchesLifecycle =
        lifecycleFilter === "all" || item.lifecycleStatus === lifecycleFilter;
      return matchesQuery && matchesType && matchesOp && matchesLifecycle;
    });

    list.sort((a, b) => {
      if (sortBy === "name_asc") return a.name.localeCompare(b.name, "pt-BR");
      if (sortBy === "code_asc") return a.code.localeCompare(b.code, "pt-BR");
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

    return list;
  }, [items, search, typeFilter, opStatusFilter, lifecycleFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  function handleConfirmArchive() {
    if (!archiveTarget) return;
    startTransition(async () => {
      const res = await updateCiStatusAction(archiveTarget.id, {
        lifecycleStatus: "archived",
      });
      setArchiveTarget(null);
      if (!res.ok) {
        setFeedback({ variant: "error", message: res.error });
        return;
      }
      setFeedback({ variant: "success", message: "Item arquivado com sucesso." });
      router.refresh();
    });
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await deleteConfigurationItemAction(deleteTarget.id);
      setDeleteTarget(null);
      if (!res.ok) {
        setFeedback({ variant: "error", message: res.error });
        return;
      }
      setFeedback({
        variant: "success",
        message: "Configuration Item excluído com sucesso.",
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
            Configuration Items (CMDB)
          </h2>
          <p className="mt-0.5 text-xs text-[#8291A5]">
            Itens de configuração registrados para{" "}
            <strong className="text-[#263445]">{organizationName}</strong>.
          </p>
        </div>

        {canWrite && (
          <Button
            variant="primary"
            onClick={() => {
              setEditingItem(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Novo CI
          </Button>
        )}
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.variant} message={feedback.message} />
      )}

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
                placeholder="Pesquisar por nome ou código..."
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-3 text-sm text-[#263445] placeholder:text-[#8291A5] focus:border-[#2196F3] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filtrar por tipo"
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
              >
                <option value="all">Todos os tipos</option>
                {ciTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={opStatusFilter}
                onChange={(e) => {
                  setOpStatusFilter(
                    e.target.value as "all" | CiOperationalStatus
                  );
                  setPage(1);
                }}
                aria-label="Filtrar por status operacional"
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
              >
                <option value="all">Op.: Todos</option>
                {(
                  Object.keys(CI_OPERATIONAL_STATUS_META) as CiOperationalStatus[]
                ).map((s) => (
                  <option key={s} value={s}>
                    {CI_OPERATIONAL_STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={lifecycleFilter}
                onChange={(e) => {
                  setLifecycleFilter(
                    e.target.value as "all" | CiLifecycleStatus
                  );
                  setPage(1);
                }}
                aria-label="Filtrar por ciclo de vida"
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
              >
                <option value="all">Ciclo: Todos</option>
                {(
                  Object.keys(CI_LIFECYCLE_STATUS_META) as CiLifecycleStatus[]
                ).map((s) => (
                  <option key={s} value={s}>
                    {CI_LIFECYCLE_STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-1">
              <button
                type="button"
                onClick={() =>
                  setSortBy((s) =>
                    s === "updated_desc"
                      ? "name_asc"
                      : s === "name_asc"
                        ? "code_asc"
                        : "updated_desc"
                  )
                }
                title="Alternar ordenação"
                className="flex h-9 w-full items-center justify-center rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] text-[#263445] hover:bg-[#E3F2FD] cursor-pointer"
              >
                <ArrowUpDown className="h-4 w-4" />
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table or EmptyState */}
      {paginated.length === 0 ? (
        <EmptyState
          title="Nenhum Configuration Item encontrado"
          description={
            items.length === 0
              ? "Cadastre o primeiro item de configuração da organização para iniciar o mapeamento CMDB."
              : "Ajuste os filtros de busca para localizar os itens desejados."
          }
          action={
            canWrite && items.length === 0 ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingItem(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Cadastrar primeiro CI
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E3EAF2] bg-[#F5F9FF] text-xs font-semibold uppercase tracking-wider text-[#8291A5]">
                <tr>
                  <th className="px-5 py-3.5">Nome / Código</th>
                  <th className="px-5 py-3.5">Tipo / Categoria</th>
                  <th className="px-5 py-3.5">Ambiente / Criticidade</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Responsável</th>
                  <th className="px-5 py-3.5">Atualização</th>
                  <th className="px-5 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAF2] bg-white">
                {paginated.map((item) => {
                  const opMeta =
                    CI_OPERATIONAL_STATUS_META[item.operationalStatus];
                  const lcMeta =
                    CI_LIFECYCLE_STATUS_META[item.lifecycleStatus];
                  const critMeta = CI_CRITICALITY_META[item.criticality];

                  return (
                    <tr key={item.id} className="hover:bg-[#F5F9FF]/60">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
                            <Database className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/cmdb/${item.id}`}
                              className="font-semibold text-[#263445] hover:text-[#2196F3] hover:underline"
                            >
                              {item.name}
                            </Link>
                            <p className="font-mono text-xs text-[#8291A5]">
                              {item.code}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p className="font-medium text-[#263445]">
                          {item.ciTypeName}
                        </p>
                        <p className="text-[#8291A5]">{item.ciCategory}</p>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p className="font-medium text-[#263445]">
                          {CI_ENVIRONMENT_LABELS[item.environment]}
                        </p>
                        <Badge variant={critMeta.variant} className="mt-1">
                          {critMeta.label}
                        </Badge>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant={opMeta.variant}>{opMeta.label}</Badge>
                          <Badge variant={lcMeta.variant}>{lcMeta.label}</Badge>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs text-[#263445]">
                        {item.ownerName || "Não atribuído"}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#8291A5]">
                        {new Date(item.updatedAt).toLocaleDateString("pt-BR")}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <Link href={`/cmdb/${item.id}`}>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Ver detalhes"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>

                          {canWrite && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                title="Editar CI"
                                onClick={() => {
                                  setEditingItem(item);
                                  setModalOpen(true);
                                }}
                              >
                                <Edit3 className="h-4 w-4" />
                              </Button>

                              {item.lifecycleStatus !== "archived" && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title="Arquivar CI"
                                  onClick={() => setArchiveTarget(item)}
                                >
                                  <Archive className="h-4 w-4 text-[#EF6C00]" />
                                </Button>
                              )}
                            </>
                          )}

                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Excluir CI"
                              onClick={() => setDeleteTarget(item)}
                            >
                              <Trash2 className="h-4 w-4 text-[#C62828]" />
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

      {/* Key resets modal internal state when switching item */}
      {modalOpen && (
        <CiFormModal
          key={editingItem?.id ?? "new"}
          open={modalOpen}
          editingItem={editingItem}
          ciTypes={ciTypes}
          owners={owners}
          onClose={() => setModalOpen(false)}
          onSaved={(msg) => {
            setModalOpen(false);
            setFeedback({ variant: "success", message: msg });
          }}
        />
      )}

      {/* Archive Confirm */}
      <ConfirmModal
        open={Boolean(archiveTarget)}
        title="Arquivar Configuration Item?"
        description={`O item "${archiveTarget?.name}" (${archiveTarget?.code}) será marcado como Arquivado, preservando histórico e relacionamentos.`}
        confirmLabel="Arquivar"
        loading={isPending}
        onConfirm={handleConfirmArchive}
        onCancel={() => setArchiveTarget(null)}
      />

      {/* Delete Confirm */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Excluir Configuration Item?"
        description={`Tem certeza que deseja excluir "${deleteTarget?.name}" (${deleteTarget?.code})? Esta operação só é permitida se não houver relacionamentos registrados.`}
        confirmLabel="Excluir"
        destructive
        loading={isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
