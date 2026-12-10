"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Settings2, X } from "lucide-react";
import {
  CiEnvironment,
  IncidentChannel,
  IncidentImpact,
  IncidentOrigin,
  IncidentPriority,
  IncidentType,
  IncidentUrgency,
} from "@/types/database";
import {
  CHANNEL_LABELS,
  IMPACT_LABELS,
  INCIDENT_PRIORITY_META,
  INCIDENT_TYPE_LABELS,
  ORIGIN_LABELS,
  SUPPORT_GROUPS,
  URGENCY_LABELS,
} from "@/modules/incidents/constants";
import { calculatePriorityFromMatrix } from "@/modules/incidents/priority-sla";
import {
  createIncidentAction,
  upsertIncidentCategoryAction,
  upsertPriorityMatrixAction,
  upsertSlaPolicyAction,
} from "@/modules/incidents/actions";
import {
  IncidentCategoryRow,
  PriorityMatrixEntryRow,
  SlaPolicyRow,
} from "@/modules/incidents/queries";
import { CiOwnerOption, ConfigurationItemListRow } from "@/modules/cmdb/queries";
import { AssetListRow } from "@/modules/assets/queries";
import { SoftwareProductRow } from "@/modules/sam/queries";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

export function NewIncidentModal({
  open,
  categories,
  priorityMatrix,
  cis,
  assets,
  softwareProducts,
  owners,
  defaultRequesterName,
  defaultRequesterEmail,
  canOverridePriority,
  canAssign,
  onClose,
  onCreated,
}: {
  open: boolean;
  categories: IncidentCategoryRow[];
  priorityMatrix: PriorityMatrixEntryRow[];
  cis: ConfigurationItemListRow[];
  assets: AssetListRow[];
  softwareProducts: SoftwareProductRow[];
  owners: CiOwnerOption[];
  defaultRequesterName: string;
  defaultRequesterEmail: string;
  canOverridePriority: boolean;
  canAssign: boolean;
  onClose: () => void;
  onCreated: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [requesterName, setRequesterName] = useState(defaultRequesterName);
  const [requesterEmail, setRequesterEmail] = useState(defaultRequesterEmail);
  const [requesterDepartment, setRequesterDepartment] = useState("");
  const [requesterLocation, setRequesterLocation] = useState("");
  const [channel, setChannel] = useState<IncidentChannel>("portal");
  const [origin, setOrigin] = useState<IncidentOrigin>("user");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [subcategory, setSubcategory] = useState("");
  const [incidentType, setIncidentType] = useState<IncidentType>("failure");
  const [affectedService, setAffectedService] = useState("");
  const [environment, setEnvironment] = useState<CiEnvironment>("production");
  const [ciId, setCiId] = useState("");
  const [assetId, setAssetId] = useState("");
  const [softwareProductId, setSoftwareProductId] = useState("");
  const [impact, setImpact] = useState<IncidentImpact>("medium");
  const [urgency, setUrgency] = useState<IncidentUrgency>("medium");
  const [overrideEnabled, setOverrideEnabled] = useState(false);
  const [manualPriority, setManualPriority] = useState<IncidentPriority>("P3");
  const [priorityJustification, setPriorityJustification] = useState("");
  const [assignedUserId, setAssignedUserId] = useState("");
  const [assignedGroup, setAssignedGroup] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const calculatedPriority = calculatePriorityFromMatrix(
    impact,
    urgency,
    priorityMatrix
  );
  const selectedCategory = categories.find((c) => c.id === categoryId);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createIncidentAction({
        title,
        description,
        requesterName,
        requesterEmail,
        requesterDepartment,
        requesterLocation,
        channel,
        origin,
        categoryId: categoryId || undefined,
        categoryName: selectedCategory?.name ?? "Outros",
        subcategory,
        incidentType,
        affectedService,
        environment,
        ciId: ciId || undefined,
        assetId: assetId || undefined,
        softwareProductId: softwareProductId || undefined,
        impact,
        urgency,
        manualPriority: overrideEnabled ? manualPriority : undefined,
        priorityJustification,
        assignedUserId: assignedUserId || undefined,
        assignedGroup: assignedGroup || undefined,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setTitle("");
      setDescription("");
      onCreated(`Incidente ${res.incidentNumber} aberto com sucesso.`);
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="text-base font-bold text-[#263445]">
            Abrir Novo Incidente
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#7A8CA0] hover:bg-[#F5F9FF] hover:text-[#263445]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && <FeedbackBanner variant="error" message={error} />}

          <div>
            <label className="block text-xs font-semibold text-[#263445]">
              Título do Incidente *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Indisponibilidade no servidor de aplicação ERP"
              className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#263445]">
              Descrição Detalhada *
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva os sintomas, usuários afetados e mensagens de erro..."
              className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-3 text-sm text-[#263445] outline-none focus:border-[#2196F3] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Categoria
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Subcategoria
              </label>
              <input
                type="text"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                placeholder={selectedCategory?.subcategories[0] ?? "Ex.: VPN"}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Tipo de Incidente
              </label>
              <select
                value={incidentType}
                onChange={(e) => setIncidentType(e.target.value as IncidentType)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3]"
              >
                {Object.entries(INCIDENT_TYPE_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Canal
              </label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as IncidentChannel)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445]"
              >
                {Object.entries(CHANNEL_LABELS).map(([k, l]) => (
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
                onChange={(e) => setOrigin(e.target.value as IncidentOrigin)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445]"
              >
                {Object.entries(ORIGIN_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Ambiente
              </label>
              <select
                value={environment}
                onChange={(e) => setEnvironment(e.target.value as CiEnvironment)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445]"
              >
                <option value="production">Produção</option>
                <option value="staging">Homologação</option>
                <option value="development">Desenvolvimento</option>
                <option value="test">Teste</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Serviço Afetado
              </label>
              <input
                type="text"
                value={affectedService}
                onChange={(e) => setAffectedService(e.target.value)}
                placeholder="Ex.: Portal RH"
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                CI Relacionado (CMDB)
              </label>
              <select
                value={ciId}
                onChange={(e) => setCiId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445]"
              >
                <option value="">Nenhum</option>
                {cis.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Ativo Patrimonial (ITAM)
              </label>
              <select
                value={assetId}
                onChange={(e) => setAssetId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445]"
              >
                <option value="">Nenhum</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.assetTag} — {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Software (SAM)
              </label>
              <select
                value={softwareProductId}
                onChange={(e) => setSoftwareProductId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445]"
              >
                <option value="">Nenhum</option>
                {softwareProducts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.commercialName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-3 space-y-3">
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
                  <span>Aplicar exceção manual de prioridade</span>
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
                      <option value="P1">P1 — Crítica</option>
                      <option value="P2">P2 — Alta</option>
                      <option value="P3">P3 — Média</option>
                      <option value="P4">P4 — Baixa</option>
                    </select>
                    <input
                      type="text"
                      value={priorityJustification}
                      onChange={(e) => setPriorityJustification(e.target.value)}
                      placeholder="Justificativa obrigatória da exceção *"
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
                Solicitante *
              </label>
              <input
                type="text"
                required
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                E-mail do Solicitante
              </label>
              <input
                type="email"
                value={requesterEmail}
                onChange={(e) => setRequesterEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Departamento
              </label>
              <input
                type="text"
                value={requesterDepartment}
                onChange={(e) => setRequesterDepartment(e.target.value)}
                placeholder="Ex.: Financeiro"
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Localização
              </label>
              <input
                type="text"
                value={requesterLocation}
                onChange={(e) => setRequesterLocation(e.target.value)}
                placeholder="Ex.: Matriz SP"
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {canAssign && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#263445]">
                  Grupo de Atendimento (opcional)
                </label>
                <select
                  value={assignedGroup}
                  onChange={(e) => setAssignedGroup(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
                >
                  <option value="">Não atribuído</option>
                  {SUPPORT_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263445]">
                  Técnico Responsável (opcional)
                </label>
                <select
                  value={assignedUserId}
                  onChange={(e) => setAssignedUserId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
                >
                  <option value="">Não atribuído</option>
                  {owners.map((o) => (
                    <option key={o.userId} value={o.userId}>
                      {o.fullName || o.email}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#E3EAF2] pt-3">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Abrindo...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Registrar Incidente
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function IncidentConfigModal({
  open,
  slaPolicies,
  onClose,
  onSaved,
}: {
  open: boolean;
  slaPolicies: SlaPolicyRow[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [section, setSection] = useState<"sla" | "matrix" | "category">("sla");
  const [error, setError] = useState<string | null>(null);

  const [slaName, setSlaName] = useState("");
  const [slaPriority, setSlaPriority] = useState<IncidentPriority>("P1");
  const [firstRespMins, setFirstRespMins] = useState(15);
  const [resMins, setResMins] = useState(240);
  const [calendarType, setCalendarType] = useState<"24x7" | "business_hours">(
    "business_hours"
  );

  const [mImpact, setMImpact] = useState<IncidentImpact>("high");
  const [mUrgency, setMUrgency] = useState<IncidentUrgency>("high");
  const [mPriority, setMPriority] = useState<IncidentPriority>("P1");

  const [catName, setCatName] = useState("");
  const [catSubs, setCatSubs] = useState("");

  if (!open) return null;

  function handleSaveSla(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await upsertSlaPolicyAction({
        name: slaName,
        priority: slaPriority,
        firstResponseMinutes: firstRespMins,
        resolutionMinutes: resMins,
        calendarType,
        businessStartHour: 8,
        businessEndHour: 18,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSlaName("");
      onSaved("Política de SLA salva.");
      router.refresh();
    });
  }

  function handleSaveMatrix(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await upsertPriorityMatrixAction({
        impact: mImpact,
        urgency: mUrgency,
        priority: mPriority,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onSaved("Matriz de prioridade atualizada.");
      router.refresh();
    });
  }

  function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await upsertIncidentCategoryAction({
        name: catName,
        subcategories: catSubs,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setCatName("");
      setCatSubs("");
      onSaved("Categoria adicionada.");
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#263445]">
            <Settings2 className="h-4 w-4 text-[#2196F3]" />
            Configurações de SLA, Matriz e Categorias
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#7A8CA0] hover:bg-[#F5F9FF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex gap-2">
          {(["sla", "matrix", "category"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSection(s)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                section === s
                  ? "bg-[#2196F3] text-white"
                  : "bg-[#F5F9FF] text-[#607286]"
              }`}
            >
              {s === "sla"
                ? "Políticas de SLA"
                : s === "matrix"
                ? "Matriz de Prioridade"
                : "Categorias"}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-3">
            <FeedbackBanner variant="error" message={error} />
          </div>
        )}

        {section === "sla" && (
          <form onSubmit={handleSaveSla} className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#607286]">
                Políticas ativas ({slaPolicies.length})
              </p>
              {slaPolicies.slice(0, 4).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg bg-[#F5F9FF] px-3 py-1.5 text-xs"
                >
                  <span className="font-semibold text-[#263445]">
                    {p.priority} · {p.name}
                  </span>
                  <span className="text-[#607286]">
                    1ª Resp: {p.firstResponseMinutes}m · Resol: {p.resolutionMinutes}m (
                    {p.calendarType})
                  </span>
                </div>
              ))}
            </div>
            <input
              type="text"
              required
              value={slaName}
              onChange={(e) => setSlaName(e.target.value)}
              placeholder="Nome da nova política SLA *"
              className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={slaPriority}
                onChange={(e) =>
                  setSlaPriority(e.target.value as IncidentPriority)
                }
                className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              >
                <option value="P1">P1 — Crítica</option>
                <option value="P2">P2 — Alta</option>
                <option value="P3">P3 — Média</option>
                <option value="P4">P4 — Baixa</option>
              </select>
              <select
                value={calendarType}
                onChange={(e) =>
                  setCalendarType(e.target.value as "24x7" | "business_hours")
                }
                className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              >
                <option value="business_hours">Horário comercial (8h-18h)</option>
                <option value="24x7">24x7 Corrido</option>
              </select>
              <input
                type="number"
                min={1}
                value={firstRespMins}
                onChange={(e) => setFirstRespMins(Number(e.target.value))}
                placeholder="1ª Resposta (min)"
                className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={1}
                value={resMins}
                onChange={(e) => setResMins(Number(e.target.value))}
                placeholder="Resolução (min)"
                className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={isPending}>
                Salvar Política SLA
              </Button>
            </div>
          </form>
        )}

        {section === "matrix" && (
          <form onSubmit={handleSaveMatrix} className="mt-4 space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <select
                value={mImpact}
                onChange={(e) => setMImpact(e.target.value as IncidentImpact)}
                className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              >
                <option value="high">Impacto: Alto</option>
                <option value="medium">Impacto: Médio</option>
                <option value="low">Impacto: Baixo</option>
              </select>
              <select
                value={mUrgency}
                onChange={(e) => setMUrgency(e.target.value as IncidentUrgency)}
                className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              >
                <option value="high">Urgência: Alta</option>
                <option value="medium">Urgência: Média</option>
                <option value="low">Urgência: Baixa</option>
              </select>
              <select
                value={mPriority}
                onChange={(e) =>
                  setMPriority(e.target.value as IncidentPriority)
                }
                className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              >
                <option value="P1">P1 — Crítica</option>
                <option value="P2">P2 — Alta</option>
                <option value="P3">P3 — Média</option>
                <option value="P4">P4 — Baixa</option>
              </select>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={isPending}>
                Salvar Regra da Matriz
              </Button>
            </div>
          </form>
        )}

        {section === "category" && (
          <form onSubmit={handleSaveCategory} className="mt-4 space-y-3">
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Nome da nova categoria *"
              className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={catSubs}
              onChange={(e) => setCatSubs(e.target.value)}
              placeholder="Subcategorias separadas por vírgula"
              className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
            />
            <div className="flex justify-end">
              <Button type="submit" disabled={isPending}>
                Adicionar Categoria
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
