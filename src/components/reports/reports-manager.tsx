"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Download,
  History,
  Layers,
  Plus,
  Save,
  SlidersHorizontal,
} from "lucide-react";
import {
  ReportScheduleFrequency,
  ReportSourceModule,
  ReportVisualization,
} from "@/types/database";
import {
  MODULE_CATALOG_META,
  PERIOD_PRESET_LABELS,
  ReportPeriodPreset,
  VISUALIZATION_LABELS,
} from "@/modules/reports/constants";
import {
  logReportExecutionAction,
  saveReportConfigAction,
  saveReportScheduleAction,
} from "@/modules/reports/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

type ReportTab = "executive" | "modules" | "builder" | "schedules" | "history";

const PAGE_SIZE = 10;

function formatMoneyBr(val: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(val);
}

export function ReportsManager({
  executive,
  allowedModules,
  moduleDatasets,
  savedConfigs,
  schedules,
  executionHistory,
  activePeriod,
  customStart,
  customEnd,
  canBuild,
  canExport,
  canSchedule,
}: {
  executive: {
    organizationsCount: number;
    activeUsersCount: number;
    cisCount: number;
    assetsCount: number;
    softwareCount: number;
    incidentsCount: number;
    problemsCount: number;
    changesCount: number;
    publishedArticlesCount: number;
    openIncidentsCount: number;
    criticalIncidentsCount: number;
    problemsInInvestigationCount: number;
    changesAwaitingApprovalCount: number;
    assetsInMaintenanceCount: number;
    expiringLicensesCount: number;
    discoveredDevicesCount: number;
    avgFirstResponseMinutes: number | null;
    avgResolutionMinutes: number | null;
    slaCompliancePct: number | null;
    changeSuccessRatePct: number | null;
    totalAcquisitionCost: number;
    totalCurrentAssetValue: number;
    saasRecurringTotal: number;
  };
  allowedModules: ReportSourceModule[];
  moduleDatasets: Partial<
    Record<ReportSourceModule, Array<Record<string, string | number | null>>>
  >;
  savedConfigs: Array<{
    id: string;
    name: string;
    description: string | null;
    sourceModule: ReportSourceModule;
    selectedFields: string[];
    groupBy: string | null;
    visualization: ReportVisualization;
    createdAt: string;
  }>;
  schedules: Array<{
    id: string;
    name: string;
    reportKey: string;
    frequency: ReportScheduleFrequency;
    recipients: string[];
    isActive: boolean;
    createdAt: string;
  }>;
  executionHistory: Array<{
    id: string;
    reportName: string;
    sourceModule: string;
    exportFormat: "view" | "csv";
    rowCount: number;
    status: "completed" | "failed";
    executedByName: string;
    executedAt: string;
  }>;
  activePeriod: ReportPeriodPreset;
  customStart: string;
  customEnd: string;
  canBuild: boolean;
  canExport: boolean;
  canSchedule: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<ReportTab>("executive");
  const [period, setPeriod] = useState<ReportPeriodPreset>(activePeriod);
  const [startInput, setStartInput] = useState(customStart);
  const [endInput, setEndInput] = useState(customEnd);
  const [selectedModule, setSelectedModule] = useState<ReportSourceModule>(
    allowedModules[0] ?? "incidents"
  );
  const [page, setPage] = useState(1);

  // Builder state
  const [builderModule, setBuilderModule] = useState<ReportSourceModule>(
    allowedModules[0] ?? "incidents"
  );
  const [builderFields, setBuilderFields] = useState<string[]>(
    MODULE_CATALOG_META[allowedModules[0] ?? "incidents"].allowedFields
      .slice(0, 4)
      .map((f) => f.key)
  );
  const [builderGroupBy, setBuilderGroupBy] = useState<string>("");
  const [builderViz, setBuilderViz] = useState<ReportVisualization>("table");
  const [builderName, setBuilderName] = useState("");
  const [builderFilterText, setBuilderFilterText] = useState("");

  // Schedule state
  const [schedName, setSchedName] = useState("");
  const [schedModule, setSchedModule] = useState<ReportSourceModule>(
    allowedModules[0] ?? "incidents"
  );
  const [schedFreq, setSchedFreq] = useState<ReportScheduleFrequency>("weekly");
  const [schedRecipients, setSchedRecipients] = useState("");

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  function applyPeriod(nextPeriod: ReportPeriodPreset) {
    setPeriod(nextPeriod);
    const params = new URLSearchParams();
    params.set("period", nextPeriod);
    if (nextPeriod === "custom") {
      if (startInput) params.set("start", startInput);
      if (endInput) params.set("end", endInput);
    }
    router.push(`/reports?${params.toString()}`);
  }

  const currentModuleRows = useMemo(
    () => moduleDatasets[selectedModule] ?? [],
    [moduleDatasets, selectedModule]
  );
  const currentModuleFields =
    MODULE_CATALOG_META[selectedModule]?.allowedFields ?? [];
  const totalPages = Math.max(1, Math.ceil(currentModuleRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = currentModuleRows.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  // Builder computed rows & grouping
  const builderRawRows = useMemo(() => {
    const rows = moduleDatasets[builderModule] ?? [];
    const q = builderFilterText.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      Object.values(r).some((v) => String(v ?? "").toLowerCase().includes(q))
    );
  }, [moduleDatasets, builderModule, builderFilterText]);

  const builderGrouped = useMemo(() => {
    if (!builderGroupBy) return [];
    const map = new Map<string, number>();
    for (const r of builderRawRows) {
      const k = String(r[builderGroupBy] ?? "Não informado");
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);
  }, [builderRawRows, builderGroupBy]);

  function handleExportCsv(
    reportKey: string,
    reportName: string,
    sourceModule: ReportSourceModule,
    fields: Array<{ key: string; label: string }>,
    rows: Array<Record<string, string | number | null>>
  ) {
    if (!canExport) return;
    const esc = (v: unknown) => {
      const s = v === null || v === undefined ? "" : String(v);
      return s.includes(",") || s.includes('"') || s.includes("\n")
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };
    const header = fields.map((f) => esc(f.label)).join(",");
    const body = rows.map((r) => fields.map((f) => esc(r[f.key])).join(","));
    const csv = [header, ...body].join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `relatorio-${sourceModule}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    startTransition(async () => {
      await logReportExecutionAction({
        reportKey,
        reportName,
        sourceModule,
        exportFormat: "csv",
        rowCount: rows.length,
        filters: { period },
      });
      router.refresh();
    });
  }

  function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await saveReportConfigAction({
        name: builderName,
        sourceModule: builderModule,
        selectedFields: builderFields,
        groupBy: builderGroupBy || undefined,
        visualization: builderViz,
      });
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setBuilderName("");
      setFeedback({ type: "success", message: "Relatório personalizado salvo." });
      router.refresh();
    });
  }

  function handleSaveSchedule(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await saveReportScheduleAction({
        name: schedName,
        reportKey: schedModule,
        frequency: schedFreq,
        recipients: schedRecipients,
      });
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setSchedName("");
      setSchedRecipients("");
      setFeedback({
        type: "success",
        message: "Configuração de agendamento salva (execução automática requer worker externo).",
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E3EAF2] bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E3F2FD] px-3 py-1 text-xs font-semibold text-[#1976D2]">
            <BarChart3 className="h-3.5 w-3.5" />
            Reports & Analytics
          </div>
          <h1 className="mt-2 text-xl font-bold text-[#263445]">
            Relatórios Corporativos e Análises Gerenciais
          </h1>
          <p className="mt-1 text-sm text-[#607286]">
            Dashboard executivo consolidado, relatórios por módulo, construtor personalizado com exportação CSV e histórico auditado.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={period}
            onChange={(e) => applyPeriod(e.target.value as ReportPeriodPreset)}
            className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs font-semibold text-[#263445]"
          >
            {Object.entries(PERIOD_PRESET_LABELS).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
          {period === "custom" && (
            <>
              <input
                type="date"
                value={startInput}
                onChange={(e) => setStartInput(e.target.value)}
                className="rounded-xl border border-[#DCE5F0] bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="date"
                value={endInput}
                onChange={(e) => setEndInput(e.target.value)}
                className="rounded-xl border border-[#DCE5F0] bg-white px-2.5 py-1.5 text-xs"
              />
              <Button size="sm" onClick={() => applyPeriod("custom")}>
                Aplicar
              </Button>
            </>
          )}
        </div>
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.type} message={feedback.message} />
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "executive", label: "Dashboard Executivo", icon: <BarChart3 className="h-4 w-4" /> },
            { id: "modules", label: "Relatórios por Módulo", icon: <Layers className="h-4 w-4" /> },
            { id: "builder", label: "Construtor Personalizado", icon: <SlidersHorizontal className="h-4 w-4" /> },
            { id: "schedules", label: "Agendamentos", icon: <CalendarClock className="h-4 w-4" /> },
            { id: "history", label: "Histórico", icon: <History className="h-4 w-4" /> },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              tab === t.id
                ? "bg-[#2196F3] text-white shadow-sm"
                : "bg-white text-[#607286] border border-[#E3EAF2] hover:bg-[#E3F2FD]"
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {tab === "executive" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="border-[#E3EAF2] bg-white p-4">
              <p className="text-xs font-semibold uppercase text-[#607286]">
                Organizações / Usuários Ativos
              </p>
              <p className="mt-1.5 text-2xl font-bold text-[#263445]">
                {executive.organizationsCount} / {executive.activeUsersCount}
              </p>
              <p className="mt-1 text-xs text-[#7A8CA0]">
                {executive.cisCount} CIs · {executive.assetsCount} ativos ·{" "}
                {executive.softwareCount} softwares
              </p>
            </Card>

            <Card className="border-[#E3EAF2] bg-white p-4">
              <p className="text-xs font-semibold uppercase text-[#607286]">
                Operação ITSM (Inc / Prob / Chg)
              </p>
              <p className="mt-1.5 text-2xl font-bold text-[#263445]">
                {executive.incidentsCount} / {executive.problemsCount} /{" "}
                {executive.changesCount}
              </p>
              <p className="mt-1 text-xs text-[#7A8CA0]">
                {executive.openIncidentsCount} inc. abertos ·{" "}
                {executive.criticalIncidentsCount} críticos ·{" "}
                {executive.changesAwaitingApprovalCount} mud. pendentes
              </p>
            </Card>

            <Card className="border-[#E3EAF2] bg-white p-4">
              <p className="text-xs font-semibold uppercase text-[#607286]">
                SLA & Taxa de Sucesso Mudanças
              </p>
              <p className="mt-1.5 text-2xl font-bold text-[#1976D2]">
                {executive.slaCompliancePct !== null
                  ? `${executive.slaCompliancePct}%`
                  : "—"}{" "}
                /{" "}
                {executive.changeSuccessRatePct !== null
                  ? `${executive.changeSuccessRatePct}%`
                  : "—"}
              </p>
              <p className="mt-1 text-xs text-[#7A8CA0]">
                1ª Resp:{" "}
                {executive.avgFirstResponseMinutes !== null
                  ? `${executive.avgFirstResponseMinutes}m`
                  : "—"}{" "}
                · Resol:{" "}
                {executive.avgResolutionMinutes !== null
                  ? `${executive.avgResolutionMinutes}m`
                  : "—"}
              </p>
            </Card>

            <Card className="border-[#E3EAF2] bg-white p-4">
              <p className="text-xs font-semibold uppercase text-[#607286]">
                Financeiro Registrado (ITAM / SaaS)
              </p>
              <p className="mt-1.5 text-xl font-bold text-[#263445]">
                {formatMoneyBr(executive.totalAcquisitionCost)}
              </p>
              <p className="mt-1 text-xs text-[#7A8CA0]">
                Valor atual: {formatMoneyBr(executive.totalCurrentAssetValue)} ·
                SaaS: {formatMoneyBr(executive.saasRecurringTotal)}
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card className="border-[#E3EAF2] bg-white p-4 text-xs space-y-1.5">
              <h3 className="font-bold uppercase text-[#607286]">
                Saúde de Ativos & Licenças
              </h3>
              <div>
                Ativos em manutenção:{" "}
                <strong>{executive.assetsInMaintenanceCount}</strong>
              </div>
              <div>
                Licenças próximas do vencimento:{" "}
                <strong>{executive.expiringLicensesCount}</strong>
              </div>
              <div>
                Dispositivos descobertos:{" "}
                <strong>{executive.discoveredDevicesCount}</strong>
              </div>
            </Card>
            <Card className="border-[#E3EAF2] bg-white p-4 text-xs space-y-1.5">
              <h3 className="font-bold uppercase text-[#607286]">
                Problemas & Conhecimento
              </h3>
              <div>
                Problemas em investigação:{" "}
                <strong>{executive.problemsInInvestigationCount}</strong>
              </div>
              <div>
                Artigos publicados na KB:{" "}
                <strong>{executive.publishedArticlesCount}</strong>
              </div>
            </Card>
            <Card className="border-[#E3EAF2] bg-white p-4 text-xs space-y-1.5">
              <h3 className="font-bold uppercase text-[#607286]">
                Transparência dos Dados
              </h3>
              <p className="text-[#607286]">
                Todos os indicadores são calculados em tempo real sobre os registros reais da organização ativa respeitando RLS e permissões RBAC.
              </p>
            </Card>
          </div>
        </div>
      )}

      {tab === "modules" && (
        <Card className="border-[#E3EAF2] bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {allowedModules.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setSelectedModule(m);
                    setPage(1);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    selectedModule === m
                      ? "bg-[#2196F3] text-white"
                      : "bg-[#F5F9FF] text-[#607286]"
                  }`}
                >
                  {MODULE_CATALOG_META[m].label}
                </button>
              ))}
            </div>
            {canExport && (
              <Button
                size="sm"
                disabled={isPending}
                onClick={() =>
                  handleExportCsv(
                    `module_${selectedModule}`,
                    MODULE_CATALOG_META[selectedModule].label,
                    selectedModule,
                    currentModuleFields,
                    currentModuleRows
                  )
                }
              >
                <Download className="h-3.5 w-3.5" />
                Exportar CSV ({currentModuleRows.length})
              </Button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3EAF2] font-semibold uppercase text-[#607286]">
                  {currentModuleFields.map((f) => (
                    <th key={f.key} className="py-2 pr-4">
                      {f.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F8]">
                {pageItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={currentModuleFields.length}
                      className="py-8 text-center text-[#7A8CA0]"
                    >
                      Nenhum registro disponível neste módulo para o período selecionado.
                    </td>
                  </tr>
                ) : (
                  pageItems.map((row, idx) => (
                    <tr key={idx} className="hover:bg-[#F5F9FF]/60">
                      {currentModuleFields.map((f) => (
                        <td key={f.key} className="py-2.5 pr-4 text-[#263445]">
                          {String(row[f.key] ?? "—")}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {currentModuleRows.length > PAGE_SIZE && (
            <div className="flex items-center justify-between border-t border-[#E3EAF2] pt-3 text-xs text-[#607286]">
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
        </Card>
      )}

      {tab === "builder" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="border-[#E3EAF2] bg-white p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#263445]">
              Construtor Seguro de Relatórios
            </h2>
            <form onSubmit={handleSaveConfig} className="space-y-3 text-xs">
              <select
                value={builderModule}
                onChange={(e) => {
                  const m = e.target.value as ReportSourceModule;
                  setBuilderModule(m);
                  setBuilderFields(
                    MODULE_CATALOG_META[m].allowedFields
                      .slice(0, 4)
                      .map((f) => f.key)
                  );
                  setBuilderGroupBy("");
                }}
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2"
              >
                {allowedModules.map((m) => (
                  <option key={m} value={m}>
                    {MODULE_CATALOG_META[m].label}
                  </option>
                ))}
              </select>

              <div className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-3 space-y-1">
                <div className="font-semibold text-[#263445]">
                  Campos Autorizados
                </div>
                {MODULE_CATALOG_META[builderModule].allowedFields.map((f) => (
                  <label key={f.key} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={builderFields.includes(f.key)}
                      onChange={() =>
                        setBuilderFields((prev) =>
                          prev.includes(f.key)
                            ? prev.filter((x) => x !== f.key)
                            : [...prev, f.key]
                        )
                      }
                      className="accent-[#2196F3]"
                    />
                    <span>{f.label}</span>
                  </label>
                ))}
              </div>

              <select
                value={builderGroupBy}
                onChange={(e) => setBuilderGroupBy(e.target.value)}
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2"
              >
                <option value="">Sem agrupamento</option>
                {MODULE_CATALOG_META[builderModule].allowedFields.map((f) => (
                  <option key={f.key} value={f.key}>
                    Agrupar por: {f.label}
                  </option>
                ))}
              </select>

              <select
                value={builderViz}
                onChange={(e) =>
                  setBuilderViz(e.target.value as ReportVisualization)
                }
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2"
              >
                {Object.entries(VISUALIZATION_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={builderFilterText}
                onChange={(e) => setBuilderFilterText(e.target.value)}
                placeholder="Filtrar registros..."
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2"
              />

              {canBuild && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={builderName}
                    onChange={(e) => setBuilderName(e.target.value)}
                    placeholder="Nome para salvar *"
                    className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2"
                  />
                  <Button type="submit" size="sm" disabled={isPending}>
                    <Save className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </form>

            {savedConfigs.length > 0 && (
              <div className="border-t border-[#E3EAF2] pt-3 space-y-1.5 text-xs">
                <div className="font-bold text-[#607286]">
                  Salvos ({savedConfigs.length})
                </div>
                {savedConfigs.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setBuilderModule(c.sourceModule);
                      setBuilderFields(c.selectedFields);
                      setBuilderGroupBy(c.groupBy ?? "");
                      setBuilderViz(c.visualization);
                    }}
                    className="block w-full rounded-lg bg-[#F5F9FF] px-3 py-1.5 text-left font-medium text-[#1976D2] hover:bg-[#E3F2FD]"
                  >
                    {c.name} ({c.sourceModule})
                  </button>
                ))}
              </div>
            )}
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#263445]">
                Pré-visualização ({builderRawRows.length} registros)
              </h3>
              {canExport && (
                <Button
                  size="sm"
                  onClick={() =>
                    handleExportCsv(
                      `custom_${builderModule}`,
                      builderName || `Personalizado (${builderModule})`,
                      builderModule,
                      MODULE_CATALOG_META[builderModule].allowedFields.filter((f) =>
                        builderFields.includes(f.key)
                      ),
                      builderRawRows
                    )
                  }
                >
                  <Download className="h-3.5 w-3.5" />
                  Exportar CSV
                </Button>
              )}
            </div>

            {builderGroupBy && builderGrouped.length > 0 ? (
              <div className="space-y-2">
                {builderGrouped.slice(0, 12).map((g) => (
                  <div key={g.label} className="space-y-1 text-xs">
                    <div className="flex justify-between font-medium">
                      <span>{g.label}</span>
                      <span className="font-bold text-[#1976D2]">{g.count}</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EEF3F8]">
                      <div
                        className="h-full rounded-full bg-[#2196F3]"
                        style={{
                          width: `${Math.round(
                            (g.count / Math.max(1, builderGrouped[0].count)) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E3EAF2] font-semibold uppercase text-[#607286]">
                      {MODULE_CATALOG_META[builderModule].allowedFields
                        .filter((f) => builderFields.includes(f.key))
                        .map((f) => (
                          <th key={f.key} className="py-2 pr-4">
                            {f.label}
                          </th>
                        ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3F8]">
                    {builderRawRows.slice(0, 15).map((r, idx) => (
                      <tr key={idx}>
                        {MODULE_CATALOG_META[builderModule].allowedFields
                          .filter((f) => builderFields.includes(f.key))
                          .map((f) => (
                            <td key={f.key} className="py-2 pr-4">
                              {String(r[f.key] ?? "—")}
                            </td>
                          ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "schedules" && (
        <Card className="border-[#E3EAF2] bg-white p-5 space-y-4">
          <p className="rounded-xl bg-[#F5F9FF] p-3 text-xs text-[#435366]">
            As configurações de agendamento são armazenadas com segurança no banco; o envio automático recorrente ou por e-mail depende de um worker/cron externo e serviço SMTP configurado.
          </p>
          {canSchedule && (
            <form
              onSubmit={handleSaveSchedule}
              className="grid grid-cols-1 gap-2 sm:grid-cols-4"
            >
              <input
                type="text"
                required
                value={schedName}
                onChange={(e) => setSchedName(e.target.value)}
                placeholder="Nome do agendamento *"
                className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
              />
              <select
                value={schedModule}
                onChange={(e) =>
                  setSchedModule(e.target.value as ReportSourceModule)
                }
                className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
              >
                {allowedModules.map((m) => (
                  <option key={m} value={m}>
                    {MODULE_CATALOG_META[m].label}
                  </option>
                ))}
              </select>
              <select
                value={schedFreq}
                onChange={(e) =>
                  setSchedFreq(e.target.value as ReportScheduleFrequency)
                }
                className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
              >
                <option value="daily">Diário</option>
                <option value="weekly">Semanal</option>
                <option value="monthly">Mensal</option>
              </select>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={schedRecipients}
                  onChange={(e) => setSchedRecipients(e.target.value)}
                  placeholder="Destinatários (opcional)"
                  className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
                />
                <Button type="submit" size="sm" disabled={isPending}>
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </form>
          )}
          <div className="space-y-2 text-xs">
            {schedules.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl bg-[#F5F9FF] p-3"
              >
                <div>
                  <span className="font-semibold text-[#263445]">{s.name}</span>{" "}
                  ({s.reportKey} · {s.frequency})
                </div>
                <Badge variant={s.isActive ? "success" : "neutral"}>
                  {s.isActive ? "Configurado" : "Inativo"}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === "history" && (
        <Card className="border-[#E3EAF2] bg-white p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3EAF2] font-semibold uppercase text-[#607286]">
                  <th className="py-2 pr-4">Relatório</th>
                  <th className="py-2 pr-4">Módulo</th>
                  <th className="py-2 pr-4">Formato</th>
                  <th className="py-2 pr-4">Linhas</th>
                  <th className="py-2 pr-4">Responsável</th>
                  <th className="py-2 pr-4">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F8]">
                {executionHistory.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#7A8CA0]">
                      Nenhuma exportação ou geração registrada ainda.
                    </td>
                  </tr>
                ) : (
                  executionHistory.map((h) => (
                    <tr key={h.id}>
                      <td className="py-2.5 pr-4 font-semibold text-[#263445]">
                        {h.reportName}
                      </td>
                      <td className="py-2.5 pr-4">{h.sourceModule}</td>
                      <td className="py-2.5 pr-4 uppercase">{h.exportFormat}</td>
                      <td className="py-2.5 pr-4">{h.rowCount}</td>
                      <td className="py-2.5 pr-4">{h.executedByName}</td>
                      <td className="py-2.5 pr-4">
                        {new Date(h.executedAt).toLocaleString("pt-BR")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
