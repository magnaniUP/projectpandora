"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, X } from "lucide-react";
import {
  AssetCategoryOption,
  AssetListRow,
  AssetSupplierRow,
  UnlinkedCiOption,
} from "@/modules/assets/queries";
import {
  AssetFormPayload,
  createAssetAction,
  updateAssetAction,
} from "@/modules/assets/actions";
import {
  ASSET_LIFECYCLE_META,
  ASSET_LIFECYCLE_ORDER,
  ASSET_PATRIMONIAL_STATUS_LABELS,
  ASSET_USAGE_STATUS_LABELS,
} from "@/modules/assets/constants";
import { CiOwnerOption } from "@/modules/cmdb/queries";
import {
  AssetLifecycleStatus,
  AssetPatrimonialStatus,
  AssetUsageStatus,
} from "@/types/database";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

type AssetTabId =
  | "identification"
  | "acquisition"
  | "financial"
  | "warranty"
  | "responsibility"
  | "lifecycle";

interface AssetFormModalProps {
  open: boolean;
  editingAsset: AssetListRow | null;
  categories: AssetCategoryOption[];
  suppliers: AssetSupplierRow[];
  owners: CiOwnerOption[];
  unlinkedCis: UnlinkedCiOption[];
  canCreateCi: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
}

function buildInitial(
  a: AssetListRow | null,
  categories: AssetCategoryOption[]
): AssetFormPayload {
  if (!a) {
    return {
      name: "",
      assetTag: "",
      internalCode: "",
      categoryId: categories[0]?.id ?? "",
      subcategory: "",
      description: "",
      manufacturer: "",
      model: "",
      serialNumber: "",
      externalId: "",
      ciId: "",
      createLinkedCi: false,
      supplierId: "",
      acquisitionDate: "",
      receiptDate: "",
      purchaseOrder: "",
      invoiceNumber: "",
      acquisitionValue: "",
      currency: "BRL",
      acquisitionDepartment: "",
      originalValue: "",
      currentValue: "",
      depreciationMethod: "",
      usefulLifeMonths: "",
      depreciationStartDate: "",
      residualValue: "",
      accountingStatus: "",
      hasWarranty: false,
      warrantyStartDate: "",
      warrantyEndDate: "",
      warrantyProvider: "",
      contractName: "",
      contractNumber: "",
      contractStartDate: "",
      contractEndDate: "",
      contractValue: "",
      coverageType: "",
      supportType: "",
      sla: "",
      warrantyNotes: "",
      department: "",
      costCenter: "",
      assignedUserId: "",
      teamName: "",
      managerUserId: "",
      country: "Brasil",
      state: "",
      city: "",
      siteUnit: "",
      building: "",
      floor: "",
      room: "",
      rackPosition: "",
      patrimonialStatus: "active",
      usageStatus: "available",
      lifecycleStatus: "available",
      notes: "",
    };
  }

  return {
    name: a.name,
    assetTag: a.assetTag,
    internalCode: a.internalCode ?? "",
    categoryId: a.categoryId,
    subcategory: a.subcategory ?? "",
    description: a.description ?? "",
    manufacturer: a.manufacturer ?? "",
    model: a.model ?? "",
    serialNumber: a.serialNumber ?? "",
    externalId: a.externalId ?? "",
    ciId: a.ciId ?? "",
    createLinkedCi: false,
    supplierId: a.supplierId ?? "",
    acquisitionDate: a.acquisitionDate ?? "",
    receiptDate: a.receiptDate ?? "",
    purchaseOrder: a.purchaseOrder ?? "",
    invoiceNumber: a.invoiceNumber ?? "",
    acquisitionValue: a.acquisitionValue !== null ? String(a.acquisitionValue) : "",
    currency: a.currency,
    acquisitionDepartment: a.acquisitionDepartment ?? "",
    originalValue: a.originalValue !== null ? String(a.originalValue) : "",
    currentValue: a.currentValue !== null ? String(a.currentValue) : "",
    depreciationMethod: a.depreciationMethod ?? "",
    usefulLifeMonths: a.usefulLifeMonths !== null ? String(a.usefulLifeMonths) : "",
    depreciationStartDate: a.depreciationStartDate ?? "",
    residualValue: a.residualValue !== null ? String(a.residualValue) : "",
    accountingStatus: a.accountingStatus ?? "",
    hasWarranty: a.hasWarranty,
    warrantyStartDate: a.warrantyStartDate ?? "",
    warrantyEndDate: a.warrantyEndDate ?? "",
    warrantyProvider: a.warrantyProvider ?? "",
    contractName: a.contractName ?? "",
    contractNumber: a.contractNumber ?? "",
    contractStartDate: a.contractStartDate ?? "",
    contractEndDate: a.contractEndDate ?? "",
    contractValue: a.contractValue !== null ? String(a.contractValue) : "",
    coverageType: a.coverageType ?? "",
    supportType: a.supportType ?? "",
    sla: a.sla ?? "",
    warrantyNotes: a.warrantyNotes ?? "",
    department: a.department ?? "",
    costCenter: a.costCenter ?? "",
    assignedUserId: a.assignedUserId ?? "",
    teamName: a.teamName ?? "",
    managerUserId: a.managerUserId ?? "",
    country: a.country ?? "Brasil",
    state: a.state ?? "",
    city: a.city ?? "",
    siteUnit: a.siteUnit ?? "",
    building: a.building ?? "",
    floor: a.floor ?? "",
    room: a.room ?? "",
    rackPosition: a.rackPosition ?? "",
    patrimonialStatus: a.patrimonialStatus,
    usageStatus: a.usageStatus,
    lifecycleStatus: a.lifecycleStatus,
    notes: a.notes ?? "",
  };
}

export function AssetFormModal({
  open,
  editingAsset,
  categories,
  suppliers,
  owners,
  unlinkedCis,
  canCreateCi,
  onClose,
  onSaved,
}: AssetFormModalProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<AssetTabId>("identification");
  const [form, setForm] = useState<AssetFormPayload>(() =>
    buildInitial(editingAsset, categories)
  );
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const tabs: Array<{ id: AssetTabId; label: string }> = [
    { id: "identification", label: "1. Identificação" },
    { id: "acquisition", label: "2. Aquisição" },
    { id: "financial", label: "3. Financeiro" },
    { id: "warranty", label: "4. Garantia & Contratos" },
    { id: "responsibility", label: "5. Resp. & Localização" },
    { id: "lifecycle", label: "6. Ciclo & Vínculo CI" },
  ];

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.name.trim() || !form.assetTag.trim() || !form.categoryId) {
      setError("Nome do ativo, número patrimonial e categoria são obrigatórios.");
      setTab("identification");
      return;
    }

    startTransition(async () => {
      const res = editingAsset
        ? await updateAssetAction(editingAsset.id, form)
        : await createAssetAction(form);

      if (!res.ok) {
        setError(res.error);
        return;
      }

      onSaved(
        editingAsset
          ? "Ativo atualizado com sucesso."
          : "Ativo cadastrado com sucesso."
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
        <div className="flex items-center justify-between border-b border-[#E3EAF2] px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-[#263445]">
              {editingAsset
                ? `Editar Ativo — ${editingAsset.assetTag}`
                : "Novo Ativo de TI"}
            </h3>
            <p className="text-xs text-[#8291A5]">
              Controle patrimonial, financeiro, garantias e integração com a CMDB.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#8291A5] hover:bg-[#F5F9FF] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-1 overflow-x-auto border-b border-[#E3EAF2] bg-[#F5F9FF]/60 px-6 pt-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`shrink-0 border-b-2 px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                tab === t.id
                  ? "border-[#2196F3] text-[#1976D2]"
                  : "border-transparent text-[#8291A5] hover:text-[#263445]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {error && <FeedbackBanner variant="error" message={error} />}

            {tab === "identification" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Categoria *
                  </label>
                  <select
                    value={form.categoryId}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, categoryId: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Número patrimonial *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.assetTag}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        assetTag: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="Ex.: PAT-2026-001"
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 font-mono text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Nome do ativo *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="Ex.: Notebook Dell Latitude 5440"
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Código interno / Subcategoria
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Cód. interno"
                      value={form.internalCode ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, internalCode: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Subcategoria"
                      value={form.subcategory ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, subcategory: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Fabricante
                  </label>
                  <input
                    type="text"
                    value={form.manufacturer ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, manufacturer: e.target.value }))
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
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-[#263445]">
                    Descrição
                  </label>
                  <textarea
                    rows={2}
                    value={form.description ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, description: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            {tab === "acquisition" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Fornecedor
                  </label>
                  <select
                    value={form.supplierId ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, supplierId: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  >
                    <option value="">Selecionar fornecedor...</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.tradeName || s.corporateName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Data de aquisição
                  </label>
                  <input
                    type="date"
                    value={form.acquisitionDate ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        acquisitionDate: e.target.value,
                      }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Data de recebimento
                  </label>
                  <input
                    type="date"
                    value={form.receiptDate ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, receiptDate: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Pedido de compra / Nota fiscal
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Pedido"
                      value={form.purchaseOrder ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, purchaseOrder: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Nota Fiscal"
                      value={form.invoiceNumber ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, invoiceNumber: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Valor de aquisição
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.acquisitionValue ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        acquisitionValue: e.target.value,
                      }))
                    }
                    placeholder="0.00"
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Moeda / Depto. aquisição
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={form.currency ?? "BRL"}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, currency: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Departamento"
                      value={form.acquisitionDepartment ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          acquisitionDepartment: e.target.value,
                        }))
                      }
                      className="col-span-2 h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {tab === "financial" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Valor original
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.originalValue ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, originalValue: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Valor atual
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.currentValue ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, currentValue: e.target.value }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Método de depreciação
                  </label>
                  <input
                    type="text"
                    value={form.depreciationMethod ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        depreciationMethod: e.target.value,
                      }))
                    }
                    placeholder="Ex.: Linear"
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Vida útil estimada (meses)
                  </label>
                  <input
                    type="number"
                    value={form.usefulLifeMonths ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        usefulLifeMonths: e.target.value,
                      }))
                    }
                    placeholder="Ex.: 48"
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Início da depreciação
                  </label>
                  <input
                    type="date"
                    value={form.depreciationStartDate ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        depreciationStartDate: e.target.value,
                      }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Valor residual / Situação contábil
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Residual"
                      value={form.residualValue ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, residualValue: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Situação"
                      value={form.accountingStatus ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          accountingStatus: e.target.value,
                        }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {tab === "warranty" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex items-center gap-2 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 py-2 text-xs font-semibold text-[#263445] sm:col-span-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.hasWarranty)}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, hasWarranty: e.target.checked }))
                    }
                    className="h-4 w-4 rounded accent-[#2196F3]"
                  />
                  <span>Este ativo possui garantia vigente ou registrada</span>
                </label>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Início da garantia
                  </label>
                  <input
                    type="date"
                    value={form.warrantyStartDate ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        warrantyStartDate: e.target.value,
                      }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Fim da garantia
                  </label>
                  <input
                    type="date"
                    value={form.warrantyEndDate ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        warrantyEndDate: e.target.value,
                      }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Fornecedor da garantia
                  </label>
                  <input
                    type="text"
                    value={form.warrantyProvider ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        warrantyProvider: e.target.value,
                      }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Contrato / Número
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Nome contrato"
                      value={form.contractName ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, contractName: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Nº contrato"
                      value={form.contractNumber ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          contractNumber: e.target.value,
                        }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Vencimento do contrato
                  </label>
                  <input
                    type="date"
                    value={form.contractEndDate ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        contractEndDate: e.target.value,
                      }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Cobertura / SLA
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Cobertura"
                      value={form.coverageType ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, coverageType: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="SLA (ex.: NBD)"
                      value={form.sla ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, sla: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {tab === "responsibility" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Responsável atual
                  </label>
                  <select
                    value={form.assignedUserId ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, assignedUserId: e.target.value }))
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
                    Departamento / Centro de custo
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Departamento"
                      value={form.department ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, department: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Centro custo"
                      value={form.costCenter ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, costCenter: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Cidade / UF / País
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
                    Unidade / Prédio / Sala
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
                      placeholder="Prédio"
                      value={form.building ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, building: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-2.5 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Sala/Rack"
                      value={form.room ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, room: e.target.value }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-2.5 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {tab === "lifecycle" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Estado do ciclo de vida *
                  </label>
                  <select
                    value={form.lifecycleStatus}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        lifecycleStatus: e.target.value as AssetLifecycleStatus,
                      }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  >
                    {ASSET_LIFECYCLE_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {ASSET_LIFECYCLE_META[s].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#263445]">
                    Status patrimonial / Uso
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={form.patrimonialStatus}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          patrimonialStatus: e.target
                            .value as AssetPatrimonialStatus,
                        }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-2.5 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    >
                      {(
                        Object.keys(
                          ASSET_PATRIMONIAL_STATUS_LABELS
                        ) as AssetPatrimonialStatus[]
                      ).map((s) => (
                        <option key={s} value={s}>
                          {ASSET_PATRIMONIAL_STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                    <select
                      value={form.usageStatus}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          usageStatus: e.target.value as AssetUsageStatus,
                        }))
                      }
                      className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-2.5 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
                    >
                      {(
                        Object.keys(
                          ASSET_USAGE_STATUS_LABELS
                        ) as AssetUsageStatus[]
                      ).map((s) => (
                        <option key={s} value={s}>
                          {ASSET_USAGE_STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-[#263445]">
                    Vincular a um Configuration Item (CMDB) existente
                  </label>
                  <select
                    value={form.ciId ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        ciId: e.target.value,
                        createLinkedCi: false,
                      }))
                    }
                    className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  >
                    <option value="">Sem vínculo com CI</option>
                    {unlinkedCis.map((ci) => (
                      <option key={ci.id} value={ci.id}>
                        {ci.name} ({ci.code}) — {ci.ciTypeName}
                      </option>
                    ))}
                  </select>
                </div>

                {!editingAsset && !form.ciId && canCreateCi && (
                  <label className="flex items-center gap-2 rounded-xl border border-[#BBDEFB] bg-[#E3F2FD]/60 px-3 py-2.5 text-xs font-medium text-[#1976D2] sm:col-span-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.createLinkedCi)}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          createLinkedCi: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#2196F3]"
                    />
                    <span>
                      Criar automaticamente um Configuration Item correspondente na CMDB ao salvar este ativo
                    </span>
                  </label>
                )}

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-[#263445]">
                    Observações
                  </label>
                  <textarea
                    rows={2}
                    value={form.notes ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, notes: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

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
              ) : editingAsset ? (
                "Salvar alterações"
              ) : (
                "Cadastrar ativo"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
