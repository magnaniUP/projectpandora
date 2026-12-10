"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Clock, Plus, Power, ShieldCheck } from "lucide-react";
import type { SlaCalendarDto, SlaPolicyDto } from "@/modules/settings/queries";
import {
  saveSlaCalendarAction,
  saveSlaPolicyAction,
  toggleSlaCalendarAction,
} from "@/modules/settings/actions";
import type { IncidentPriority } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const DAY_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function SettingsSlaTab({
  calendars,
  policies,
  canManageSla,
  onFeedback,
}: {
  calendars: SlaCalendarDto[];
  policies: SlaPolicyDto[];
  canManageSla: boolean;
  onFeedback: (fb: { type: "success" | "error"; message: string } | null) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Calendar form
  const [calName, setCalName] = useState("Horário Comercial Padrão");
  const [calTz, setCalTz] = useState("America/Sao_Paulo");
  const [calStart, setCalStart] = useState(8);
  const [calEnd, setCalEnd] = useState(18);
  const [calDays, setCalDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [lunchStart, setLunchStart] = useState("12:00");
  const [lunchEnd, setLunchEnd] = useState("13:00");
  const [holidayDate, setHolidayDate] = useState("");
  const [holidayName, setHolidayName] = useState("");
  const [holidays, setHolidays] = useState<Array<{ date: string; name: string }>>([]);

  // Policy form
  const [editingPolicyId, setEditingPolicyId] = useState<string | undefined>(undefined);
  const [polName, setPolName] = useState("");
  const [polDesc, setPolDesc] = useState("");
  const [polPriority, setPolPriority] = useState<IncidentPriority>("P2");
  const [polRespMin, setPolRespMin] = useState(60);
  const [polResMin, setPolResMin] = useState(480);
  const [polCalType, setPolCalType] = useState<"24x7" | "business_hours">("business_hours");
  const [polCalId, setPolCalId] = useState<string>("");
  const [polActive, setPolActive] = useState(true);

  function toggleDay(day: number) {
    setCalDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  }

  function addHoliday() {
    if (!holidayDate || !holidayName.trim()) return;
    setHolidays((prev) => [...prev, { date: holidayDate, name: holidayName.trim() }]);
    setHolidayDate("");
    setHolidayName("");
  }

  function handleSaveCalendar(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null);
    startTransition(async () => {
      const res = await saveSlaCalendarAction({
        name: calName,
        timezone: calTz,
        businessDays: calDays,
        startHour: calStart,
        endHour: calEnd,
        lunchStart: lunchStart || undefined,
        lunchEnd: lunchEnd || undefined,
        holidays,
      });
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      setHolidays([]);
      onFeedback({ type: "success", message: "Calendário de atendimento salvo." });
      router.refresh();
    });
  }

  function handleToggleCalendar(cal: SlaCalendarDto) {
    onFeedback(null);
    startTransition(async () => {
      const res = await toggleSlaCalendarAction(cal.id, !cal.isActive);
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      onFeedback({
        type: "success",
        message: `Calendário "${cal.name}" ${!cal.isActive ? "ativado" : "desativado"}.`,
      });
      router.refresh();
    });
  }

  function loadPolicyIntoForm(p: SlaPolicyDto) {
    setEditingPolicyId(p.id);
    setPolName(p.name);
    setPolDesc(p.description ?? "");
    setPolPriority(p.priority);
    setPolRespMin(p.firstResponseMinutes);
    setPolResMin(p.resolutionMinutes);
    setPolCalType(p.calendarType);
    setPolCalId(p.calendarId ?? "");
    setPolActive(p.isActive);
  }

  function handleSavePolicy(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null);
    const linkedCal = calendars.find((c) => c.id === polCalId);
    startTransition(async () => {
      const res = await saveSlaPolicyAction({
        id: editingPolicyId,
        name: polName,
        description: polDesc,
        priority: polPriority,
        firstResponseMinutes: polRespMin,
        resolutionMinutes: polResMin,
        calendarType: polCalType,
        calendarId: polCalId || null,
        businessStartHour: linkedCal?.startHour ?? 8,
        businessEndHour: linkedCal?.endHour ?? 18,
        businessDays: linkedCal?.businessDays ?? [1, 2, 3, 4, 5],
        isActive: polActive,
      });
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      setEditingPolicyId(undefined);
      setPolName("");
      setPolDesc("");
      onFeedback({
        type: "success",
        message:
          "Política de SLA salva e versionada. Incidentes existentes mantêm seus prazos históricos.",
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {/* A. Calendários */}
      <div className="rounded-xl border border-[#E3EAF2] bg-[#F8FBFF] p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#263445] flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-[#2196F3]" />
              Calendários de Atendimento ({calendars.length})
            </h3>
            <p className="text-xs text-[#607286]">
              Defina dias úteis, horário de expediente, intervalo e feriados por organização.
            </p>
          </div>
        </div>

        {canManageSla && (
          <form onSubmit={handleSaveCalendar} className="space-y-3 rounded-lg bg-white p-4 border border-[#E3EAF2]">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-[#4D5E73]">Nome</label>
                <input
                  type="text"
                  value={calName}
                  onChange={(e) => setCalName(e.target.value)}
                  required
                  className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4D5E73]">Fuso Horário</label>
                <select
                  value={calTz}
                  onChange={(e) => setCalTz(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 text-xs"
                >
                  <option value="America/Sao_Paulo">America/Sao_Paulo</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">America/New_York</option>
                  <option value="Europe/Lisbon">Europe/Lisbon</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4D5E73]">Expediente (Início/Fim)</label>
                <div className="mt-1 flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={calStart}
                    onChange={(e) => setCalStart(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#D4DFEC] px-2 py-1.5 text-xs"
                  />
                  <span className="text-xs">às</span>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={calEnd}
                    onChange={(e) => setCalEnd(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#D4DFEC] px-2 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4D5E73]">Intervalo / Almoço</label>
                <div className="mt-1 flex items-center gap-1.5">
                  <input
                    type="time"
                    value={lunchStart}
                    onChange={(e) => setLunchStart(e.target.value)}
                    className="w-full rounded-lg border border-[#D4DFEC] px-2 py-1 text-xs"
                  />
                  <input
                    type="time"
                    value={lunchEnd}
                    onChange={(e) => setLunchEnd(e.target.value)}
                    className="w-full rounded-lg border border-[#D4DFEC] px-2 py-1 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-[#4D5E73]">Dias úteis:</span>
              {DAY_LABELS.map((lbl, idx) => {
                const selected = calDays.includes(idx);
                return (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => toggleDay(idx)}
                    className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                      selected
                        ? "bg-[#2196F3] text-white"
                        : "bg-[#F0F5FB] text-[#607286]"
                    }`}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-end gap-2 text-xs">
              <div>
                <label className="block text-[#4D5E73]">Feriado (opcional)</label>
                <input
                  type="date"
                  value={holidayDate}
                  onChange={(e) => setHolidayDate(e.target.value)}
                  className="mt-1 rounded border border-[#D4DFEC] px-2 py-1"
                />
              </div>
              <div>
                <input
                  type="text"
                  placeholder="Nome do feriado"
                  value={holidayName}
                  onChange={(e) => setHolidayName(e.target.value)}
                  className="mt-1 rounded border border-[#D4DFEC] px-2 py-1"
                />
              </div>
              <Button type="button" size="sm" variant="secondary" onClick={addHoliday}>
                + Feriado
              </Button>
              {holidays.length > 0 && (
                <span className="text-[#1976D2]">{holidays.length} feriado(s) na lista</span>
              )}
              <div className="ml-auto">
                <Button type="submit" size="sm" disabled={isPending} className="gap-1">
                  <Plus className="h-3.5 w-3.5" />
                  Salvar Calendário
                </Button>
              </div>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {calendars.length === 0 ? (
            <p className="text-xs text-[#7A8CA0]">Nenhum calendário personalizado cadastrado ainda.</p>
          ) : (
            calendars.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E3EAF2] bg-white px-3.5 py-2.5 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#263445]">{c.name}</span>
                    <Badge variant={c.isActive ? "success" : "neutral"}>
                      {c.isActive ? "Ativo" : "Inativo"}
                    </Badge>
                  </div>
                  <div className="mt-0.5 text-[#607286]">
                    {c.timezone} • {c.startHour}h–{c.endHour}h • Dias:{" "}
                    {c.businessDays.map((d) => DAY_LABELS[d]).join(", ")} • Feriados:{" "}
                    {c.holidays.length}
                  </div>
                </div>
                {canManageSla && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => handleToggleCalendar(c)}
                    className="gap-1 text-xs"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {c.isActive ? "Desativar" : "Ativar"}
                  </Button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* B. Políticas de SLA */}
      <div className="rounded-xl border border-[#E3EAF2] bg-[#F8FBFF] p-4 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#263445] flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-[#2196F3]" />
            Políticas de SLA — Incident Management ({policies.length})
          </h3>
          <p className="text-xs text-[#607286]">
            Integrado diretamente a <code>incident_sla_policies</code>. Alterações incrementam a versão da política e aplicam-se apenas a novos incidentes, preservando SLAs históricos.
          </p>
        </div>

        {canManageSla && (
          <form onSubmit={handleSavePolicy} className="space-y-3 rounded-lg bg-white p-4 border border-[#E3EAF2]">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#4D5E73]">
                  Nome da Política {editingPolicyId ? "(Editando)" : ""}
                </label>
                <input
                  type="text"
                  value={polName}
                  onChange={(e) => setPolName(e.target.value)}
                  required
                  placeholder="Ex: SLA Crítico P1"
                  className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4D5E73]">Prioridade</label>
                <select
                  value={polPriority}
                  onChange={(e) => setPolPriority(e.target.value as IncidentPriority)}
                  className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 text-xs"
                >
                  <option value="P1">P1 — Crítica</option>
                  <option value="P2">P2 — Alta</option>
                  <option value="P3">P3 — Média</option>
                  <option value="P4">P4 — Baixa</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4D5E73]">Calendário</label>
                <select
                  value={polCalId}
                  onChange={(e) => setPolCalId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 text-xs"
                >
                  <option value="">Padrão ({polCalType})</option>
                  {calendars
                    .filter((c) => c.isActive)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.startHour}h–{c.endHour}h)
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-end">
              <div>
                <label className="block text-xs font-medium text-[#4D5E73]">
                  1ª Resposta (min)
                </label>
                <input
                  type="number"
                  min={1}
                  value={polRespMin}
                  onChange={(e) => setPolRespMin(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4D5E73]">
                  Resolução (min)
                </label>
                <input
                  type="number"
                  min={1}
                  value={polResMin}
                  onChange={(e) => setPolResMin(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4D5E73]">Regime</label>
                <select
                  value={polCalType}
                  onChange={(e) =>
                    setPolCalType(e.target.value as "24x7" | "business_hours")
                  }
                  className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 text-xs"
                >
                  <option value="business_hours">Horário Comercial</option>
                  <option value="24x7">24x7</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-2">
                {editingPolicyId && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingPolicyId(undefined);
                      setPolName("");
                    }}
                  >
                    Cancelar
                  </Button>
                )}
                <Button type="submit" size="sm" disabled={isPending} className="gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Salvar SLA
                </Button>
              </div>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {policies.length === 0 ? (
            <p className="text-xs text-[#7A8CA0]">
              Nenhuma política customizada; o módulo de Incidentes utiliza os prazos padrão ITIL (P1=15m/240m, P2=60m/480m, P3=240m/1440m, P4=480m/2880m).
            </p>
          ) : (
            policies.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E3EAF2] bg-white px-3.5 py-2.5 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="info">{p.priority}</Badge>
                    <span className="font-semibold text-[#263445]">{p.name}</span>
                    <span className="text-[11px] text-[#7A8CA0]">v{p.version}</span>
                    <Badge variant={p.isActive ? "success" : "neutral"}>
                      {p.isActive ? "Ativa" : "Inativa"}
                    </Badge>
                  </div>
                  <div className="mt-0.5 text-[#607286]">
                    Resposta: {p.firstResponseMinutes} min • Resolução:{" "}
                    {p.resolutionMinutes} min • Regime: {p.calendarType}
                  </div>
                </div>
                {canManageSla && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => loadPolicyIntoForm(p)}
                    className="text-xs"
                  >
                    Editar
                  </Button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
