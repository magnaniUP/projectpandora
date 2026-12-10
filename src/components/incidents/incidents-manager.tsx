"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Plus,
  Search,
  Settings2,
} from "lucide-react";
import {
  IncidentCategoryRow,
  IncidentDashboardMetrics,
  IncidentListRow,
  PriorityMatrixEntryRow,
  SlaPolicyRow,
} from "@/modules/incidents/queries";
import {
  INCIDENT_PRIORITY_META,
  INCIDENT_STATUS_META,
  SLA_STATUS_META,
  SUPPORT_GROUPS,
} from "@/modules/incidents/constants";
import { CiOwnerOption, ConfigurationItemListRow } from "@/modules/cmdb/queries";
import { AssetListRow } from "@/modules/assets/queries";
import { SoftwareProductRow } from "@/modules/sam/queries";
import { IncidentDashboard } from "./incident-dashboard";
import { IncidentConfigModal, NewIncidentModal } from "./incident-modals";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

type QueueTab =
  | "all"
  | "mine"
  | "unassigned"
  | "in_progress"
  | "pending"
  | "critical"
  | "resolved"
  | "closed";

const PAGE_SIZE = 10;

function formatDateBr(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export function IncidentsManager({
  incidents,
  categories,
  priorityMatrix,
  slaPolicies,
  metrics,
  cis,
  assets,
  softwareProducts,
  owners,
  currentUserId,
  currentUserName,
  currentUserEmail,
  canWrite,
  canAssign,
  canOverridePriority,
  canManageSla,
}: {
  incidents: IncidentListRow[];
  categories: IncidentCategoryRow[];
  priorityMatrix: PriorityMatrixEntryRow[];
  slaPolicies: SlaPolicyRow[];
  metrics: IncidentDashboardMetrics;
  cis: ConfigurationItemListRow[];
  assets: AssetListRow[];
  softwareProducts: SoftwareProductRow[];
  owners: CiOwnerOption[];
  currentUserId: string;
  currentUserName: string;
  currentUserEmail: string;
  canWrite: boolean;
  canAssign: boolean;
  canOverridePriority: boolean;
  canManageSla: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<QueueTab>("all");
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [groupFilter, setGroupFilter] = useState("all");
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [openModal, setOpenModal] = useState<null | "new" | "config">(null);

  const q = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    const list = incidents.filter((inc) => {
      if (tab === "mine" && inc.assignedUserId !== currentUserId) return false;
      if (
        tab === "unassigned" &&
        (inc.assignedUserId ||
          inc.assignedGroup ||
          ["resolved", "closed", "cancelled"].includes(inc.status))
      ) {
        return false;
      }
      if (tab === "in_progress" && inc.status !== "in_progress") return false;
      if (
        tab === "pending" &&
        !["pending", "on_hold"].includes(inc.status)
      ) {
        return false;
      }
      if (
        tab === "critical" &&
        (inc.priority !== "P1" ||
          ["closed", "cancelled"].includes(inc.status))
      ) {
        return false;
      }
      if (tab === "resolved" && inc.status !== "resolved") return false;
      if (tab === "closed" && inc.status !== "closed") return false;

      if (priorityFilter !== "all" && inc.priority !== priorityFilter) {
        return false;
      }
      if (categoryFilter !== "all" && inc.categoryName !== categoryFilter) {
        return false;
      }
      if (groupFilter !== "all" && inc.assignedGroup !== groupFilter) {
        return false;
      }
      if (!q) return true;
      return (
        inc.incidentNumber.toLowerCase().includes(q) ||
        inc.title.toLowerCase().includes(q) ||
        inc.requesterName.toLowerCase().includes(q) ||
        (inc.ciLabel ?? "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const diff =
        new Date(a.openedAt).getTime() - new Date(b.openedAt).getTime();
      return sortAsc ? diff : -diff;
    });
  }, [
    incidents,
    tab,
    currentUserId,
    priorityFilter,
    categoryFilter,
    groupFilter,
    q,
    sortAsc,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const tabs: Array<{ id: QueueTab; label: string; count: number }> = [
    { id: "all", label: "Todos", count: incidents.length },
    {
      id: "mine",
      label: "Meus Atribuídos",
      count: incidents.filter((i) => i.assignedUserId === currentUserId).length,
    },
    { id: "unassigned", label: "Não Atribuídos", count: metrics.unassignedCount },
    { id: "in_progress", label: "Em Andamento", count: metrics.inProgressCount },
    { id: "pending", label: "Pendentes", count: metrics.pendingCount },
    { id: "critical", label: "Críticos (P1)", count: metrics.criticalCount },
    { id: "resolved", label: "Resolvidos", count: metrics.resolvedCount },
    { id: "closed", label: "Encerrados", count: metrics.closedCount },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E3EAF2] bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E3F2FD] px-3 py-1 text-xs font-semibold text-[#1976D2]">
            <AlertTriangle className="h-3.5 w-3.5" />
            Incident Management
          </div>
          <h1 className="mt-2 text-xl font-bold text-[#263445]">
            Gerenciamento de Incidentes de TI
          </h1>
          <p className="mt-1 text-sm text-[#607286]">
            Abertura, priorização automática, controle de SLA, ciclo de vida completo e integração com CMDB, ITAM, SAM e Discovery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageSla && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOpenModal("config")}
            >
              <Settings2 className="h-4 w-4" />
              SLA & Matriz
            </Button>
          )}
          {canWrite && (
            <Button size="sm" onClick={() => setOpenModal("new")}>
              <Plus className="h-4 w-4" />
              Novo Incidente
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.type} message={feedback.message} />
      )}

      <IncidentDashboard metrics={metrics} />

      <Card className="overflow-hidden border-[#E3EAF2] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E3EAF2] bg-[#F5F9FF] p-4">
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#2196F3] text-white shadow-sm"
                      : "bg-white text-[#607286] hover:bg-[#E3F2FD] hover:text-[#1976D2]"
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-[#E3F2FD] text-[#1976D2]"
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8CA0]" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar por número, título, solicitante..."
                className="w-full rounded-xl border border-[#DCE5F0] bg-white py-2 pl-9 pr-3 text-sm text-[#263445] outline-none focus:border-[#2196F3]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={priorityFilter}
                onChange={(e) => {
                  setPriorityFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs text-[#263445]"
              >
                <option value="all">Todas prioridades</option>
                <option value="P1">P1 — Crítica</option>
                <option value="P2">P2 — Alta</option>
                <option value="P3">P3 — Média</option>
                <option value="P4">P4 — Baixa</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs text-[#263445]"
              >
                <option value="all">Todas categorias</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={groupFilter}
                onChange={(e) => {
                  setGroupFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs text-[#263445]"
              >
                <option value="all">Todos os grupos</option>
                {SUPPORT_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSortAsc((v) => !v)}
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                {sortAsc ? "Mais antigos" : "Mais recentes"}
              </Button>
            </div>
          </div>
        </div>

        <div className="p-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E3EAF2] text-xs font-semibold uppercase text-[#607286]">
                  <th className="py-2.5 pr-4">Incidente</th>
                  <th className="py-2.5 pr-4">Solicitante / Categoria</th>
                  <th className="py-2.5 pr-4">Prioridade</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Responsável / Grupo</th>
                  <th className="py-2.5 pr-4">SLA</th>
                  <th className="py-2.5 pr-4">Abertura</th>
                  <th className="py-2.5 text-right">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F8]">
                {pageItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-8 text-center text-sm text-[#7A8CA0]"
                    >
                      Nenhum incidente encontrado com os filtros atuais.
                    </td>
                  </tr>
                ) : (
                  pageItems.map((inc) => {
                    const pMeta = INCIDENT_PRIORITY_META[inc.priority];
                    const sMeta = INCIDENT_STATUS_META[inc.status];
                    const slaMeta = SLA_STATUS_META[inc.liveSlaStatus];
                    return (
                      <tr key={inc.id} className="hover:bg-[#F5F9FF]/60">
                        <td className="py-3 pr-4">
                          <Link
                            href={`/incidents/${inc.id}`}
                            className="font-semibold text-[#1976D2] hover:underline"
                          >
                            {inc.incidentNumber}
                          </Link>
                          <div className="font-medium text-[#263445]">
                            {inc.title}
                          </div>
                          {inc.ciLabel && (
                            <div className="text-[11px] text-[#7A8CA0]">
                              CI: {inc.ciLabel}
                            </div>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#435366]">
                          <div className="font-medium">{inc.requesterName}</div>
                          <div className="text-[#7A8CA0]">{inc.categoryName}</div>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={pMeta.variant}>{pMeta.shortLabel}</Badge>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={sMeta.variant}>{sMeta.label}</Badge>
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#435366]">
                          <div>{inc.assignedUserName ?? "Não atribuído"}</div>
                          <div className="text-[#7A8CA0]">
                            {inc.assignedGroup ?? "Sem grupo"}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={slaMeta.variant}>{slaMeta.label}</Badge>
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#607286]">
                          {formatDateBr(inc.openedAt)}
                        </td>
                        <td className="py-3 text-right">
                          <Link href={`/incidents/${inc.id}`}>
                            <Button size="sm" variant="ghost">
                              <ExternalLink className="h-3.5 w-3.5" />
                              Abrir
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {filtered.length > PAGE_SIZE && (
            <div className="mt-4 flex items-center justify-between border-t border-[#E3EAF2] pt-3 text-xs text-[#607286]">
              <span>
                Página {safePage} de {totalPages} ({filtered.length} incidentes)
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Anterior
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Próxima
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      <NewIncidentModal
        open={openModal === "new"}
        categories={categories}
        priorityMatrix={priorityMatrix}
        cis={cis}
        assets={assets}
        softwareProducts={softwareProducts}
        owners={owners}
        defaultRequesterName={currentUserName}
        defaultRequesterEmail={currentUserEmail}
        canOverridePriority={canOverridePriority}
        canAssign={canAssign}
        onClose={() => setOpenModal(null)}
        onCreated={(msg) => {
          setOpenModal(null);
          setFeedback({ type: "success", message: msg });
          router.refresh();
        }}
      />

      <IncidentConfigModal
        open={openModal === "config"}
        slaPolicies={slaPolicies}
        onClose={() => setOpenModal(null)}
        onSaved={(msg) => {
          setOpenModal(null);
          setFeedback({ type: "success", message: msg });
          router.refresh();
        }}
      />
    </div>
  );
}
