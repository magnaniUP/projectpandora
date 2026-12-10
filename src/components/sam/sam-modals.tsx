"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload, X } from "lucide-react";
import {
  SoftwareLicenseRow,
  SoftwareProductRow,
} from "@/modules/sam/queries";
import {
  assignLicenseAction,
  createInstallationAction,
  createLicenseAction,
  createSaasSubscriptionAction,
  createSoftwareProductAction,
  importSamProductsCsvAction,
} from "@/modules/sam/actions";
import {
  INSTALLATION_SOURCE_META,
  LICENSE_MODALITY_LABELS,
  RECIPIENT_TYPE_LABELS,
  SOFTWARE_CATEGORY_LABELS,
} from "@/modules/sam/constants";
import { parseSamProductsCsv, ParsedSamProductCsvRow } from "@/modules/sam/csv";
import { AssetSupplierRow } from "@/modules/assets/queries";
import { CiOwnerOption, ConfigurationItemListRow } from "@/modules/cmdb/queries";
import {
  CiCriticality,
  CiEnvironment,
  LicenseRecipientType,
  SaasSubscriptionStatus,
  SoftwareCategory,
  SoftwareInstallationSource,
  SoftwareLicenseModality,
} from "@/types/database";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

export function ProductFormModal({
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
  const [commercialName, setCommercialName] = useState("");
  const [productName, setProductName] = useState("");
  const [publisher, setPublisher] = useState("");
  const [category, setCategory] = useState<SoftwareCategory>("corporate");
  const [version, setVersion] = useState("");
  const [edition, setEdition] = useState("");
  const [internalCode, setInternalCode] = useState("");
  const [criticality, setCriticality] = useState<CiCriticality>("medium");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createSoftwareProductAction({
        commercialName,
        productName: productName || commercialName,
        publisher,
        category,
        version,
        edition,
        internalCode,
        criticality,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onSaved("Produto de software cadastrado.");
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="text-base font-bold text-[#263445]">
            Novo Produto de Software
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="h-4 w-4 text-[#8291A5]" />
          </button>
        </div>
        {error && <div className="mt-3"><FeedbackBanner variant="error" message={error} /></div>}
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input type="text" required placeholder="Nome comercial *" value={commercialName} onChange={(e) => setCommercialName(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <input type="text" placeholder="Nome técnico do produto" value={productName} onChange={(e) => setProductName(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <input type="text" required placeholder="Fabricante / Publisher *" value={publisher} onChange={(e) => setPublisher(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <select value={category} onChange={(e) => setCategory(e.target.value as SoftwareCategory)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
              {(Object.keys(SOFTWARE_CATEGORY_LABELS) as SoftwareCategory[]).map((c) => (
                <option key={c} value={c}>{SOFTWARE_CATEGORY_LABELS[c]}</option>
              ))}
            </select>
            <input type="text" placeholder="Versão (ex.: 2024)" value={version} onChange={(e) => setVersion(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <input type="text" placeholder="Edição (ex.: Enterprise)" value={edition} onChange={(e) => setEdition(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <input type="text" placeholder="Código interno" value={internalCode} onChange={(e) => setInternalCode(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <select value={criticality} onChange={(e) => setCriticality(e.target.value as CiCriticality)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
              <option value="low">Criticidade: Baixa</option>
              <option value="medium">Criticidade: Média</option>
              <option value="high">Criticidade: Alta</option>
              <option value="critical">Criticidade: Crítica</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Cadastrar"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function InstallationFormModal({
  open,
  products,
  cis,
  licenses,
  owners,
  onClose,
  onSaved,
}: {
  open: boolean;
  products: SoftwareProductRow[];
  cis: ConfigurationItemListRow[];
  licenses: SoftwareLicenseRow[];
  owners: CiOwnerOption[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [ciId, setCiId] = useState(cis[0]?.id ?? "");
  const [licenseId, setLicenseId] = useState("");
  const [assignedUserId, setAssignedUserId] = useState("");
  const [installedVersion, setInstalledVersion] = useState("");
  const [environment, setEnvironment] = useState<CiEnvironment>("production");
  const [source, setSource] = useState<SoftwareInstallationSource>("manual");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createInstallationAction({
        productId,
        ciId,
        licenseId,
        assignedUserId,
        installedVersion,
        environment,
        source,
        status: "active",
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onSaved("Instalação registrada no inventário.");
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="text-base font-bold text-[#263445]">
            Registrar Instalação de Software
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="h-4 w-4 text-[#8291A5]" />
          </button>
        </div>
        {error && <div className="mt-3"><FeedbackBanner variant="error" message={error} /></div>}
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <select value={productId} onChange={(e) => setProductId(e.target.value)} className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.commercialName} ({p.publisher})</option>
            ))}
          </select>
          <select value={ciId} onChange={(e) => setCiId(e.target.value)} className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
            {cis.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.code}) — {c.ciTypeName}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input type="text" placeholder="Versão instalada" value={installedVersion} onChange={(e) => setInstalledVersion(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <select value={source} onChange={(e) => setSource(e.target.value as SoftwareInstallationSource)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
              {(Object.keys(INSTALLATION_SOURCE_META) as SoftwareInstallationSource[]).map((s) => (
                <option key={s} value={s}>Origem: {INSTALLATION_SOURCE_META[s].label}</option>
              ))}
            </select>
            <select value={environment} onChange={(e) => setEnvironment(e.target.value as CiEnvironment)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
              <option value="production">Produção</option>
              <option value="staging">Homologação</option>
              <option value="development">Desenvolvimento</option>
              <option value="test">Teste</option>
            </select>
            <select value={assignedUserId} onChange={(e) => setAssignedUserId(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
              <option value="">Usuário (opcional)</option>
              {owners.map((o) => (
                <option key={o.userId} value={o.userId}>{o.fullName}</option>
              ))}
            </select>
          </div>
          <select value={licenseId} onChange={(e) => setLicenseId(e.target.value)} className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
            <option value="">Licença associada (opcional)</option>
            {licenses.filter((l) => l.productId === productId).map((l) => (
              <option key={l.id} value={l.id}>{l.licenseName}</option>
            ))}
          </select>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Registrar"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function LicenseFormModal({
  open,
  products,
  suppliers,
  onClose,
  onSaved,
}: {
  open: boolean;
  products: SoftwareProductRow[];
  suppliers: AssetSupplierRow[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [supplierId, setSupplierId] = useState("");
  const [licenseName, setLicenseName] = useState("");
  const [modality, setModality] = useState<SoftwareLicenseModality>("subscription");
  const [contractedQty, setContractedQty] = useState("10");
  const [purchasedQty, setPurchasedQty] = useState("10");
  const [endDate, setEndDate] = useState("");
  const [contractNumber, setContractNumber] = useState("");
  const [recurringCost, setRecurringCost] = useState("");
  const [transferRights, setTransferRights] = useState(true);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createLicenseAction({
        productId,
        supplierId,
        licenseName,
        modality,
        contractedQty,
        purchasedQty,
        endDate,
        contractNumber,
        recurringCost,
        transferRights,
        billingCycle: "annual",
        status: "active",
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onSaved("Licença cadastrada com sucesso.");
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="text-base font-bold text-[#263445]">
            Nova Licença de Software
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="h-4 w-4 text-[#8291A5]" />
          </button>
        </div>
        {error && <div className="mt-3"><FeedbackBanner variant="error" message={error} /></div>}
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <select value={productId} onChange={(e) => setProductId(e.target.value)} className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.commercialName}</option>
            ))}
          </select>
          <input type="text" required placeholder="Nome da licença *" value={licenseName} onChange={(e) => setLicenseName(e.target.value)} className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
          <div className="grid grid-cols-2 gap-3">
            <select value={modality} onChange={(e) => setModality(e.target.value as SoftwareLicenseModality)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
              {(Object.keys(LICENSE_MODALITY_LABELS) as SoftwareLicenseModality[]).map((m) => (
                <option key={m} value={m}>{LICENSE_MODALITY_LABELS[m]}</option>
              ))}
            </select>
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
              <option value="">Fornecedor (opcional)</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.tradeName || s.corporateName}</option>
              ))}
            </select>
            <input type="number" min="0" placeholder="Qtd. contratada" value={contractedQty} onChange={(e) => setContractedQty(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <input type="number" min="0" placeholder="Qtd. adquirida" value={purchasedQty} onChange={(e) => setPurchasedQty(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <input type="text" placeholder="Nº do contrato" value={contractNumber} onChange={(e) => setContractNumber(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <input type="number" step="0.01" placeholder="Custo recorrente anual" value={recurringCost} onChange={(e) => setRecurringCost(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <label className="flex items-center gap-2 text-xs text-[#263445] cursor-pointer">
              <input type="checkbox" checked={transferRights} onChange={(e) => setTransferRights(e.target.checked)} className="h-4 w-4 rounded accent-[#2196F3]" />
              <span>Permite transferência</span>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Cadastrar licença"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AssignLicenseModal({
  open,
  licenses,
  owners,
  cis,
  onClose,
  onSaved,
}: {
  open: boolean;
  licenses: SoftwareLicenseRow[];
  owners: CiOwnerOption[];
  cis: ConfigurationItemListRow[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [licenseId, setLicenseId] = useState(licenses[0]?.id ?? "");
  const [recipientType, setRecipientType] = useState<LicenseRecipientType>("user");
  const [recipientUserId, setRecipientUserId] = useState("");
  const [recipientCiId, setRecipientCiId] = useState("");
  const [recipientLabel, setRecipientLabel] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    let label = recipientLabel.trim();
    if (recipientType === "user" && recipientUserId) {
      const u = owners.find((o) => o.userId === recipientUserId);
      if (u) label = `${u.fullName} (${u.email})`;
    } else if (recipientType !== "user" && recipientCiId) {
      const c = cis.find((item) => item.id === recipientCiId);
      if (c) label = `${c.name} (${c.code})`;
    }

    startTransition(async () => {
      const res = await assignLicenseAction({
        licenseId,
        recipientType,
        recipientUserId: recipientType === "user" ? recipientUserId : undefined,
        recipientCiId: recipientType !== "user" ? recipientCiId : undefined,
        recipientLabel: label,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onSaved("Licença atribuída com sucesso.");
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-md rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="text-base font-bold text-[#263445]">Atribuir Licença</h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="h-4 w-4 text-[#8291A5]" />
          </button>
        </div>
        {error && <div className="mt-3"><FeedbackBanner variant="error" message={error} /></div>}
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <select value={licenseId} onChange={(e) => setLicenseId(e.target.value)} className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
            {licenses.map((l) => (
              <option key={l.id} value={l.id}>
                {l.licenseName} ({l.availableQty} disponível(is))
              </option>
            ))}
          </select>
          <select value={recipientType} onChange={(e) => setRecipientType(e.target.value as LicenseRecipientType)} className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
            {(Object.keys(RECIPIENT_TYPE_LABELS) as LicenseRecipientType[]).map((t) => (
              <option key={t} value={t}>{RECIPIENT_TYPE_LABELS[t]}</option>
            ))}
          </select>
          {recipientType === "user" ? (
            <select value={recipientUserId} onChange={(e) => setRecipientUserId(e.target.value)} className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
              <option value="">Selecionar usuário...</option>
              {owners.map((o) => (
                <option key={o.userId} value={o.userId}>{o.fullName} ({o.email})</option>
              ))}
            </select>
          ) : (
            <select value={recipientCiId} onChange={(e) => setRecipientCiId(e.target.value)} className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
              <option value="">Selecionar CI / Dispositivo (ou informar abaixo)...</option>
              {cis.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
              ))}
            </select>
          )}
          <input type="text" placeholder="Rótulo do destinatário (se não selecionado acima)" value={recipientLabel} onChange={(e) => setRecipientLabel(e.target.value)} className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Atribuir"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function SaasFormModal({
  open,
  suppliers,
  onClose,
  onSaved,
}: {
  open: boolean;
  suppliers: AssetSupplierRow[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [appName, setAppName] = useState("");
  const [url, setUrl] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [department, setDepartment] = useState("");
  const [contractedUsers, setContractedUsers] = useState("10");
  const [assignedUsers, setAssignedUsers] = useState("0");
  const [recurringCost, setRecurringCost] = useState("");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "quarterly" | "annual" | "other">("monthly");
  const [status, setStatus] = useState<SaasSubscriptionStatus>("active");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createSaasSubscriptionAction({
        appName,
        url,
        supplierId,
        department,
        contractedUsers,
        assignedUsers,
        recurringCost,
        billingCycle,
        status,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onSaved("Assinatura SaaS cadastrada.");
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="text-base font-bold text-[#263445]">Nova Assinatura SaaS</h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="h-4 w-4 text-[#8291A5]" />
          </button>
        </div>
        {error && <div className="mt-3"><FeedbackBanner variant="error" message={error} /></div>}
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input type="text" required placeholder="Nome da aplicação *" value={appName} onChange={(e) => setAppName(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <input type="url" placeholder="URL (https://...)" value={url} onChange={(e) => setUrl(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
              <option value="">Fornecedor (opcional)</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.tradeName || s.corporateName}</option>
              ))}
            </select>
            <input type="text" placeholder="Departamento" value={department} onChange={(e) => setDepartment(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <input type="number" min="0" placeholder="Usuários contratados" value={contractedUsers} onChange={(e) => setContractedUsers(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <input type="number" min="0" placeholder="Usuários atribuídos" value={assignedUsers} onChange={(e) => setAssignedUsers(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <input type="number" step="0.01" placeholder="Valor recorrente" value={recurringCost} onChange={(e) => setRecurringCost(e.target.value)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs" />
            <select value={billingCycle} onChange={(e) => setBillingCycle(e.target.value as "monthly" | "quarterly" | "annual" | "other")} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs">
              <option value="monthly">Mensal</option>
              <option value="quarterly">Trimestral</option>
              <option value="annual">Anual</option>
              <option value="other">Outro</option>
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value as SaasSubscriptionStatus)} className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs col-span-2">
              <option value="active">Ativa</option>
              <option value="trial">Trial</option>
              <option value="suspended">Suspensa</option>
              <option value="cancelled">Cancelada</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Cadastrar SaaS"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function SamCsvImportModal({
  open,
  onClose,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  onImported: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [rows, setRows] = useState<ParsedSamProductCsvRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseSamProductsCsv(String(reader.result ?? ""));
      if (parsed.length === 0) {
        setError("CSV vazio ou inválido. Cabeçalho: Nome_Comercial,Produto,Fabricante,Categoria,Versao,Codigo");
        setRows([]);
        return;
      }
      setRows(parsed);
    };
    reader.readAsText(file, "utf-8");
  }

  const valid = rows.filter((r) => r.errors.length === 0);

  function handleConfirm() {
    startTransition(async () => {
      const res = await importSamProductsCsvAction(valid);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onImported(`Catálogo importado: ${res.importedCount} produto(s) novo(s).`);
      setRows([]);
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="text-base font-bold text-[#263445]">Importar Catálogo de Softwares (CSV)</h3>
          <button type="button" onClick={onClose} className="cursor-pointer"><X className="h-4 w-4 text-[#8291A5]" /></button>
        </div>
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#64B5F6] bg-[#F5F9FF] p-4 text-xs font-semibold text-[#1976D2]">
          <Upload className="h-4 w-4" />
          <span>Selecionar CSV</span>
          <input type="file" accept=".csv,text/csv" onChange={handleFile} className="hidden" />
        </label>
        {error && <FeedbackBanner variant="error" message={error} />}
        {rows.length > 0 && (
          <div className="max-h-56 overflow-auto rounded-xl border border-[#E3EAF2]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E3EAF2] bg-[#F5F9FF]">
                <tr><th className="px-3 py-2">Linha</th><th className="px-3 py-2">Nome</th><th className="px-3 py-2">Fabricante</th><th className="px-3 py-2">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAF2]">
                {rows.map((r) => (
                  <tr key={r.lineNumber}>
                    <td className="px-3 py-2">{r.lineNumber}</td>
                    <td className="px-3 py-2">{r.commercialName}</td>
                    <td className="px-3 py-2">{r.publisher}</td>
                    <td className="px-3 py-2">
                      {r.errors.length > 0 ? <Badge variant="danger">{r.errors.join(", ")}</Badge> : <Badge variant="success">Válido</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex justify-end gap-2 border-t border-[#E3EAF2] pt-3">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" disabled={valid.length === 0 || isPending} onClick={handleConfirm}>
            Confirmar ({valid.length})
          </Button>
        </div>
      </div>
    </div>
  );
}
