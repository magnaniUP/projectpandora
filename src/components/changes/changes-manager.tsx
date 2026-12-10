"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  GitPullRequest,
  Plus,
  Search,
  Users,
} from "lucide-react";
import {
  ChangeCategoryRow,
  ChangeDashboardMetrics,
  ChangeListRow,
} from "@/modules/changes/queries";
import {
  CHANGE_RISK_META,
  CHANGE_STATUS_META,
  CHANGE_TYPE_META,
} from "@/modules/changes/constants";
import { INCIDENT_PRIORITY_META } from "@/modules/incidents/constants";
import { recordCabMeetingAction } from "@/modules/changes/actions";
import { CiOwnerOption, ConfigurationItemListRow } from "@/modules/cmdb/queries";
import { IncidentListRow } from "@/modules/incidents/queries";
import { ProblemListRow } from "@/modules/problems/queries";
import { ChangeDashboard } from "./change-dashboard";
import { NewChangeModal } from "./change-modals";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

const PAGE_SIZE = 10;

export function ChangesManager({
  changes,
  categories,
  cabMeetings,
  metrics,
  cis,
  incidents,
  problems,
  owners,
  canWrite,
  canCab,
}: {
  changes: ChangeListRow[];
  categories: ChangeCategoryRow[];
  cabMeetings: Array<{
    id: string;
    changeId: string | null;
    meetingDate: string;
    participants: string;
    decisions: string;
    justifications: string | null;
  }>;
  metrics: ChangeDashboardMetrics;
  cis: ConfigurationItemListRow[];
  incidents: IncidentListRow[];
  problems: ProblemListRow[];
  owners: CiOwnerOption[];
  canWrite: boolean;
  canCab: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"list" | "calendar" | "cab">("list");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [riskFilter, setRiskFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [openNew, setOpenNew] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [cabDate, setCabDate] = useState("");
  const [cabParticipants, setCabParticipants] = useState("");
  const [cabDecisions, setCabDecisions] = useState("");

  const q = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    return changes.filter((c) => {
      if (typeFilter !== "all" && c.changeType !== typeFilter) return false;
      if (riskFilter !== "all" && c.riskLevel !== riskFilter) return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.changeNumber.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.requesterName.toLowerCase().includes(q) ||
        (c.affectedService ?? "").toLowerCase().includes(q)
      );
    });
  }, [changes, typeFilter, riskFilter, statusFilter, q]);

  const scheduledChanges = useMemo(
    () => changes.filter((c) => c.plannedStartAt),
    [changes]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  function handleExportCsv() {
    const h = [
      "Numero",
      "Titulo",
      "Tipo",
      "Prioridade",
      "Risco",
      "Status",
      "Solicitante",
      "Servico",
      "Inicio_Planejado",
    ];
    const rows = filtered.map((c) => [
      c.changeNumber,
      `"${c.title.replace(/"/g, '""')}"`,
      CHANGE_TYPE_META[c.changeType].label,
      c.priority,
      CHANGE_RISK_META[c.riskLevel].label,
      CHANGE_STATUS_META[c.status].label,
      c.requesterName,
      c.affectedService ?? "",
      c.plannedStartAt ?? "",
    ]);
    const csv = [h.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `changes-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleAddCab(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await recordCabMeetingAction({
        meetingDate: cabDate || new Date().toISOString(),
        participants: cabParticipants,
        decisions: cabDecisions,
      });
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setCabParticipants("");
      setCabDecisions("");
      setFeedback({ type: "success", message: "Ata do CAB registrada." });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E3EAF2] bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E3F2FD] px-3 py-1 text-xs font-semibold text-[#1976D2]">
            <GitPullRequest className="h-3.5 w-3.5" />
            Change Management
          </div>
          <h1 className="mt-2 text-xl font-bold text-[#263445]">
            Gerenciamento de Mudanças (Change Enablement)
          </h1>
          <p className="mt-1 text-sm text-[#607286]">
            Avaliação de risco, plano de implementação e rollback, aprovações CAB, calendário com detecção de conflitos e revisão pós-implementação (PIR).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Exportar CSV
          </Button>
          {canWrite && (
            <Button size="sm" onClick={() => setOpenNew(true)}>
              <Plus className="h-4 w-4" />
              Nova Mudança
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.type} message={feedback.message} />
      )}

      <ChangeDashboard metrics={metrics} />

      <Card className="overflow-hidden border-[#E3EAF2] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E3EAF2] bg-[#F5F9FF] p-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab("list")}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                tab === "list"
                  ? "bg-[#2196F3] text-white shadow-sm"
                  : "bg-white text-[#607286] hover:bg-[#E3F2FD]"
              }`}
            >
              <GitPullRequest className="h-4 w-4" />
              Mudanças ({changes.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("calendar")}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                tab === "calendar"
                  ? "bg-[#2196F3] text-white shadow-sm"
                  : "bg-white text-[#607286] hover:bg-[#E3F2FD]"
              }`}
            >
              <CalendarDays className="h-4 w-4" />
              Calendário & Conflitos ({scheduledChanges.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("cab")}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                tab === "cab"
                  ? "bg-[#2196F3] text-white shadow-sm"
                  : "bg-white text-[#607286] hover:bg-[#E3F2FD]"
              }`}
            >
              <Users className="h-4 w-4" />
              Atas do CAB ({cabMeetings.length})
            </button>
          </div>

          {tab === "list" && (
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
                  placeholder="Buscar número, título, solicitante..."
                  className="w-full rounded-xl border border-[#DCE5F0] bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#2196F3]"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <select
                  value={typeFilter}
                  onChange={(e) => {
                    setTypeFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
                >
                  <option value="all">Todos os tipos</option>
                  {Object.entries(CHANGE_TYPE_META).map(([k, m]) => (
                    <option key={k} value={k}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <select
                  value={riskFilter}
                  onChange={(e) => {
                    setRiskFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
                >
                  <option value="all">Todos os riscos</option>
                  {Object.entries(CHANGE_RISK_META).map(([k, m]) => (
                    <option key={k} value={k}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
                >
                  <option value="all">Todos os status</option>
                  {Object.entries(CHANGE_STATUS_META).map(([k, m]) => (
                    <option key={k} value={k}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        <div className="p-4">
          {tab === "list" && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E3EAF2] text-xs font-semibold uppercase text-[#607286]">
                      <th className="py-2.5 pr-4">Mudança</th>
                      <th className="py-2.5 pr-4">Tipo / Prioridade</th>
                      <th className="py-2.5 pr-4">Risco</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 pr-4">Solicitante / Resp.</th>
                      <th className="py-2.5 pr-4">Data Planejada</th>
                      <th className="py-2.5 text-right">Detalhes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3F8]">
                    {pageItems.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-8 text-center text-sm text-[#7A8CA0]"
                        >
                          Nenhuma mudança encontrada.
                        </td>
                      </tr>
                    ) : (
                      pageItems.map((c) => {
                        const tMeta = CHANGE_TYPE_META[c.changeType];
                        const rMeta = CHANGE_RISK_META[c.riskLevel];
                        const sMeta = CHANGE_STATUS_META[c.status];
                        const pMeta = INCIDENT_PRIORITY_META[c.priority];
                        return (
                          <tr key={c.id} className="hover:bg-[#F5F9FF]/60">
                            <td className="py-3 pr-4">
                              <Link
                                href={`/changes/${c.id}`}
                                className="font-semibold text-[#1976D2] hover:underline"
                              >
                                {c.changeNumber}
                              </Link>
                              <div className="font-medium text-[#263445]">
                                {c.title}
                              </div>
                              {c.hasScheduleConflict && (
                                <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                                  <AlertTriangle className="h-3 w-3" />
                                  Conflito de agenda
                                </div>
                              )}
                            </td>
                            <td className="py-3 pr-4 space-y-1">
                              <div>
                                <Badge variant={tMeta.variant}>{tMeta.label}</Badge>
                              </div>
                              <div>
                                <Badge variant={pMeta.variant}>
                                  {pMeta.shortLabel}
                                </Badge>
                              </div>
                            </td>
                            <td className="py-3 pr-4">
                              <Badge variant={rMeta.variant}>{rMeta.label}</Badge>
                            </td>
                            <td className="py-3 pr-4">
                              <Badge variant={sMeta.variant}>{sMeta.label}</Badge>
                            </td>
                            <td className="py-3 pr-4 text-xs text-[#435366]">
                              <div>{c.requesterName}</div>
                              <div className="text-[#7A8CA0]">
                                {c.assignedUserName ?? c.executorGroup ?? "—"}
                              </div>
                            </td>
                            <td className="py-3 pr-4 text-xs text-[#607286]">
                              {c.plannedStartAt
                                ? new Date(c.plannedStartAt).toLocaleString("pt-BR", {
                                    dateStyle: "short",
                                    timeStyle: "short",
                                  })
                                : "Não agendada"}
                            </td>
                            <td className="py-3 text-right">
                              <Link href={`/changes/${c.id}`}>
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
                    Página {safePage} de {totalPages}
                  </span>
                  <div className="flex gap-1.5">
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
            </>
          )}

          {tab === "calendar" && (
            <div className="space-y-3">
              <p className="text-xs text-[#607286]">
                Calendário interno de mudanças planejadas com sinalização automática de conflitos (não integrado a calendários externos).
              </p>
              {scheduledChanges.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#7A8CA0]">
                  Nenhuma mudança com janela planejada.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {scheduledChanges.map((c) => (
                    <Link
                      key={c.id}
                      href={`/changes/${c.id}`}
                      className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-4 hover:border-[#2196F3]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#1976D2]">
                          {c.changeNumber}
                        </span>
                        <Badge variant={CHANGE_STATUS_META[c.status].variant}>
                          {CHANGE_STATUS_META[c.status].label}
                        </Badge>
                      </div>
                      <div className="mt-1 font-semibold text-sm text-[#263445]">
                        {c.title}
                      </div>
                      <div className="mt-1 text-xs text-[#435366]">
                        {new Date(c.plannedStartAt!).toLocaleString("pt-BR")} →{" "}
                        {c.plannedEndAt
                          ? new Date(c.plannedEndAt).toLocaleString("pt-BR")
                          : "—"}
                      </div>
                      <div className="mt-1 text-xs text-[#7A8CA0]">
                        Ambiente: {c.environment} · Serviço:{" "}
                        {c.affectedService ?? "—"}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "cab" && (
            <div className="space-y-4">
              {canCab && (
                <form
                  onSubmit={handleAddCab}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-4 sm:grid-cols-4"
                >
                  <input
                    type="datetime-local"
                    required
                    value={cabDate}
                    onChange={(e) => setCabDate(e.target.value)}
                    className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={cabParticipants}
                    onChange={(e) => setCabParticipants(e.target.value)}
                    placeholder="Participantes do CAB *"
                    className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={cabDecisions}
                    onChange={(e) => setCabDecisions(e.target.value)}
                    placeholder="Decisões / Ata *"
                    className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
                  />
                  <Button type="submit" size="sm" disabled={isPending}>
                    Registrar Ata CAB
                  </Button>
                </form>
              )}

              <div className="space-y-2">
                {cabMeetings.length === 0 ? (
                  <p className="py-6 text-center text-sm text-[#7A8CA0]">
                    Nenhuma reunião do CAB registrada.
                  </p>
                ) : (
                  cabMeetings.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3 text-xs space-y-1"
                    >
                      <div className="font-bold text-[#1976D2]">
                        {new Date(m.meetingDate).toLocaleString("pt-BR")}
                      </div>
                      <div>
                        <strong>Participantes:</strong> {m.participants}
                      </div>
                      <div>
                        <strong>Decisões:</strong> {m.decisions}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </Card>

      <NewChangeModal
        open={openNew}
        categories={categories}
        cis={cis}
        incidents={incidents}
        problems={problems}
        owners={owners}
        onClose={() => setOpenNew(false)}
        onCreated={(msg) => {
          setOpenNew(false);
          setFeedback({ type: "success", message: msg });
          router.refresh();
        }}
      />
    </div>
  );
}
