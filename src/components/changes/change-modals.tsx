"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, X } from "lucide-react";
import {
  ChangeType,
  CiEnvironment,
  IncidentPriority,
  IncidentUrgency,
} from "@/types/database";
import { CHANGE_TYPE_META } from "@/modules/changes/constants";
import { SUPPORT_GROUPS } from "@/modules/incidents/constants";
import { createChangeAction } from "@/modules/changes/actions";
import { ChangeCategoryRow } from "@/modules/changes/queries";
import { CiOwnerOption, ConfigurationItemListRow } from "@/modules/cmdb/queries";
import { IncidentListRow } from "@/modules/incidents/queries";
import { ProblemListRow } from "@/modules/problems/queries";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

export function NewChangeModal({
  open,
  categories,
  cis,
  incidents,
  problems,
  owners,
  onClose,
  onCreated,
}: {
  open: boolean;
  categories: ChangeCategoryRow[];
  cis: ConfigurationItemListRow[];
  incidents: IncidentListRow[];
  problems: ProblemListRow[];
  owners: CiOwnerOption[];
  onClose: () => void;
  onCreated: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [changeType, setChangeType] = useState<ChangeType>("normal");
  const [reason, setReason] = useState("");
  const [expectedBenefits, setExpectedBenefits] = useState("");
  const [consequencesIfNotDone, setConsequencesIfNotDone] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [affectedService, setAffectedService] = useState("");
  const [environment, setEnvironment] = useState<CiEnvironment>("production");
  const [priority, setPriority] = useState<IncidentPriority>("P3");
  const [urgency, setUrgency] = useState<IncidentUrgency>("medium");
  const [executorGroup, setExecutorGroup] = useState("");
  const [assignedUserId, setAssignedUserId] = useState("");
  const [plannedStartAt, setPlannedStartAt] = useState("");
  const [plannedEndAt, setPlannedEndAt] = useState("");
  const [selectedCiIds, setSelectedCiIds] = useState<string[]>([]);
  const [selectedIncIds, setSelectedIncIds] = useState<string[]>([]);
  const [selectedProbIds, setSelectedProbIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function toggle(list: string[], setList: (v: string[]) => void, id: string) {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cat = categories.find((c) => c.id === categoryId);
    startTransition(async () => {
      const res = await createChangeAction({
        title,
        description,
        changeType,
        reason,
        expectedBenefits,
        consequencesIfNotDone,
        categoryId: categoryId || undefined,
        categoryName: cat?.name ?? "Configuração",
        affectedService,
        environment,
        priority,
        urgency,
        executorGroup,
        assignedUserId: assignedUserId || undefined,
        plannedStartAt: plannedStartAt || undefined,
        plannedEndAt: plannedEndAt || undefined,
        ciIds: selectedCiIds,
        incidentIds: selectedIncIds,
        problemIds: selectedProbIds,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setTitle("");
      setDescription("");
      setReason("");
      onCreated(`Mudança ${res.changeNumber} criada com sucesso.`);
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="text-base font-bold text-[#263445]">
            Nova Solicitação de Mudança (RFC)
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#7A8CA0] hover:bg-[#F5F9FF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && <FeedbackBanner variant="error" message={error} />}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#263445]">
                Título da Mudança *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Atualização de kernel e failover no cluster DB"
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Tipo de Mudança
              </label>
              <select
                value={changeType}
                onChange={(e) => setChangeType(e.target.value as ChangeType)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              >
                {Object.entries(CHANGE_TYPE_META).map(([k, m]) => (
                  <option key={k} value={k}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#263445]">
              Descrição Técnica *
            </label>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#263445]">
              Motivo / Justificativa de Negócio *
            </label>
            <textarea
              rows={2}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Por que esta mudança é necessária e o que ocorre se não for executada?"
              className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={environment}
              onChange={(e) => setEnvironment(e.target.value as CiEnvironment)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              <option value="production">Produção</option>
              <option value="staging">Homologação</option>
              <option value="development">Desenvolvimento</option>
              <option value="test">Teste</option>
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as IncidentPriority)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              <option value="P1">P1 — Crítica</option>
              <option value="P2">P2 — Alta</option>
              <option value="P3">P3 — Média</option>
              <option value="P4">P4 — Baixa</option>
            </select>
            <input
              type="text"
              value={affectedService}
              onChange={(e) => setAffectedService(e.target.value)}
              placeholder="Serviço afetado"
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-[11px] font-semibold text-[#607286]">
                Início Previsto
              </label>
              <input
                type="datetime-local"
                value={plannedStartAt}
                onChange={(e) => setPlannedStartAt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#607286]">
                Término Previsto
              </label>
              <input
                type="datetime-local"
                value={plannedEndAt}
                onChange={(e) => setPlannedEndAt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#607286]">
                Grupo Executor
              </label>
              <select
                value={executorGroup}
                onChange={(e) => setExecutorGroup(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
              >
                <option value="">Selecionar...</option>
                {SUPPORT_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#607286]">
                Responsável
              </label>
              <select
                value={assignedUserId}
                onChange={(e) => setAssignedUserId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
              >
                <option value="">Selecionar...</option>
                {owners.map((o) => (
                  <option key={o.userId} value={o.userId}>
                    {o.fullName || o.email}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2 max-h-24 overflow-y-auto text-xs space-y-1">
              <div className="font-semibold text-[#263445]">
                CIs CMDB ({selectedCiIds.length})
              </div>
              {cis.slice(0, 15).map((c) => (
                <label key={c.id} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedCiIds.includes(c.id)}
                    onChange={() => toggle(selectedCiIds, setSelectedCiIds, c.id)}
                    className="accent-[#2196F3]"
                  />
                  <span className="truncate">{c.code}</span>
                </label>
              ))}
            </div>
            <div className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2 max-h-24 overflow-y-auto text-xs space-y-1">
              <div className="font-semibold text-[#263445]">
                Incidentes ({selectedIncIds.length})
              </div>
              {incidents.slice(0, 15).map((i) => (
                <label key={i.id} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedIncIds.includes(i.id)}
                    onChange={() => toggle(selectedIncIds, setSelectedIncIds, i.id)}
                    className="accent-[#2196F3]"
                  />
                  <span className="truncate">{i.incidentNumber}</span>
                </label>
              ))}
            </div>
            <div className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2 max-h-24 overflow-y-auto text-xs space-y-1">
              <div className="font-semibold text-[#263445]">
                Problemas ({selectedProbIds.length})
              </div>
              {problems.slice(0, 15).map((p) => (
                <label key={p.id} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedProbIds.includes(p.id)}
                    onChange={() =>
                      toggle(selectedProbIds, setSelectedProbIds, p.id)
                    }
                    className="accent-[#2196F3]"
                  />
                  <span className="truncate">{p.problemNumber}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E3EAF2] pt-3">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Criar Mudança
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
