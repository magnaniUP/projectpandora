"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, X } from "lucide-react";
import {
  CiCriticality,
  CiEnvironment,
  IncidentImpact,
  IncidentPriority,
  IncidentUrgency,
  ProblemOrigin,
  ProblemType,
} from "@/types/database";
import {
  IMPACT_LABELS,
  INCIDENT_PRIORITY_META,
  SUPPORT_GROUPS,
  URGENCY_LABELS,
} from "@/modules/incidents/constants";
import {
  PROBLEM_ORIGIN_LABELS,
  PROBLEM_TYPE_LABELS,
} from "@/modules/problems/constants";
import { calculateProblemPriority } from "@/modules/problems/priority";
import { createProblemAction } from "@/modules/problems/actions";
import { ProblemCategoryRow } from "@/modules/problems/queries";
import { IncidentListRow } from "@/modules/incidents/queries";
import { CiOwnerOption, ConfigurationItemListRow } from "@/modules/cmdb/queries";
import { AssetListRow } from "@/modules/assets/queries";
import { SoftwareProductRow } from "@/modules/sam/queries";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

export function NewProblemModal({
  open,
  categories,
  incidents,
  cis,
  assets,
  softwareProducts,
  owners,
  canOverridePriority,
  onClose,
  onCreated,
}: {
  open: boolean;
  categories: ProblemCategoryRow[];
  incidents: IncidentListRow[];
  cis: ConfigurationItemListRow[];
  assets: AssetListRow[];
  softwareProducts: SoftwareProductRow[];
  owners: CiOwnerOption[];
  canOverridePriority: boolean;
  onClose: () => void;
  onCreated: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [origin, setOrigin] = useState<ProblemOrigin>("incident");
  const [problemType, setProblemType] = useState<ProblemType>("reactive");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [affectedService, setAffectedService] = useState("");
  const [serviceCriticality, setServiceCriticality] =
    useState<CiCriticality>("medium");
  const [environment, setEnvironment] = useState<CiEnvironment>("production");
  const [impact, setImpact] = useState<IncidentImpact>("medium");
  const [urgency, setUrgency] = useState<IncidentUrgency>("medium");
  const [overrideEnabled, setOverrideEnabled] = useState(false);
  const [manualPriority, setManualPriority] = useState<IncidentPriority>("P2");
  const [priorityJustification, setPriorityJustification] = useState("");
  const [selectedIncidentIds, setSelectedIncidentIds] = useState<string[]>([]);
  const [selectedCiIds, setSelectedCiIds] = useState<string[]>([]);
  const [assetId, setAssetId] = useState("");
  const [softwareProductId, setSoftwareProductId] = useState("");
  const [assignedUserId, setAssignedUserId] = useState("");
  const [assignedGroup, setAssignedGroup] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const calculatedPriority = calculateProblemPriority({
    impact,
    urgency,
    relatedIncidentsCount: selectedIncidentIds.length,
    affectedCisCount: selectedCiIds.length,
    serviceCriticality,
  });

  function toggleSelection(
    list: string[],
    setList: (v: string[]) => void,
    id: string
  ) {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cat = categories.find((c) => c.id === categoryId);
    startTransition(async () => {
      const res = await createProblemAction({
        title,
        description,
        origin,
        problemType,
        categoryId: categoryId || undefined,
        categoryName: cat?.name ?? "Outros",
        affectedService,
        serviceCriticality,
        environment,
        impact,
        urgency,
        manualPriority: overrideEnabled ? manualPriority : undefined,
        priorityJustification,
        incidentIds: selectedIncidentIds,
        ciIds: selectedCiIds,
        assetId: assetId || undefined,
        softwareProductId: softwareProductId || undefined,
        assignedUserId: assignedUserId || undefined,
        assignedGroup: assignedGroup || undefined,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setTitle("");
      setDescription("");
      setSelectedIncidentIds([]);
      setSelectedCiIds([]);
      onCreated(`Problema ${res.problemNumber} cadastrado com sucesso.`);
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="text-base font-bold text-[#263445]">
            Registrar Novo Problema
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

          <div>
            <label className="block text-xs font-semibold text-[#263445]">
              Título do Problema *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Vazamento de memória recorrente no serviço de autenticação"
              className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm outline-none focus:border-[#2196F3] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#263445]">
              Descrição *
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-3 text-sm outline-none focus:border-[#2196F3] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Tipo de Problema
              </label>
              <select
                value={problemType}
                onChange={(e) => setProblemType(e.target.value as ProblemType)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              >
                {Object.entries(PROBLEM_TYPE_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Origem
              </label>
              <select
                value={origin}
                onChange={(e) => setOrigin(e.target.value as ProblemOrigin)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              >
                {Object.entries(PROBLEM_ORIGIN_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Categoria
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Serviço Afetado
              </label>
              <input
                type="text"
                value={affectedService}
                onChange={(e) => setAffectedService(e.target.value)}
                placeholder="Ex.: SSO / Gateway"
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Criticidade do Serviço
              </label>
              <select
                value={serviceCriticality}
                onChange={(e) =>
                  setServiceCriticality(e.target.value as CiCriticality)
                }
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              >
                <option value="critical">Crítica</option>
                <option value="high">Alta</option>
                <option value="medium">Média</option>
                <option value="low">Baixa</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Ambiente
              </label>
              <select
                value={environment}
                onChange={(e) => setEnvironment(e.target.value as CiEnvironment)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              >
                <option value="production">Produção</option>
                <option value="staging">Homologação</option>
                <option value="development">Desenvolvimento</option>
                <option value="test">Teste</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-3 space-y-2">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-center">
              <div>
                <label className="block text-xs font-semibold text-[#263445]">
                  Impacto
                </label>
                <select
                  value={impact}
                  onChange={(e) => setImpact(e.target.value as IncidentImpact)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-sm"
                >
                  {Object.entries(IMPACT_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263445]">
                  Urgência
                </label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as IncidentUrgency)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-sm"
                >
                  {Object.entries(URGENCY_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="block text-xs font-semibold text-[#263445]">
                  Prioridade Calculada
                </span>
                <div className="mt-1.5">
                  <Badge variant={INCIDENT_PRIORITY_META[calculatedPriority].variant}>
                    {INCIDENT_PRIORITY_META[calculatedPriority].label}
                  </Badge>
                </div>
              </div>
            </div>

            {canOverridePriority && (
              <div className="space-y-2 border-t border-[#E3EAF2] pt-2">
                <label className="flex items-center gap-2 text-xs text-[#263445] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={overrideEnabled}
                    onChange={(e) => setOverrideEnabled(e.target.checked)}
                    className="h-4 w-4 accent-[#2196F3]"
                  />
                  <span>Exceção manual de prioridade</span>
                </label>
                {overrideEnabled && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <select
                      value={manualPriority}
                      onChange={(e) =>
                        setManualPriority(e.target.value as IncidentPriority)
                      }
                      className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
                    >
                      <option value="P1">P1 — Crítico</option>
                      <option value="P2">P2 — Alto</option>
                      <option value="P3">P3 — Médio</option>
                      <option value="P4">P4 — Baixo</option>
                    </select>
                    <input
                      type="text"
                      value={priorityJustification}
                      onChange={(e) => setPriorityJustification(e.target.value)}
                      placeholder="Justificativa obrigatória *"
                      className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Incidentes Relacionados ({selectedIncidentIds.length})
              </label>
              <div className="mt-1 max-h-28 overflow-y-auto rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2 space-y-1 text-xs">
                {incidents.length === 0 ? (
                  <span className="text-[#7A8CA0]">Nenhum incidente disponível.</span>
                ) : (
                  incidents.slice(0, 20).map((i) => (
                    <label key={i.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedIncidentIds.includes(i.id)}
                        onChange={() =>
                          toggleSelection(
                            selectedIncidentIds,
                            setSelectedIncidentIds,
                            i.id
                          )
                        }
                        className="accent-[#2196F3]"
                      />
                      <span className="truncate">
                        {i.incidentNumber} — {i.title}
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                CIs da CMDB Afetados ({selectedCiIds.length})
              </label>
              <div className="mt-1 max-h-28 overflow-y-auto rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2 space-y-1 text-xs">
                {cis.length === 0 ? (
                  <span className="text-[#7A8CA0]">Nenhum CI disponível.</span>
                ) : (
                  cis.slice(0, 20).map((c) => (
                    <label key={c.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedCiIds.includes(c.id)}
                        onChange={() =>
                          toggleSelection(selectedCiIds, setSelectedCiIds, c.id)
                        }
                        className="accent-[#2196F3]"
                      />
                      <span className="truncate">
                        {c.code} — {c.name}
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <select
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              <option value="">Ativo ITAM (opcional)</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.assetTag} — {a.name}
                </option>
              ))}
            </select>
            <select
              value={softwareProductId}
              onChange={(e) => setSoftwareProductId(e.target.value)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              <option value="">Software SAM (opcional)</option>
              {softwareProducts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.commercialName}
                </option>
              ))}
            </select>
            <select
              value={assignedGroup}
              onChange={(e) => setAssignedGroup(e.target.value)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              <option value="">Grupo (opcional)</option>
              {SUPPORT_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <select
              value={assignedUserId}
              onChange={(e) => setAssignedUserId(e.target.value)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              <option value="">Responsável (opcional)</option>
              {owners.map((o) => (
                <option key={o.userId} value={o.userId}>
                  {o.fullName || o.email}
                </option>
              ))}
            </select>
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
                  Registrar Problema
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
