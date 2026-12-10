"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, X } from "lucide-react";
import { CiCriticality, ServiceScope } from "@/types/database";
import { SERVICE_SCOPE_LABELS } from "@/modules/services/constants";
import {
  createServiceCatalogItemAction,
  createServiceCategoryAction,
} from "@/modules/services/actions";
import { ServiceCategoryRow } from "@/modules/services/queries";
import { CiOwnerOption, ConfigurationItemListRow } from "@/modules/cmdb/queries";
import { SUPPORT_GROUPS } from "@/modules/incidents/constants";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

export function NewServiceModal({
  open,
  categories,
  cis,
  owners,
  onClose,
  onSaved,
}: {
  open: boolean;
  categories: ServiceCategoryRow[];
  cis: ConfigurationItemListRow[];
  owners: CiOwnerOption[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [detailedDescription, setDetailedDescription] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [serviceScope, setServiceScope] = useState<ServiceScope>("corporate");
  const [targetAudience, setTargetAudience] = useState(
    "Colaboradores da Organização"
  );
  const [businessArea, setBusinessArea] = useState("");
  const [criticality, setCriticality] = useState<CiCriticality>("medium");
  const [serviceOwnerId, setServiceOwnerId] = useState("");
  const [supportTeam, setSupportTeam] = useState("");
  const [supportChannel, setSupportChannel] = useState("Portal ITSM");
  const [operationHours, setOperationHours] = useState("24x7");
  const [supportHours, setSupportHours] = useState("Seg-Sex 08h-18h");
  const [ciId, setCiId] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cat = categories.find((c) => c.id === categoryId);
    startTransition(async () => {
      const res = await createServiceCatalogItemAction({
        name,
        shortDescription,
        detailedDescription,
        categoryId: categoryId || undefined,
        categoryName: cat?.name ?? "Sistemas e Aplicações",
        serviceScope,
        targetAudience,
        businessArea,
        criticality,
        serviceOwnerId: serviceOwnerId || undefined,
        supportTeam,
        supportChannel,
        operationHours,
        supportHours,
        ciId: ciId || undefined,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setName("");
      setShortDescription("");
      setDetailedDescription("");
      onSaved(`Serviço ${res.serviceCode} cadastrado com sucesso.`);
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="text-base font-bold text-[#263445]">
            Novo Serviço no Catálogo de TI
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#7A8CA0]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && <FeedbackBanner variant="error" message={error} />}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Nome do Serviço *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Correio Eletrônico Corporativo"
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
              />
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
                {categories
                  .filter((c) => c.isActive)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#263445]">
              Descrição Resumida *
            </label>
            <input
              type="text"
              required
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#263445]">
              Descrição Detalhada
            </label>
            <textarea
              rows={2}
              value={detailedDescription}
              onChange={(e) => setDetailedDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              value={serviceScope}
              onChange={(e) => setServiceScope(e.target.value as ServiceScope)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              {Object.entries(SERVICE_SCOPE_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
            <select
              value={criticality}
              onChange={(e) => setCriticality(e.target.value as CiCriticality)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              <option value="critical">Criticidade: Crítica</option>
              <option value="high">Criticidade: Alta</option>
              <option value="medium">Criticidade: Média</option>
              <option value="low">Criticidade: Baixa</option>
            </select>
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="Público atendido"
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              value={serviceOwnerId}
              onChange={(e) => setServiceOwnerId(e.target.value)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              <option value="">Responsável pelo serviço</option>
              {owners.map((o) => (
                <option key={o.userId} value={o.userId}>
                  {o.fullName || o.email}
                </option>
              ))}
            </select>
            <select
              value={supportTeam}
              onChange={(e) => setSupportTeam(e.target.value)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              <option value="">Equipe de suporte</option>
              {SUPPORT_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <select
              value={ciId}
              onChange={(e) => setCiId(e.target.value)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            >
              <option value="">CI CMDB associado (opcional)</option>
              {cis.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={businessArea}
              onChange={(e) => setBusinessArea(e.target.value)}
              placeholder="Área de negócio"
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={operationHours}
              onChange={(e) => setOperationHours(e.target.value)}
              placeholder="Horário operação"
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={supportChannel}
              onChange={(e) => setSupportChannel(e.target.value)}
              placeholder="Canal de atendimento"
              className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
            />
          </div>

          <input
            type="text"
            value={supportHours}
            onChange={(e) => setSupportHours(e.target.value)}
            placeholder="Horário de suporte"
            className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
          />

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
                  Criar Serviço
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ServiceCategoryModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createServiceCategoryAction({ name });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setName("");
      onSaved("Categoria de serviço criada.");
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-md rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="text-base font-bold text-[#263445]">
            Nova Categoria de Serviço
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#7A8CA0]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {error && <FeedbackBanner variant="error" message={error} />}
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome da categoria *"
            className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              Salvar
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
