"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  KeyRound,
  Layers,
  Laptop,
  Play,
  Plus,
  Radar,
  Search,
  Server,
  Settings2,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  DiscoveryConfigurationRow,
  DiscoveryDashboardMetrics,
  DiscoveryFindingRow,
  DiscoveryJobRow,
  DiscoveryResultRow,
  ItamCrossCheckSummary,
} from "@/modules/discovery/queries";
import {
  APPROVAL_STATUS_META,
  CONNECTOR_TYPE_META,
  DISCOVERY_METHOD_META,
  FINDING_TYPE_LABELS,
  JOB_STATUS_META,
  MATCH_STATUS_META,
  SCHEDULE_FREQUENCY_LABELS,
  SOURCE_RELIABILITY_LABELS,
} from "@/modules/discovery/constants";
import {
  cancelDiscoveryJobAction,
  deleteDiscoveryCredentialAction,
  reviewDiscoveryResultAction,
  toggleDiscoveryConfigAction,
  toggleDiscoveryCredentialAction,
  updateDiscoveryFindingStatusAction,
} from "@/modules/discovery/actions";
import {
  isInfraConnectorType,
  type DiscoveryCredentialSummary,
  type InfraConnectorType,
} from "@/modules/discovery/credential-types";
import { DiscoveryDashboard } from "./discovery-dashboard";
import { DiscoveryConfigModal, RunDiscoveryModal } from "./discovery-modals";
import { ConnectorCredentialModal } from "./connector-credential-modal";
import { AgentsConsole } from "./agents-console";
import type { AgentTokenRow, EndpointAgentRow } from "@/modules/agents/queries";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

type DiscoveryTab =
  | "jobs"
  | "results"
  | "findings"
  | "configs"
  | "itam"
  | "agents"
  | "connectors";

const PAGE_SIZE = 10;

function formatDateTimeBr(value: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function DiscoveryManager({
  configurations,
  jobs,
  results,
  findings,
  itamCrossCheck,
  metrics,
  credentials = [],
  agents,
  agentTokens,
  canManage,
}: {
  configurations: DiscoveryConfigurationRow[];
  jobs: DiscoveryJobRow[];
  results: DiscoveryResultRow[];
  findings: DiscoveryFindingRow[];
  itamCrossCheck: ItamCrossCheckSummary;
  metrics: DiscoveryDashboardMetrics;
  credentials?: DiscoveryCredentialSummary[];
  agents: EndpointAgentRow[];
  agentTokens: AgentTokenRow[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<DiscoveryTab>("jobs");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [methodFilter, setMethodFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [openModal, setOpenModal] = useState<null | "config" | "run">(null);
  const [credentialModal, setCredentialModal] = useState<{
    connectorType: InfraConnectorType;
    editing?: DiscoveryCredentialSummary | null;
  } | null>(null);

  const q = search.trim().toLowerCase();

  const filteredJobs = useMemo(() => {
    return jobs.filter((j) => {
      if (statusFilter !== "all" && j.status !== statusFilter) return false;
      if (methodFilter !== "all" && j.method !== methodFilter) return false;
      if (!q) return true;
      return (
        j.title.toLowerCase().includes(q) ||
        j.jobCode.toLowerCase().includes(q) ||
        (j.scopeSummary ?? "").toLowerCase().includes(q)
      );
    });
  }, [jobs, q, statusFilter, methodFilter]);

  const filteredResults = useMemo(() => {
    return results.filter((r) => {
      if (statusFilter !== "all" && r.approvalStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        (r.hostname ?? "").toLowerCase().includes(q) ||
        (r.ipAddress ?? "").toLowerCase().includes(q) ||
        (r.serialNumber ?? "").toLowerCase().includes(q) ||
        (r.matchedCiName ?? "").toLowerCase().includes(q)
      );
    });
  }, [results, q, statusFilter]);

  const filteredFindings = useMemo(() => {
    return findings.filter((f) => {
      if (statusFilter !== "all" && f.status !== statusFilter) return false;
      if (!q) return true;
      return (
        f.title.toLowerCase().includes(q) ||
        (f.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [findings, q, statusFilter]);

  const filteredConfigs = useMemo(() => {
    return configurations.filter((c) => {
      if (methodFilter !== "all" && c.method !== methodFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [configurations, q, methodFilter]);

  function handleTabChange(tab: DiscoveryTab) {
    setActiveTab(tab);
    setStatusFilter("all");
    setPage(1);
  }

  function handleReview(
    resultId: string,
    decision: "approve_create" | "approve_update" | "reject"
  ) {
    setFeedback(null);
    startTransition(async () => {
      const res = await reviewDiscoveryResultAction({ resultId, decision });
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setFeedback({
        type: "success",
        message:
          decision === "approve_create"
            ? "Novo CI criado na CMDB a partir do Discovery."
            : decision === "approve_update"
            ? "CI existente atualizado com as especificações coletadas."
            : "Resultado marcado como rejeitado.",
      });
      router.refresh();
    });
  }

  function handleCancelJob(jobId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await cancelDiscoveryJobAction(jobId);
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setFeedback({ type: "success", message: "Tarefa cancelada." });
      router.refresh();
    });
  }

  function handleFindingStatus(
    findingId: string,
    status: "acknowledged" | "resolved" | "dismissed"
  ) {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateDiscoveryFindingStatusAction(findingId, status);
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setFeedback({ type: "success", message: "Achado atualizado." });
      router.refresh();
    });
  }

  function handleToggleConfig(cfg: DiscoveryConfigurationRow) {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleDiscoveryConfigAction(cfg.id, !cfg.isActive);
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setFeedback({
        type: "success",
        message: `Configuração "${cfg.name}" ${!cfg.isActive ? "ativada" : "desativada"}.`,
      });
      router.refresh();
    });
  }

  const tabs: Array<{
    id: DiscoveryTab;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    {
      id: "jobs",
      label: "Execuções",
      count: jobs.length,
      icon: <Activity className="h-4 w-4" />,
    },
    {
      id: "results",
      label: "Dispositivos & Aprovação",
      count: results.length,
      icon: <Cpu className="h-4 w-4" />,
    },
    {
      id: "findings",
      label: "Alterações & Achados",
      count: findings.filter((f) => f.status === "open").length,
      icon: <AlertTriangle className="h-4 w-4" />,
    },
    {
      id: "configs",
      label: "Configurações & Agenda",
      count: configurations.length,
      icon: <Settings2 className="h-4 w-4" />,
    },
    {
      id: "itam",
      label: "Cruzamento ITAM",
      count:
        itamCrossCheck.unmatchedAssets.length +
        itamCrossCheck.cisWithoutAsset.length,
      icon: <Server className="h-4 w-4" />,
    },
    {
      id: "agents",
      label: "Agentes Endpoint",
      count: agents.length,
      icon: <Laptop className="h-4 w-4" />,
    },
    {
      id: "connectors",
      label: "Conectores & Métodos",
      count: Object.keys(CONNECTOR_TYPE_META).length,
      icon: <Layers className="h-4 w-4" />,
    },
  ];

  const currentListLength =
    activeTab === "jobs"
      ? filteredJobs.length
      : activeTab === "results"
      ? filteredResults.length
      : activeTab === "findings"
      ? filteredFindings.length
      : activeTab === "configs"
      ? filteredConfigs.length
      : 0;

  const totalPages = Math.max(1, Math.ceil(currentListLength / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E3EAF2] bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E3F2FD] px-3 py-1 text-xs font-semibold text-[#1976D2]">
            <Radar className="h-3.5 w-3.5" />
            Discovery & Inventory Automation
          </div>
          <h1 className="mt-2 text-xl font-bold text-[#263445]">
            Descoberta Automatizada e Conciliação de Inventário
          </h1>
          <p className="mt-1 text-sm text-[#607286]">
            Coleta real de host, importação de inventários externos, detecção de duplicidades, fluxo de aprovação para CMDB e cruzamento com ITAM e SAM.
          </p>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOpenModal("config")}
            >
              <Plus className="h-4 w-4" />
              Nova Configuração
            </Button>
            <Button size="sm" onClick={() => setOpenModal("run")}>
              <Play className="h-4 w-4" />
              Executar Discovery
            </Button>
          </div>
        )}
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.type} message={feedback.message} />
      )}

      <DiscoveryDashboard metrics={metrics} />

      <Card className="overflow-hidden border-[#E3EAF2] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E3EAF2] bg-[#F5F9FF] p-4">
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-[#2196F3] text-white shadow-sm"
                      : "bg-white text-[#607286] hover:bg-[#E3F2FD] hover:text-[#1976D2]"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-[#E3F2FD] text-[#1976D2]"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8CA0]" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Filtrar por código, hostname, IP, serial..."
                className="w-full rounded-xl border border-[#DCE5F0] bg-white py-2 pl-9 pr-3 text-sm text-[#263445] outline-none focus:border-[#2196F3]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {(activeTab === "jobs" || activeTab === "configs") && (
                <select
                  value={methodFilter}
                  onChange={(e) => {
                    setMethodFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs text-[#263445] outline-none focus:border-[#2196F3]"
                >
                  <option value="all">Todos os métodos</option>
                  {Object.entries(DISCOVERY_METHOD_META).map(([k, m]) => (
                    <option key={k} value={k}>
                      {m.label}
                    </option>
                  ))}
                </select>
              )}

              {activeTab === "jobs" && (
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs text-[#263445] outline-none focus:border-[#2196F3]"
                >
                  <option value="all">Todos os status</option>
                  {Object.entries(JOB_STATUS_META).map(([k, m]) => (
                    <option key={k} value={k}>
                      {m.label}
                    </option>
                  ))}
                </select>
              )}

              {activeTab === "results" && (
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs text-[#263445] outline-none focus:border-[#2196F3]"
                >
                  <option value="all">Todas aprovações</option>
                  {Object.entries(APPROVAL_STATUS_META).map(([k, m]) => (
                    <option key={k} value={k}>
                      {m.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </div>

        <div className="p-4">
          {activeTab === "jobs" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E3EAF2] text-xs font-semibold uppercase text-[#607286]">
                    <th className="py-2.5 pr-4">Tarefa</th>
                    <th className="py-2.5 pr-4">Método / Escopo</th>
                    <th className="py-2.5 pr-4">Resultados</th>
                    <th className="py-2.5 pr-4">Início / Término</th>
                    <th className="py-2.5 pr-4">Status</th>
                    {canManage && <th className="py-2.5 text-right">Ações</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F8]">
                  {filteredJobs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={canManage ? 6 : 5}
                        className="py-8 text-center text-sm text-[#7A8CA0]"
                      >
                        Nenhuma execução de Discovery registrada ainda.
                      </td>
                    </tr>
                  ) : (
                    filteredJobs
                      .slice(startIdx, startIdx + PAGE_SIZE)
                      .map((j) => {
                        const st = JOB_STATUS_META[j.status];
                        return (
                          <tr key={j.id} className="hover:bg-[#F5F9FF]/60">
                            <td className="py-3 pr-4">
                              <div className="font-semibold text-[#263445]">
                                {j.title}
                              </div>
                              <div className="text-xs text-[#7A8CA0]">
                                {j.jobCode} · modo: {j.executionMode}
                              </div>
                            </td>
                            <td className="py-3 pr-4 text-xs text-[#435366]">
                              <div className="font-medium">
                                {DISCOVERY_METHOD_META[j.method].label}
                              </div>
                              <div className="text-[#7A8CA0]">
                                {j.scopeSummary || "Escopo padrão"}
                              </div>
                            </td>
                            <td className="py-3 pr-4 text-xs text-[#435366]">
                              <div>
                                <span className="font-semibold text-[#263445]">
                                  {j.totalFound}
                                </span>{" "}
                                encontrados ({j.newCount} novos, {j.updatedCount} atualiz.)
                              </div>
                              <div className="text-[#7A8CA0]">
                                {j.duplicateCount} duplic. · {j.conflictCount} confl. ·{" "}
                                {j.failedCount} falhas
                              </div>
                              {j.errorMessage && (
                                <div className="mt-1 text-rose-700">
                                  {j.errorMessage}
                                </div>
                              )}
                            </td>
                            <td className="py-3 pr-4 text-xs text-[#607286]">
                              <div>Início: {formatDateTimeBr(j.startedAt)}</div>
                              <div>Fim: {formatDateTimeBr(j.finishedAt)}</div>
                            </td>
                            <td className="py-3 pr-4">
                              <Badge variant={st.variant}>{st.label}</Badge>
                            </td>
                            {canManage && (
                              <td className="py-3 text-right">
                                {(j.status === "draft" ||
                                  j.status === "scheduled" ||
                                  j.status === "pending") && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    disabled={isPending}
                                    onClick={() => handleCancelJob(j.id)}
                                  >
                                    <XCircle className="h-3.5 w-3.5 text-rose-600" />
                                    Cancelar
                                  </Button>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "results" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E3EAF2] text-xs font-semibold uppercase text-[#607286]">
                    <th className="py-2.5 pr-4">Dispositivo / Rede</th>
                    <th className="py-2.5 pr-4">Hardware & SO</th>
                    <th className="py-2.5 pr-4">Correspondência CMDB / ITAM</th>
                    <th className="py-2.5 pr-4">Aprovação</th>
                    {canManage && <th className="py-2.5 text-right">Ações</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F8]">
                  {filteredResults.length === 0 ? (
                    <tr>
                      <td
                        colSpan={canManage ? 5 : 4}
                        className="py-8 text-center text-sm text-[#7A8CA0]"
                      >
                        Nenhum resultado coletado ainda.
                      </td>
                    </tr>
                  ) : (
                    filteredResults
                      .slice(startIdx, startIdx + PAGE_SIZE)
                      .map((r) => {
                        const mMeta = MATCH_STATUS_META[r.matchStatus];
                        const aMeta = APPROVAL_STATUS_META[r.approvalStatus];
                        const osName = String(r.osData.name ?? "");
                        const osVer = String(r.osData.version ?? "");
                        const ramGb = r.hardwareData.ramGb
                          ? `${r.hardwareData.ramGb} GB RAM`
                          : "";
                        const cores = r.hardwareData.cpuCores
                          ? `${r.hardwareData.cpuCores} cores`
                          : "";

                        return (
                          <tr key={r.id} className="hover:bg-[#F5F9FF]/60">
                            <td className="py-3 pr-4">
                              <div className="font-semibold text-[#263445]">
                                {r.hostname || r.ipAddress || r.serialNumber || "Dispositivo"}
                              </div>
                              <div className="text-xs text-[#7A8CA0]">
                                IP: {r.ipAddress ?? "—"} · MAC: {r.macAddress ?? "—"}
                              </div>
                              <div className="text-[11px] text-[#7A8CA0]">
                                Fonte: {SOURCE_RELIABILITY_LABELS[r.sourceReliability]}
                              </div>
                            </td>
                            <td className="py-3 pr-4 text-xs text-[#435366]">
                              <div>
                                {[r.manufacturer, r.model].filter(Boolean).join(" ") ||
                                  "Fabricante/modelo não informado"}
                              </div>
                              <div className="text-[#7A8CA0]">
                                {[osName, osVer].filter(Boolean).join(" ") || "SO —"}
                                {cores || ramGb
                                  ? ` · ${[cores, ramGb].filter(Boolean).join(" / ")}`
                                  : ""}
                              </div>
                              {r.softwareData.length > 0 && (
                                <div className="text-[#1976D2]">
                                  {r.softwareData.length} software(s) coletado(s)
                                </div>
                              )}
                            </td>
                            <td className="py-3 pr-4 text-xs">
                              <Badge variant={mMeta.variant}>{mMeta.label}</Badge>
                              {r.matchedCiCode && (
                                <div className="mt-1 font-medium text-[#1976D2]">
                                  CI: {r.matchedCiCode} ({r.matchedCiName})
                                </div>
                              )}
                              {r.matchedAssetTag && (
                                <div className="text-[#607286]">
                                  Ativo ITAM: {r.matchedAssetTag}
                                </div>
                              )}
                              {r.conflictDetails.length > 0 && (
                                <div className="mt-1 text-amber-700">
                                  Conflito em:{" "}
                                  {r.conflictDetails.map((c) => c.field).join(", ")}
                                </div>
                              )}
                            </td>
                            <td className="py-3 pr-4">
                              <Badge variant={aMeta.variant}>{aMeta.label}</Badge>
                            </td>
                            {canManage && (
                              <td className="py-3 text-right">
                                {r.approvalStatus === "pending" && (
                                  <div className="inline-flex flex-wrap justify-end gap-1.5">
                                    {!r.matchedCiId &&
                                      r.matchStatus !== "possible_duplicate" && (
                                        <Button
                                          size="sm"
                                          disabled={isPending}
                                          onClick={() =>
                                            handleReview(r.id, "approve_create")
                                          }
                                        >
                                          <CheckCircle2 className="h-3.5 w-3.5" />
                                          Criar CI
                                        </Button>
                                      )}
                                    {r.matchedCiId && (
                                      <Button
                                        size="sm"
                                        variant="secondary"
                                        disabled={isPending}
                                        onClick={() =>
                                          handleReview(r.id, "approve_update")
                                        }
                                      >
                                        <ShieldCheck className="h-3.5 w-3.5" />
                                        Atualizar CI
                                      </Button>
                                    )}
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      disabled={isPending}
                                      onClick={() => handleReview(r.id, "reject")}
                                    >
                                      Rejeitar
                                    </Button>
                                  </div>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "findings" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E3EAF2] text-xs font-semibold uppercase text-[#607286]">
                    <th className="py-2.5 pr-4">Achado / Alteração</th>
                    <th className="py-2.5 pr-4">Tipo</th>
                    <th className="py-2.5 pr-4">Severidade</th>
                    <th className="py-2.5 pr-4">Status</th>
                    {canManage && <th className="py-2.5 text-right">Ações</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F8]">
                  {filteredFindings.length === 0 ? (
                    <tr>
                      <td
                        colSpan={canManage ? 5 : 4}
                        className="py-8 text-center text-sm text-[#7A8CA0]"
                      >
                        Nenhuma alteração ou inconsistência detectada.
                      </td>
                    </tr>
                  ) : (
                    filteredFindings
                      .slice(startIdx, startIdx + PAGE_SIZE)
                      .map((f) => (
                        <tr key={f.id} className="hover:bg-[#F5F9FF]/60">
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-[#263445]">
                              {f.title}
                            </div>
                            <div className="text-xs text-[#607286]">
                              {f.description ?? "—"}
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#435366]">
                            {FINDING_TYPE_LABELS[f.findingType]}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge
                              variant={
                                f.severity === "critical"
                                  ? "danger"
                                  : f.severity === "warning"
                                  ? "warning"
                                  : "info"
                              }
                            >
                              {f.severity}
                            </Badge>
                          </td>
                          <td className="py-3 pr-4">
                            <Badge
                              variant={
                                f.status === "resolved"
                                  ? "success"
                                  : f.status === "open"
                                  ? "warning"
                                  : "neutral"
                              }
                            >
                              {f.status}
                            </Badge>
                          </td>
                          {canManage && (
                            <td className="py-3 text-right">
                              {f.status === "open" && (
                                <div className="inline-flex gap-1.5">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    disabled={isPending}
                                    onClick={() =>
                                      handleFindingStatus(f.id, "acknowledged")
                                    }
                                  >
                                    Reconhecer
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    disabled={isPending}
                                    onClick={() =>
                                      handleFindingStatus(f.id, "resolved")
                                    }
                                  >
                                    Resolver
                                  </Button>
                                </div>
                              )}
                            </td>
                          )}
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "configs" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E3EAF2] text-xs font-semibold uppercase text-[#607286]">
                    <th className="py-2.5 pr-4">Configuração</th>
                    <th className="py-2.5 pr-4">Método / Conector</th>
                    <th className="py-2.5 pr-4">Agendamento</th>
                    <th className="py-2.5 pr-4">Regras CMDB</th>
                    <th className="py-2.5 pr-4">Status</th>
                    {canManage && <th className="py-2.5 text-right">Ações</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F8]">
                  {filteredConfigs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={canManage ? 6 : 5}
                        className="py-8 text-center text-sm text-[#7A8CA0]"
                      >
                        Nenhuma configuração cadastrada.
                      </td>
                    </tr>
                  ) : (
                    filteredConfigs
                      .slice(startIdx, startIdx + PAGE_SIZE)
                      .map((c) => (
                        <tr key={c.id} className="hover:bg-[#F5F9FF]/60">
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-[#263445]">
                              {c.name}
                            </div>
                            <div className="text-xs text-[#7A8CA0]">
                              {c.scopeTargets.length > 0
                                ? c.scopeTargets.join(", ")
                                : "Escopo padrão"}
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#435366]">
                            <div>{DISCOVERY_METHOD_META[c.method].label}</div>
                            <div className="text-[#7A8CA0]">
                              {CONNECTOR_TYPE_META[c.connectorType].label}
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#435366]">
                            <div className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-[#2196F3]" />
                              {SCHEDULE_FREQUENCY_LABELS[c.scheduleFrequency]}
                            </div>
                            {c.scheduleCronOrInterval && (
                              <div className="text-[#7A8CA0]">
                                {c.scheduleCronOrInterval}
                              </div>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#607286]">
                            <div>
                              Aprovação:{" "}
                              {c.requireApprovalForNewCis ? "Obrigatória" : "Opcional"}
                            </div>
                            <div>
                              Auto-update specs:{" "}
                              {c.autoUpdateExistingCis ? "Sim" : "Não"}
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant={c.isActive ? "success" : "neutral"}>
                              {c.isActive ? "Ativa" : "Inativa"}
                            </Badge>
                          </td>
                          {canManage && (
                            <td className="py-3 text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={isPending}
                                onClick={() => handleToggleConfig(c)}
                              >
                                {c.isActive ? "Desativar" : "Ativar"}
                              </Button>
                            </td>
                          )}
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "itam" && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-4">
                <h3 className="text-sm font-bold text-[#263445]">
                  Ativos ITAM sem CI associado ({itamCrossCheck.unmatchedAssets.length})
                </h3>
                <p className="mt-1 text-xs text-[#607286]">
                  Ativos patrimoniais que ainda não possuem correspondência vinculada na CMDB.
                </p>
                <div className="mt-3 space-y-2">
                  {itamCrossCheck.unmatchedAssets.length === 0 ? (
                    <p className="text-xs text-[#7A8CA0]">
                      Todos os ativos possuem CI vinculado.
                    </p>
                  ) : (
                    itamCrossCheck.unmatchedAssets.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs border border-[#E3EAF2]"
                      >
                        <span className="font-semibold text-[#263445]">
                          {a.assetTag} — {a.name}
                        </span>
                        <span className="text-[#7A8CA0]">
                          SN: {a.serialNumber ?? "—"}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-4">
                <h3 className="text-sm font-bold text-[#263445]">
                  CIs sem Ativo ITAM vinculado ({itamCrossCheck.cisWithoutAsset.length})
                </h3>
                <p className="mt-1 text-xs text-[#607286]">
                  Configuration Items técnicos sem registro patrimonial associado (o Discovery não cria baixas ou aquisições automaticamente).
                </p>
                <div className="mt-3 space-y-2">
                  {itamCrossCheck.cisWithoutAsset.length === 0 ? (
                    <p className="text-xs text-[#7A8CA0]">
                      Todos os CIs possuem ativo patrimonial associado.
                    </p>
                  ) : (
                    itamCrossCheck.cisWithoutAsset.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs border border-[#E3EAF2]"
                      >
                        <span className="font-semibold text-[#1976D2]">
                          {c.code} — {c.name}
                        </span>
                        <span className="text-[#7A8CA0]">
                          SN: {c.serialNumber ?? "—"}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === "agents" && (
            <AgentsConsole
              agents={agents}
              tokens={agentTokens}
              canManage={canManage}
              onFeedback={setFeedback}
            />
          )}

          {activeTab === "connectors" && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {Object.entries(CONNECTOR_TYPE_META).map(([key, meta]) => {
                const isInfra = isInfraConnectorType(key);
                const creds = isInfra
                  ? credentials.filter((c) => c.connectorType === key)
                  : [];
                const activeCreds = creds.filter((c) => c.isActive).length;

                return (
                  <div
                    key={key}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-sm text-[#263445]">
                          {meta.label}
                        </div>
                        <p className="mt-1 text-xs text-[#607286]">{meta.note}</p>
                      </div>
                      <Badge variant={meta.enabled ? "success" : "warning"}>
                        {isInfra
                          ? activeCreds > 0
                            ? `Operacional (${activeCreds})`
                            : "Operacional • Sem credencial"
                          : meta.enabled
                          ? "Operacional"
                          : "Dependente infra"}
                      </Badge>
                    </div>

                    {isInfra && (
                      <div className="space-y-2 border-t border-[#E3EAF2] pt-2.5">
                        {creds.length > 0 && (
                          <div className="space-y-1.5">
                            {creds.map((cred) => (
                              <div
                                key={cred.id}
                                className="flex items-center justify-between gap-2 rounded-lg border border-[#E3EAF2] bg-white px-2.5 py-1.5 text-xs"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    canManage &&
                                    setCredentialModal({
                                      connectorType: key,
                                      editing: cred,
                                    })
                                  }
                                  className="text-left font-medium text-[#263445] hover:text-[#1976D2] truncate"
                                >
                                  <KeyRound className="mr-1.5 inline h-3 w-3 text-[#1976D2]" />
                                  {cred.name}
                                </button>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    disabled={!canManage || isPending}
                                    onClick={() => {
                                      startTransition(async () => {
                                        const res = await toggleDiscoveryCredentialAction(
                                          cred.id,
                                          !cred.isActive
                                        );
                                        if (!res.ok) {
                                          setFeedback({ type: "error", message: res.error });
                                          return;
                                        }
                                        router.refresh();
                                      });
                                    }}
                                    className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                                      cred.isActive
                                        ? "bg-emerald-50 text-emerald-700"
                                        : "bg-slate-100 text-slate-500"
                                    }`}
                                  >
                                    {cred.isActive ? "Ativa" : "Inativa"}
                                  </button>
                                  {canManage && (
                                    <button
                                      type="button"
                                      disabled={isPending}
                                      onClick={() => {
                                        startTransition(async () => {
                                          const res = await deleteDiscoveryCredentialAction(cred.id);
                                          if (!res.ok) {
                                            setFeedback({ type: "error", message: res.error });
                                            return;
                                          }
                                          setFeedback({
                                            type: "success",
                                            message: `Credencial "${cred.name}" removida.`,
                                          });
                                          router.refresh();
                                        });
                                      }}
                                      className="rounded p-1 text-[#7A8CA0] hover:bg-rose-50 hover:text-rose-600"
                                      title="Remover credencial"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {canManage && (
                          <div className="flex justify-end">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setCredentialModal({
                                  connectorType: key,
                                  editing: null,
                                })
                              }
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                              {creds.length > 0 ? "Nova Credencial" : "Configurar Credencial"}
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {currentListLength > PAGE_SIZE && (
            <div className="mt-4 flex items-center justify-between border-t border-[#E3EAF2] pt-3 text-xs text-[#607286]">
              <span>
                Página {safePage} de {totalPages} ({currentListLength} registros)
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

      <DiscoveryConfigModal
        open={openModal === "config"}
        onClose={() => setOpenModal(null)}
        onSaved={(msg) => {
          setOpenModal(null);
          setFeedback({ type: "success", message: msg });
          router.refresh();
        }}
      />
      <RunDiscoveryModal
        open={openModal === "run"}
        configurations={configurations}
        onClose={() => setOpenModal(null)}
        onExecuted={(msg) => {
          setOpenModal(null);
          setFeedback({ type: "success", message: msg });
          router.refresh();
        }}
      />
      <ConnectorCredentialModal
        key={`${credentialModal?.connectorType ?? "none"}-${credentialModal?.editing?.id ?? "new"}`}
        open={Boolean(credentialModal)}
        connectorType={credentialModal?.connectorType ?? null}
        editing={credentialModal?.editing ?? null}
        onClose={() => setCredentialModal(null)}
        onSaved={(msg) => {
          setCredentialModal(null);
          setFeedback({ type: "success", message: msg });
          router.refresh();
        }}
      />
    </div>
  );
}
