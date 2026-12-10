"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpDown,
  BookMarked,
  Bug,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Plus,
  Search,
} from "lucide-react";
import {
  KnownErrorRow,
  ProblemCategoryRow,
  ProblemDashboardMetrics,
  ProblemListRow,
} from "@/modules/problems/queries";
import { INCIDENT_PRIORITY_META } from "@/modules/incidents/constants";
import {
  KNOWN_ERROR_STATUS_META,
  PROBLEM_STATUS_META,
} from "@/modules/problems/constants";
import { IncidentListRow } from "@/modules/incidents/queries";
import { CiOwnerOption, ConfigurationItemListRow } from "@/modules/cmdb/queries";
import { AssetListRow } from "@/modules/assets/queries";
import { SoftwareProductRow } from "@/modules/sam/queries";
import { ProblemDashboard } from "./problem-dashboard";
import { NewProblemModal } from "./problem-modals";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

const PAGE_SIZE = 10;

export function ProblemsManager({
  problems,
  knownErrors,
  categories,
  metrics,
  incidents,
  cis,
  assets,
  softwareProducts,
  owners,
  canWrite,
  canOverridePriority,
}: {
  problems: ProblemListRow[];
  knownErrors: KnownErrorRow[];
  categories: ProblemCategoryRow[];
  metrics: ProblemDashboardMetrics;
  incidents: IncidentListRow[];
  cis: ConfigurationItemListRow[];
  assets: AssetListRow[];
  softwareProducts: SoftwareProductRow[];
  owners: CiOwnerOption[];
  canWrite: boolean;
  canOverridePriority: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"problems" | "kedb">("problems");
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [openNew, setOpenNew] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const q = search.trim().toLowerCase();

  const filteredProblems = useMemo(() => {
    const list = problems.filter((p) => {
      if (priorityFilter !== "all" && p.priority !== priorityFilter) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (categoryFilter !== "all" && p.categoryName !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.problemNumber.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        (p.affectedService ?? "").toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      const d = new Date(a.openedAt).getTime() - new Date(b.openedAt).getTime();
      return sortAsc ? d : -d;
    });
  }, [problems, priorityFilter, statusFilter, categoryFilter, q, sortAsc]);

  const filteredKedb = useMemo(() => {
    if (!q) return knownErrors;
    return knownErrors.filter(
      (k) =>
        k.keNumber.toLowerCase().includes(q) ||
        k.title.toLowerCase().includes(q) ||
        k.knownSymptoms.toLowerCase().includes(q) ||
        k.workaround.toLowerCase().includes(q)
    );
  }, [knownErrors, q]);

  const totalPages = Math.max(1, Math.ceil(filteredProblems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredProblems.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  function handleExportCsv() {
    const h = [
      "Numero",
      "Titulo",
      "Categoria",
      "Prioridade",
      "Status",
      "Responsavel",
      "Incidentes",
      "Servico",
    ];
    const rows = filteredProblems.map((p) => [
      p.problemNumber,
      `"${p.title.replace(/"/g, '""')}"`,
      p.categoryName,
      p.priority,
      PROBLEM_STATUS_META[p.status].label,
      p.assignedUserName ?? "",
      String(p.relatedIncidentsCount),
      p.affectedService ?? "",
    ]);
    const csv = [h.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `problems-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E3EAF2] bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E3F2FD] px-3 py-1 text-xs font-semibold text-[#1976D2]">
            <Bug className="h-3.5 w-3.5" />
            Problem Management
          </div>
          <h1 className="mt-2 text-xl font-bold text-[#263445]">
            Gerenciamento de Problemas & Erros Conhecidos
          </h1>
          <p className="mt-1 text-sm text-[#607286]">
            Análise de causa-raiz (5 Whys, Ishikawa), vinculação com incidentes e CMDB, biblioteca KEDB e planos de ação.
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
              Novo Problema
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.type} message={feedback.message} />
      )}

      <ProblemDashboard metrics={metrics} />

      <Card className="overflow-hidden border-[#E3EAF2] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E3EAF2] bg-[#F5F9FF] p-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab("problems")}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                tab === "problems"
                  ? "bg-[#2196F3] text-white shadow-sm"
                  : "bg-white text-[#607286] hover:bg-[#E3F2FD]"
              }`}
            >
              <Bug className="h-4 w-4" />
              Problemas ({problems.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("kedb")}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                tab === "kedb"
                  ? "bg-[#2196F3] text-white shadow-sm"
                  : "bg-white text-[#607286] hover:bg-[#E3F2FD]"
              }`}
            >
              <BookMarked className="h-4 w-4" />
              Biblioteca de Erros Conhecidos — KEDB ({knownErrors.length})
            </button>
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
                placeholder="Buscar problema, serviço, sintoma..."
                className="w-full rounded-xl border border-[#DCE5F0] bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#2196F3]"
              />
            </div>

            {tab === "problems" && (
              <div className="flex flex-wrap gap-2">
                <select
                  value={priorityFilter}
                  onChange={(e) => {
                    setPriorityFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
                >
                  <option value="all">Todas prioridades</option>
                  <option value="P1">P1 — Crítico</option>
                  <option value="P2">P2 — Alto</option>
                  <option value="P3">P3 — Médio</option>
                  <option value="P4">P4 — Baixo</option>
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
                  {Object.entries(PROBLEM_STATUS_META).map(([k, m]) => (
                    <option key={k} value={k}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
                >
                  <option value="all">Todas categorias</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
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
            )}
          </div>
        </div>

        <div className="p-4">
          {tab === "problems" ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E3EAF2] text-xs font-semibold uppercase text-[#607286]">
                      <th className="py-2.5 pr-4">Problema</th>
                      <th className="py-2.5 pr-4">Categoria / Serviço</th>
                      <th className="py-2.5 pr-4">Prioridade</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 pr-4">Responsável</th>
                      <th className="py-2.5 pr-4">Incidentes</th>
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
                          Nenhum problema encontrado.
                        </td>
                      </tr>
                    ) : (
                      pageItems.map((p) => {
                        const pMeta = INCIDENT_PRIORITY_META[p.priority];
                        const sMeta = PROBLEM_STATUS_META[p.status];
                        return (
                          <tr key={p.id} className="hover:bg-[#F5F9FF]/60">
                            <td className="py-3 pr-4">
                              <Link
                                href={`/problems/${p.id}`}
                                className="font-semibold text-[#1976D2] hover:underline"
                              >
                                {p.problemNumber}
                              </Link>
                              <div className="font-medium text-[#263445]">
                                {p.title}
                              </div>
                            </td>
                            <td className="py-3 pr-4 text-xs text-[#435366]">
                              <div>{p.categoryName}</div>
                              <div className="text-[#7A8CA0]">
                                {p.affectedService ?? "—"}
                              </div>
                            </td>
                            <td className="py-3 pr-4">
                              <Badge variant={pMeta.variant}>{pMeta.shortLabel}</Badge>
                            </td>
                            <td className="py-3 pr-4">
                              <Badge variant={sMeta.variant}>{sMeta.label}</Badge>
                            </td>
                            <td className="py-3 pr-4 text-xs text-[#435366]">
                              <div>{p.assignedUserName ?? "Não atribuído"}</div>
                              <div className="text-[#7A8CA0]">
                                {p.assignedGroup ?? "—"}
                              </div>
                            </td>
                            <td className="py-3 pr-4 text-xs font-semibold text-[#1976D2]">
                              {p.relatedIncidentsCount}
                            </td>
                            <td className="py-3 pr-4 text-xs text-[#607286]">
                              {new Date(p.openedAt).toLocaleDateString("pt-BR")}
                            </td>
                            <td className="py-3 text-right">
                              <Link href={`/problems/${p.id}`}>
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

              {filteredProblems.length > PAGE_SIZE && (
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
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredKedb.length === 0 ? (
                <p className="col-span-2 py-8 text-center text-sm text-[#7A8CA0]">
                  Nenhum erro conhecido registrado na KEDB.
                </p>
              ) : (
                filteredKedb.map((ke) => {
                  const meta = KNOWN_ERROR_STATUS_META[ke.status];
                  return (
                    <div
                      key={ke.id}
                      className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <Link
                          href={`/problems/${ke.problemId}`}
                          className="text-xs font-bold text-[#1976D2] hover:underline"
                        >
                          {ke.keNumber} · {ke.problemNumber}
                        </Link>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </div>
                      <h4 className="font-bold text-sm text-[#263445]">
                        {ke.title}
                      </h4>
                      <p className="text-xs text-[#435366]">
                        <strong>Sintomas:</strong> {ke.knownSymptoms}
                      </p>
                      <p className="text-xs text-[#1976D2]">
                        <strong>Workaround:</strong> {ke.workaround}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </Card>

      <NewProblemModal
        open={openNew}
        categories={categories}
        incidents={incidents}
        cis={cis}
        assets={assets}
        softwareProducts={softwareProducts}
        owners={owners}
        canOverridePriority={canOverridePriority}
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
