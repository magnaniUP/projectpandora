"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert, X } from "lucide-react";
import {
  CiOwnerOption,
  CiTypeOption,
  ConfigurationItemListRow,
} from "@/modules/cmdb/queries";
import {
  CiFormPayload,
  createConfigurationItemAction,
  updateConfigurationItemAction,
} from "@/modules/cmdb/actions";
import {
  CI_CRITICALITY_META,
  CI_DATA_CLASSIFICATION_LABELS,
  CI_ENVIRONMENT_LABELS,
  CI_LIFECYCLE_STATUS_META,
  CI_OPERATIONAL_STATUS_META,
} from "@/modules/cmdb/constants";
import { CiSpecFieldDef, getSpecSchemaForType } from "@/modules/cmdb/schemas";
import {
  CiCriticality,
  CiDataClassification,
  CiEnvironment,
  CiLifecycleStatus,
  CiOperationalStatus,
} from "@/types/database";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/shared/feedback-banner";
import { CiSearchPicker } from "./ci-search-picker";

type FormTabId =
  | "identification"
  | "classification"
  | "technical"
  | "network"
  | "operation"
  | "security"
  | "responsibility"
  | "support"
  | "relationships";

interface CiFormModalProps {
  open: boolean;
  editingItem: ConfigurationItemListRow | null;
  ciTypes: CiTypeOption[];
  owners: CiOwnerOption[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

function buildInitialPayload(
  editingItem: ConfigurationItemListRow | null,
  ciTypes: CiTypeOption[]
): CiFormPayload {
  if (!editingItem) {
    return {
      name: "",
      code: "",
      alternativeName: "",
      ciTypeId: ciTypes[0]?.id ?? "",
      subcategory: "",
      tags: [],
      externalId: "",
      description: "",
      manufacturer: "",
      model: "",
      serialNumber: "",
      operationalStatus: "operational",
      lifecycleStatus: "active",
      environment: "production",
      criticality: "medium",
      operationalPriority: "normal",
      expectedAvailability: "",
      department: "",
      businessUnit: "",
      costCenter: "",
      teamName: "",
      location: "",
      country: "Brasil",
      state: "",
      city: "",
      siteUnit: "",
      building: "",
      floor: "",
      room: "",
      rackPosition: "",
      ownerUserId: "",
      technicalOwnerId: "",
      securityOwnerId: "",
      dataClassification: "internal",
      securityCriticality: "medium",
      externalNetworkExposed: false,
      securityNotes: "",
      registrationSource: "manual",
      generalNotes: "",
      specifications: {},
    };
  }

  return {
    name: editingItem.name,
    code: editingItem.code,
    alternativeName: editingItem.alternativeName ?? "",
    ciTypeId: editingItem.ciTypeId,
    subcategory: editingItem.subcategory ?? "",
    tags: editingItem.tags ?? [],
    externalId: editingItem.externalId ?? "",
    description: editingItem.description ?? "",
    manufacturer: editingItem.manufacturer ?? "",
    model: editingItem.model ?? "",
    serialNumber: editingItem.serialNumber ?? "",
    operationalStatus: editingItem.operationalStatus,
    lifecycleStatus: editingItem.lifecycleStatus,
    environment: editingItem.environment,
    criticality: editingItem.criticality,
    operationalPriority: editingItem.operationalPriority ?? "normal",
    expectedAvailability: editingItem.expectedAvailability ?? "",
    department: editingItem.department ?? "",
    businessUnit: editingItem.businessUnit ?? "",
    costCenter: editingItem.costCenter ?? "",
    teamName: editingItem.teamName ?? "",
    location: editingItem.location ?? "",
    country: editingItem.country ?? "Brasil",
    state: editingItem.state ?? "",
    city: editingItem.city ?? "",
    siteUnit: editingItem.siteUnit ?? "",
    building: editingItem.building ?? "",
    floor: editingItem.floor ?? "",
    room: editingItem.room ?? "",
    rackPosition: editingItem.rackPosition ?? "",
    ownerUserId: editingItem.ownerUserId ?? "",
    technicalOwnerId: editingItem.technicalOwnerId ?? "",
    securityOwnerId: editingItem.securityOwnerId ?? "",
    dataClassification: editingItem.dataClassification ?? "internal",
    securityCriticality: editingItem.securityCriticality ?? "medium",
    externalNetworkExposed: editingItem.externalNetworkExposed,
    securityNotes: editingItem.securityNotes ?? "",
    registrationSource: editingItem.registrationSource,
    generalNotes: editingItem.generalNotes ?? "",
    specifications: { ...editingItem.specifications },
  };
}

export function CiFormModal({
  open,
  editingItem,
  ciTypes,
  owners,
  onClose,
  onSaved,
}: CiFormModalProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<FormTabId>("classification");
  const [form, setForm] = useState<CiFormPayload>(() =>
    buildInitialPayload(editingItem, ciTypes)
  );
  const [tagsText, setTagsText] = useState(
    (editingItem?.tags ?? []).join(", ")
  );
  const [error, setError] = useState<string | null>(null);

  const selectedType = useMemo(
    () => ciTypes.find((t) => t.id === form.ciTypeId) ?? ciTypes[0],
    [ciTypes, form.ciTypeId]
  );

  const specFields = useMemo(
    () => getSpecSchemaForType(selectedType?.slug ?? "hardware"),
    [selectedType]
  );

  const groupedSpecs = useMemo(() => {
    const groups: Record<
      "technical" | "network" | "operation" | "security" | "support",
      CiSpecFieldDef[]
    > = {
      technical: [],
      network: [],
      operation: [],
      security: [],
      support: [],
    };
    for (const field of specFields) {
      groups[field.section].push(field);
    }
    return groups;
  }, [specFields]);

  if (!open) return null;

  const allTabs: Array<{ id: FormTabId; label: string; visible: boolean }> = [
    { id: "classification", label: "1. Classificação", visible: true },
    { id: "identification", label: "2. Identificação", visible: true },
    { id: "technical", label: "3. Técnico", visible: true },
    {
      id: "network",
      label: "4. Rede",
      visible: groupedSpecs.network.length > 0,
    },
    { id: "operation", label: "5. Operação", visible: true },
    { id: "security", label: "6. Segurança", visible: true },
    { id: "responsibility", label: "7. Resp. & Local", visible: true },
    {
      id: "support",
      label: "8. Suporte",
      visible: groupedSpecs.support.length > 0,
    },
    {
      id: "relationships",
      label: "9. Relacionamentos",
      visible: Boolean(editingItem),
    },
  ];
  const tabs = allTabs.filter((t) => t.visible);

  function setSpecValue(key: string, value: string | number | boolean) {
    setForm((prev) => ({
      ...prev,
      specifications: {
        ...(prev.specifications ?? {}),
        [key]: value,
      },
    }));
  }

  function renderSpecFields(fields: CiSpecFieldDef[]) {
    return fields.map((field) => {
      const currentVal = form.specifications?.[field.key];

      if (field.type === "boolean") {
        return (
          <label
            key={field.key}
            className="flex items-center gap-2 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 py-2.5 text-xs font-medium text-[#263445] cursor-pointer"
          >
            <input
              type="checkbox"
              checked={Boolean(currentVal)}
              onChange={(e) => setSpecValue(field.key, e.target.checked)}
              className="h-4 w-4 rounded accent-[#2196F3]"
            />
            <span>{field.label}</span>
          </label>
        );
      }

      if (field.type === "select") {
        return (
          <div key={field.key} className="space-y-1">
            <label className="text-xs font-semibold text-[#263445]">
              {field.label}
            </label>
            <select
              value={String(currentVal ?? "")}
              onChange={(e) => setSpecValue(field.key, e.target.value)}
              className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
            >
              <option value="">Selecionar...</option>
              {(field.options ?? []).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        );
      }

      return (
        <div key={field.key} className="space-y-1">
          <label className="text-xs font-semibold text-[#263445]">
            {field.label}
          </label>
          <input
            type={
              field.type === "number"
                ? "number"
                : field.type === "date"
                  ? "date"
                  : "text"
            }
            value={currentVal !== undefined ? String(currentVal) : ""}
            onChange={(e) => setSpecValue(field.key, e.target.value)}
            placeholder={field.placeholder}
            className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
          />
        </div>
      );
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.name.trim() || !form.code.trim() || !form.ciTypeId) {
      setError("Nome, código identificador e tipo de CI são obrigatórios.");
      setActiveTab("identification");
      return;
    }

    const parsedTags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    startTransition(async () => {
      const payload: CiFormPayload = { ...form, tags: parsedTags };
      const res = editingItem
        ? await updateConfigurationItemAction(editingItem.id, payload)
        : await createConfigurationItemAction(payload);

      if (!res.ok) {
        setError(res.error);
        return;
      }

      onSaved(
        editingItem
          ? "Configuration Item atualizado com sucesso."
          : "Configuration Item cadastrado com sucesso."
      );
      router.refresh();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-2xl border border-[#E3EAF2] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3EAF2] px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-[#263445]">
              {editingItem
                ? `Editar CI — ${editingItem.code}`
                : "Novo Configuration Item"}
            </h3>
            <p className="text-xs text-[#8291A5]">
              Tipo selecionado: <strong>{selectedType?.name}</strong> (
              {selectedType?.category})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#8291A5] hover:bg-[#F5F9FF] cursor-pointer"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-[#E3EAF2] bg-[#F5F9FF]/60 px-6 pt-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 border-b-2 px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? "border-[#2196F3] text-[#1976D2]"
                  : "border-transparent text-[#8291A5] hover:text-[#263445]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {error && <FeedbackBanner variant="error" message={error} />}

            {activeTab === "identification" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Nome do CI *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, name: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Código único *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.code}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        code: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="Ex.: CI-SRV-001"
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 font-mono text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Nome alternativo
                  </label>
                  <input
                    type="text"
                    value={form.alternativeName ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, alternativeName: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Identificador externo
                  </label>
                  <input
                    type="text"
                    value={form.externalId ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, externalId: e.target.value }))
                    }
                    placeholder="Ex.: ID patrimônio / cloud ARN"
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-[#263445]">
                    Descrição
                  </label>
                  <textarea
                    rows={3}
                    value={form.description ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, description: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-[#263445]">
                    Observações gerais
                  </label>
                  <textarea
                    rows={2}
                    value={form.generalNotes ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, generalNotes: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            {activeTab === "classification" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-[#263445]">
                    Tipo de CI *
                  </label>
                  <select
                    value={form.ciTypeId}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, ciTypeId: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  >
                    {ciTypes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} — {t.category}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Subcategoria
                  </label>
                  <input
                    type="text"
                    value={form.subcategory ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, subcategory: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Tags (separadas por vírgula)
                  </label>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="Ex.: erp, core, lgpd"
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            {activeTab === "technical" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(selectedType?.requiresHardwareSpecs ||
                  selectedType?.slug === "software" ||
                  selectedType?.slug === "database" ||
                  selectedType?.slug === "application") && (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#263445]">
                        Fabricante / Desenvolvedor
                      </label>
                      <input
                        type="text"
                        value={form.manufacturer ?? ""}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            manufacturer: e.target.value,
                          }))
                        }
                        className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#263445]">
                        Modelo
                      </label>
                      <input
                        type="text"
                        value={form.model ?? ""}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, model: e.target.value }))
                        }
                        className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </>
                )}
                {selectedType?.requiresSerial && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#263445]">
                      Número de série
                    </label>
                    <input
                      type="text"
                      value={form.serialNumber ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, serialNumber: e.target.value }))
                      }
                      className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 font-mono text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
                {renderSpecFields(groupedSpecs.technical)}
              </div>
            )}

            {activeTab === "network" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {renderSpecFields(groupedSpecs.network)}
              </div>
            )}

            {activeTab === "operation" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Ambiente *
                  </label>
                  <select
                    value={form.environment}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        environment: e.target.value as CiEnvironment,
                      }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  >
                    {(
                      Object.keys(CI_ENVIRONMENT_LABELS) as CiEnvironment[]
                    ).map((env) => (
                      <option key={env} value={env}>
                        {CI_ENVIRONMENT_LABELS[env]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Criticidade *
                  </label>
                  <select
                    value={form.criticality}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        criticality: e.target.value as CiCriticality,
                      }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  >
                    {(Object.keys(CI_CRITICALITY_META) as CiCriticality[]).map(
                      (c) => (
                        <option key={c} value={c}>
                          {CI_CRITICALITY_META[c].label}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Status operacional *
                  </label>
                  <select
                    value={form.operationalStatus}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        operationalStatus: e.target
                          .value as CiOperationalStatus,
                      }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  >
                    {(
                      Object.keys(
                        CI_OPERATIONAL_STATUS_META
                      ) as CiOperationalStatus[]
                    ).map((s) => (
                      <option key={s} value={s}>
                        {CI_OPERATIONAL_STATUS_META[s].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Ciclo de vida *
                  </label>
                  <select
                    value={form.lifecycleStatus}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        lifecycleStatus: e.target.value as CiLifecycleStatus,
                      }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  >
                    {(
                      Object.keys(
                        CI_LIFECYCLE_STATUS_META
                      ) as CiLifecycleStatus[]
                    ).map((s) => (
                      <option key={s} value={s}>
                        {CI_LIFECYCLE_STATUS_META[s].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Prioridade operacional
                  </label>
                  <input
                    type="text"
                    value={form.operationalPriority ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        operationalPriority: e.target.value,
                      }))
                    }
                    placeholder="Ex.: P1, P2, Normal"
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Disponibilidade esperada
                  </label>
                  <input
                    type="text"
                    value={form.expectedAvailability ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        expectedAvailability: e.target.value,
                      }))
                    }
                    placeholder="Ex.: 99,9% (24x7)"
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                {renderSpecFields(groupedSpecs.operation)}
              </div>
            )}

            {activeTab === "security" && (
              <div className="space-y-4">
                <div className="flex items-start gap-2.5 rounded-xl border border-[#BBDEFB] bg-[#E3F2FD]/60 p-3 text-xs text-[#1976D2]">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Não armazene senhas, chaves privadas, tokens ou segredos de API nos campos deste cadastro.
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#263445]">
                      Classificação da informação
                    </label>
                    <select
                      value={form.dataClassification ?? "internal"}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          dataClassification: e.target
                            .value as CiDataClassification,
                        }))
                      }
                      className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    >
                      {(
                        Object.keys(
                          CI_DATA_CLASSIFICATION_LABELS
                        ) as CiDataClassification[]
                      ).map((c) => (
                        <option key={c} value={c}>
                          {CI_DATA_CLASSIFICATION_LABELS[c]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#263445]">
                      Criticidade de segurança
                    </label>
                    <select
                      value={form.securityCriticality ?? "medium"}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          securityCriticality: e.target.value as CiCriticality,
                        }))
                      }
                      className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    >
                      {(
                        Object.keys(CI_CRITICALITY_META) as CiCriticality[]
                      ).map((c) => (
                        <option key={c} value={c}>
                          {CI_CRITICALITY_META[c].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#263445]">
                      Responsável pela segurança
                    </label>
                    <select
                      value={form.securityOwnerId ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          securityOwnerId: e.target.value,
                        }))
                      }
                      className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    >
                      <option value="">Não atribuído</option>
                      {owners.map((o) => (
                        <option key={o.userId} value={o.userId}>
                          {o.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="flex items-center gap-2 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 py-2.5 text-xs font-medium text-[#263445] cursor-pointer self-end h-9">
                    <input
                      type="checkbox"
                      checked={Boolean(form.externalNetworkExposed)}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          externalNetworkExposed: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#2196F3]"
                    />
                    <span>Exposto à rede externa / Internet</span>
                  </label>
                  {renderSpecFields(groupedSpecs.security)}
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-semibold text-[#263445]">
                      Observações de segurança
                    </label>
                    <textarea
                      rows={2}
                      value={form.securityNotes ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          securityNotes: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "responsibility" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Responsável pelo CI
                  </label>
                  <select
                    value={form.ownerUserId ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, ownerUserId: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  >
                    <option value="">Não atribuído</option>
                    {owners.map((o) => (
                      <option key={o.userId} value={o.userId}>
                        {o.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Responsável técnico
                  </label>
                  <select
                    value={form.technicalOwnerId ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        technicalOwnerId: e.target.value,
                      }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  >
                    <option value="">Não atribuído</option>
                    {owners.map((o) => (
                      <option key={o.userId} value={o.userId}>
                        {o.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Equipe responsável
                  </label>
                  <input
                    type="text"
                    value={form.teamName ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, teamName: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Departamento
                  </label>
                  <input
                    type="text"
                    value={form.department ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, department: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Unidade de negócio
                  </label>
                  <input
                    type="text"
                    value={form.businessUnit ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, businessUnit: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Centro de custo
                  </label>
                  <input
                    type="text"
                    value={form.costCenter ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, costCenter: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Cidade / Estado / País
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Cidade"
                      value={form.city ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, city: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-2.5 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="UF"
                      value={form.state ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, state: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-2.5 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="País"
                      value={form.country ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, country: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-2.5 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Unidade / Prédio / Rack
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Unidade"
                      value={form.siteUnit ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, siteUnit: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-2.5 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Prédio/Sala"
                      value={form.building ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, building: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-2.5 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Rack/Pos."
                      value={form.rackPosition ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, rackPosition: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-2.5 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "support" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {renderSpecFields(groupedSpecs.support)}
              </div>
            )}

            {activeTab === "relationships" && editingItem && (
              <div className="space-y-3">
                <p className="text-xs text-[#8291A5]">
                  Pesquise e vincule outros Configuration Items desta organização ao item{" "}
                  <strong>{editingItem.name}</strong> ({editingItem.code}).
                </p>
                <CiSearchPicker
                  sourceCiId={editingItem.id}
                  ciTypes={ciTypes}
                  onAdded={() => router.refresh()}
                />
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-[#E3EAF2] px-6 py-4">
            <Button variant="outline" onClick={onClose} disabled={isPending}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : editingItem ? (
                "Salvar alterações"
              ) : (
                "Cadastrar CI"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
