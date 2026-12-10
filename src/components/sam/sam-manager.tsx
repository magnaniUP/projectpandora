"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  KeyRound,
  Layers,
  Laptop,
  PackageCheck,
  Plus,
  Search,
  ShieldAlert,
  Upload,
  UserCheck,
  XCircle,
} from "lucide-react";
import {
  LicenseAssignmentRow,
  ReconciliationEntry,
  ReconciliationFlag,
  SaasSubscriptionRow,
  SamDashboardMetrics,
  SoftwareInstallationRow,
  SoftwareLicenseRow,
  SoftwareProductRow,
} from "@/modules/sam/queries";
import {
  archiveSoftwareProductAction,
  revokeLicenseAssignmentAction,
} from "@/modules/sam/actions";
import {
  INSTALLATION_SOURCE_META,
  INSTALLATION_STATUS_META,
  LICENSE_MODALITY_LABELS,
  LICENSE_STATUS_META,
  RECIPIENT_TYPE_LABELS,
  SAAS_STATUS_META,
  SOFTWARE_CATEGORY_LABELS,
} from "@/modules/sam/constants";
import { exportSamReportCsv } from "@/modules/sam/csv";
import { AssetSupplierRow } from "@/modules/assets/queries";
import { CiOwnerOption, ConfigurationItemListRow } from "@/modules/cmdb/queries";
import { SamDashboard } from "./sam-dashboard";
import {
  AssignLicenseModal,
  InstallationFormModal,
  LicenseFormModal,
  ProductFormModal,
  SaasFormModal,
  SamCsvImportModal,
} from "./sam-modals";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

type SamTab =
  | "catalog"
  | "installations"
  | "licenses"
  | "assignments"
  | "saas"
  | "reconciliation";

const RECONCILIATION_FLAG_META: Record<
  ReconciliationFlag,
  { label: string; variant: "success" | "danger" | "info" | "warning" }
> = {
  within_estimate: { label: "Dentro da estimativa", variant: "success" },
  possible_overuse: { label: "Possível excedente", variant: "danger" },
  unused_rights: { label: "Direitos ociosos", variant: "info" },
  pending_validation: { label: "Pendente validação", variant: "warning" },
};

const CRITICALITY_LABELS: Record<string, string> = {
  critical: "Crítica",
  high: "Alta",
  medium: "Média",
  low: "Baixa",
};

function formatDateBr(value: string | null): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("pt-BR");
}

function formatMoney(value: number | null, currency = "BRL"): string {
  if (value === null || Number.isNaN(value)) return "—";
  try {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: currency || "BRL",
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export function SamManager({
  products,
  licenses,
  installations,
  assignments,
  saasSubscriptions,
  reconciliation,
  metrics,
  cis,
  suppliers,
  owners,
  canWrite,
}: {
  products: SoftwareProductRow[];
  licenses: SoftwareLicenseRow[];
  installations: SoftwareInstallationRow[];
  assignments: LicenseAssignmentRow[];
  saasSubscriptions: SaasSubscriptionRow[];
  reconciliation: ReconciliationEntry[];
  metrics: SamDashboardMetrics;
  cis: ConfigurationItemListRow[];
  suppliers: AssetSupplierRow[];
  owners: CiOwnerOption[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<SamTab>("catalog");
  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [openModal, setOpenModal] = useState<
    | null
    | "product"
    | "installation"
    | "license"
    | "assign"
    | "saas"
    | "csv"
  >(null);

  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokeReason, setRevokeReason] = useState("");

  const q = search.trim().toLowerCase();

  const filteredProducts = useMemo(() => {
    if (!q) return products;
    return products.filter(
      (p) =>
        p.commercialName.toLowerCase().includes(q) ||
        p.productName.toLowerCase().includes(q) ||
        p.publisher.toLowerCase().includes(q) ||
        (p.internalCode ?? "").toLowerCase().includes(q)
    );
  }, [products, q]);

  const filteredInstallations = useMemo(() => {
    if (!q) return installations;
    return installations.filter(
      (i) =>
        i.productName.toLowerCase().includes(q) ||
        i.ciName.toLowerCase().includes(q) ||
        i.ciCode.toLowerCase().includes(q) ||
        (i.assignedUserName ?? "").toLowerCase().includes(q) ||
        (i.installedVersion ?? "").toLowerCase().includes(q)
    );
  }, [installations, q]);

  const filteredLicenses = useMemo(() => {
    if (!q) return licenses;
    return licenses.filter(
      (l) =>
        l.licenseName.toLowerCase().includes(q) ||
        l.productName.toLowerCase().includes(q) ||
        (l.supplierName ?? "").toLowerCase().includes(q) ||
        (l.contractReference ?? "").toLowerCase().includes(q)
    );
  }, [licenses, q]);

  const filteredAssignments = useMemo(() => {
    if (!q) return assignments;
    return assignments.filter(
      (a) =>
        a.licenseName.toLowerCase().includes(q) ||
        a.productName.toLowerCase().includes(q) ||
        a.recipientLabel.toLowerCase().includes(q)
    );
  }, [assignments, q]);

  const filteredSaas = useMemo(() => {
    if (!q) return saasSubscriptions;
    return saasSubscriptions.filter(
      (s) =>
        s.appName.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        (s.supplierName ?? "").toLowerCase().includes(q) ||
        (s.department ?? "").toLowerCase().includes(q)
    );
  }, [saasSubscriptions, q]);

  const filteredReconciliation = useMemo(() => {
    if (!q) return reconciliation;
    return reconciliation.filter(
      (r) =>
        r.productName.toLowerCase().includes(q) ||
        r.publisher.toLowerCase().includes(q)
    );
  }, [reconciliation, q]);

  function handleSaved(message: string) {
    setOpenModal(null);
    setFeedback({ type: "success", message });
    router.refresh();
  }

  function handleArchiveProduct(product: SoftwareProductRow) {
    setFeedback(null);
    startTransition(async () => {
      const res = await archiveSoftwareProductAction(product.id);
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setFeedback({
        type: "success",
        message: `Produto "${product.commercialName}" arquivado.`,
      });
      router.refresh();
    });
  }

  function handleConfirmRevoke(assignmentId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await revokeLicenseAssignmentAction(
        assignmentId,
        revokeReason.trim() || "Revogação manual via SAM"
      );
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setRevokingId(null);
      setRevokeReason("");
      setFeedback({
        type: "success",
        message: "Atribuição de licença revogada com sucesso.",
      });
      router.refresh();
    });
  }

  function handleDownloadCsv(
    reportType:
      | "catalog"
      | "installations"
      | "licenses"
      | "assignments"
      | "reconciliation"
  ) {
    const csv = exportSamReportCsv(reportType, {
      products,
      installations,
      licenses,
      assignments,
      reconciliation,
    });
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sam-${reportType}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const tabs: Array<{
    id: SamTab;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    {
      id: "catalog",
      label: "Catálogo",
      count: products.length,
      icon: <PackageCheck className="h-4 w-4" />,
    },
    {
      id: "installations",
      label: "Instalações",
      count: installations.length,
      icon: <Laptop className="h-4 w-4" />,
    },
    {
      id: "licenses",
      label: "Licenças & Contratos",
      count: licenses.length,
      icon: <KeyRound className="h-4 w-4" />,
    },
    {
      id: "assignments",
      label: "Atribuições",
      count: assignments.filter((a) => a.status === "active").length,
      icon: <UserCheck className="h-4 w-4" />,
    },
    {
      id: "saas",
      label: "Assinaturas SaaS",
      count: saasSubscriptions.length,
      icon: <Layers className="h-4 w-4" />,
    },
    {
      id: "reconciliation",
      label: "Reconciliação & Relatórios",
      count: reconciliation.length,
      icon: <FileSpreadsheet className="h-4 w-4" />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E3EAF2] bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E3F2FD] px-3 py-1 text-xs font-semibold text-[#1976D2]">
            <PackageCheck className="h-3.5 w-3.5" />
            Software Asset Management (SAM)
          </div>
          <h1 className="mt-2 text-xl font-bold text-[#263445]">
            Gestão de Softwares, Instalações e Licenciamento
          </h1>
          <p className="mt-1 text-sm text-[#607286]">
            Catálogo corporativo, inventário vinculado aos CIs da CMDB, direitos de uso, assinaturas SaaS e reconciliação estimada.
          </p>
        </div>

        {canWrite && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOpenModal("csv")}
            >
              <Upload className="h-4 w-4" />
              Importar CSV
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOpenModal("installation")}
            >
              <Plus className="h-4 w-4" />
              Instalação
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOpenModal("license")}
            >
              <Plus className="h-4 w-4" />
              Licença
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOpenModal("assign")}
            >
              <UserCheck className="h-4 w-4" />
              Atribuir
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOpenModal("saas")}
            >
              <Plus className="h-4 w-4" />
              SaaS
            </Button>
            <Button size="sm" onClick={() => setOpenModal("product")}>
              <Plus className="h-4 w-4" />
              Novo Produto
            </Button>
          </div>
        )}
      </div>

      {feedback && (
        <FeedbackBanner
          variant={feedback.type}
          message={feedback.message}
        />
      )}

      <SamDashboard metrics={metrics} />

      <Card className="overflow-hidden border-[#E3EAF2] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E3EAF2] bg-[#F5F9FF] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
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

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8CA0]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar software, CI, licença..."
              className="w-full rounded-xl border border-[#DCE5F0] bg-white py-2 pl-9 pr-3 text-sm text-[#263445] outline-none focus:border-[#2196F3]"
            />
          </div>
        </div>

        <div className="p-4">
          {activeTab === "catalog" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E3EAF2] text-xs font-semibold uppercase text-[#607286]">
                    <th className="py-2.5 pr-4">Produto</th>
                    <th className="py-2.5 pr-4">Fabricante</th>
                    <th className="py-2.5 pr-4">Categoria</th>
                    <th className="py-2.5 pr-4">Versão / Edição</th>
                    <th className="py-2.5 pr-4">Criticidade</th>
                    <th className="py-2.5 pr-4">Status</th>
                    {canWrite && <th className="py-2.5 text-right">Ações</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F8]">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={canWrite ? 7 : 6}
                        className="py-8 text-center text-sm text-[#7A8CA0]"
                      >
                        Nenhum produto encontrado no catálogo SAM.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F5F9FF]/60">
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-[#263445]">
                            {p.commercialName}
                          </div>
                          <div className="text-xs text-[#7A8CA0]">
                            {p.productName}
                            {p.internalCode ? ` · ${p.internalCode}` : ""}
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-[#435366]">
                          {p.publisher}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant="info">
                            {SOFTWARE_CATEGORY_LABELS[p.category]}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4 text-[#435366]">
                          {[p.version, p.edition].filter(Boolean).join(" · ") ||
                            "—"}
                        </td>
                        <td className="py-3 pr-4 text-[#435366]">
                          {CRITICALITY_LABELS[p.criticality] ?? p.criticality}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={
                              p.status === "active"
                                ? "success"
                                : p.status === "inactive"
                                ? "warning"
                                : "neutral"
                            }
                          >
                            {p.status === "active"
                              ? "Ativo"
                              : p.status === "inactive"
                              ? "Inativo"
                              : "Arquivado"}
                          </Badge>
                        </td>
                        {canWrite && (
                          <td className="py-3 text-right">
                            {p.status !== "archived" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={isPending}
                                onClick={() => handleArchiveProduct(p)}
                              >
                                <Archive className="h-3.5 w-3.5" />
                                Arquivar
                              </Button>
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

          {activeTab === "installations" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E3EAF2] text-xs font-semibold uppercase text-[#607286]">
                    <th className="py-2.5 pr-4">Software</th>
                    <th className="py-2.5 pr-4">CI Associado</th>
                    <th className="py-2.5 pr-4">Usuário / Ambiente</th>
                    <th className="py-2.5 pr-4">Origem da Informação</th>
                    <th className="py-2.5 pr-4">Licença</th>
                    <th className="py-2.5 pr-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F8]">
                  {filteredInstallations.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-sm text-[#7A8CA0]"
                      >
                        Nenhuma instalação registrada para esta organização.
                      </td>
                    </tr>
                  ) : (
                    filteredInstallations.map((inst) => {
                      const srcMeta = INSTALLATION_SOURCE_META[inst.source];
                      const stMeta = INSTALLATION_STATUS_META[inst.status];
                      return (
                        <tr key={inst.id} className="hover:bg-[#F5F9FF]/60">
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-[#263445]">
                              {inst.productName}
                            </div>
                            <div className="text-xs text-[#7A8CA0]">
                              {[inst.installedVersion, inst.edition]
                                .filter(Boolean)
                                .join(" · ") || "Versão não informada"}
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            <div className="font-medium text-[#1976D2]">
                              {inst.ciCode}
                            </div>
                            <div className="text-xs text-[#607286]">
                              {inst.ciName}
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#435366]">
                            <div>{inst.assignedUserName ?? "Uso compartilhado"}</div>
                            <div className="text-[#7A8CA0]">
                              Ambiente: {inst.environment}
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant={srcMeta.variant}>
                              {srcMeta.label}
                            </Badge>
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#435366]">
                            {inst.licenseName ?? (
                              <span className="font-medium text-amber-700">
                                Sem vínculo de licença
                              </span>
                            )}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant={stMeta.variant}>
                              {stMeta.label}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "licenses" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E3EAF2] text-xs font-semibold uppercase text-[#607286]">
                    <th className="py-2.5 pr-4">Licença / Produto</th>
                    <th className="py-2.5 pr-4">Modalidade</th>
                    <th className="py-2.5 pr-4">Contrato / Fornecedor</th>
                    <th className="py-2.5 pr-4">Direitos (Atrib. / Disp.)</th>
                    <th className="py-2.5 pr-4">Vencimento</th>
                    <th className="py-2.5 pr-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F8]">
                  {filteredLicenses.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-sm text-[#7A8CA0]"
                      >
                        Nenhuma licença cadastrada.
                      </td>
                    </tr>
                  ) : (
                    filteredLicenses.map((lic) => {
                      const stMeta = LICENSE_STATUS_META[lic.status];
                      return (
                        <tr key={lic.id} className="hover:bg-[#F5F9FF]/60">
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-[#263445]">
                              {lic.licenseName}
                            </div>
                            <div className="text-xs text-[#7A8CA0]">
                              {lic.productName}
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#435366]">
                            {LICENSE_MODALITY_LABELS[lic.modality]}
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#435366]">
                            <div>{lic.supplierName ?? "Fornecedor não informado"}</div>
                            <div className="text-[#7A8CA0]">
                              {lic.contractReference || lic.contractNumber || "Sem contrato"}
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            <span className="font-semibold text-[#263445]">
                              {lic.purchasedQty}
                            </span>{" "}
                            <span className="text-xs text-[#607286]">
                              ({lic.assignedQty} atrib. / {lic.availableQty} disp.)
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#435366]">
                            {formatDateBr(lic.endDate)}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant={stMeta.variant}>
                              {stMeta.label}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "assignments" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E3EAF2] text-xs font-semibold uppercase text-[#607286]">
                    <th className="py-2.5 pr-4">Licença / Produto</th>
                    <th className="py-2.5 pr-4">Tipo</th>
                    <th className="py-2.5 pr-4">Destinatário</th>
                    <th className="py-2.5 pr-4">Atribuída em</th>
                    <th className="py-2.5 pr-4">Status</th>
                    {canWrite && <th className="py-2.5 text-right">Ações</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F8]">
                  {filteredAssignments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={canWrite ? 6 : 5}
                        className="py-8 text-center text-sm text-[#7A8CA0]"
                      >
                        Nenhuma atribuição de licença registrada.
                      </td>
                    </tr>
                  ) : (
                    filteredAssignments.map((a) => (
                      <tr key={a.id} className="hover:bg-[#F5F9FF]/60">
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-[#263445]">
                            {a.licenseName}
                          </div>
                          <div className="text-xs text-[#7A8CA0]">
                            {a.productName}
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#435366]">
                          {RECIPIENT_TYPE_LABELS[a.recipientType]}
                        </td>
                        <td className="py-3 pr-4 font-medium text-[#263445]">
                          {a.recipientLabel}
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#607286]">
                          {formatDateBr(a.assignedAt)}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={
                              a.status === "active" ? "success" : "neutral"
                            }
                          >
                            {a.status === "active" ? "Ativa" : "Revogada"}
                          </Badge>
                          {a.revocationReason && (
                            <div className="mt-1 text-[11px] text-[#7A8CA0]">
                              Motivo: {a.revocationReason}
                            </div>
                          )}
                        </td>
                        {canWrite && (
                          <td className="py-3 text-right">
                            {a.status === "active" &&
                              (revokingId === a.id ? (
                                <div className="inline-flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={revokeReason}
                                    onChange={(e) =>
                                      setRevokeReason(e.target.value)
                                    }
                                    placeholder="Motivo da revogação"
                                    className="w-40 rounded-lg border border-[#DCE5F0] px-2 py-1 text-xs outline-none focus:border-[#2196F3]"
                                  />
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="border-rose-200 text-rose-700 hover:bg-rose-50"
                                    disabled={isPending}
                                    onClick={() => handleConfirmRevoke(a.id)}
                                  >
                                    Confirmar
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => {
                                      setRevokingId(null);
                                      setRevokeReason("");
                                    }}
                                  >
                                    Cancelar
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setRevokingId(a.id);
                                    setRevokeReason("");
                                  }}
                                >
                                  <XCircle className="h-3.5 w-3.5 text-rose-600" />
                                  Revogar
                                </Button>
                              ))}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "saas" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E3EAF2] text-xs font-semibold uppercase text-[#607286]">
                    <th className="py-2.5 pr-4">Aplicação SaaS</th>
                    <th className="py-2.5 pr-4">Fornecedor / Área</th>
                    <th className="py-2.5 pr-4">Assentos (Contr. / Atrib.)</th>
                    <th className="py-2.5 pr-4">Custo Recorrente</th>
                    <th className="py-2.5 pr-4">Renovação</th>
                    <th className="py-2.5 pr-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F8]">
                  {filteredSaas.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-sm text-[#7A8CA0]"
                      >
                        Nenhuma assinatura SaaS cadastrada.
                      </td>
                    </tr>
                  ) : (
                    filteredSaas.map((s) => {
                      const meta = SAAS_STATUS_META[s.status];
                      return (
                        <tr key={s.id} className="hover:bg-[#F5F9FF]/60">
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-[#263445]">
                              {s.appName}
                            </div>
                            <div className="text-xs text-[#7A8CA0]">
                              {s.category}
                              {s.url ? ` · ${s.url}` : ""}
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#435366]">
                            <div>{s.supplierName ?? "—"}</div>
                            <div className="text-[#7A8CA0]">
                              {[s.department, s.businessOwner]
                                .filter(Boolean)
                                .join(" · ") || "—"}
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            <span className="font-semibold text-[#263445]">
                              {s.contractedUsers}
                            </span>{" "}
                            <span className="text-xs text-[#607286]">
                              ({s.assignedUsers} em uso / {s.availableUsers} livres)
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-xs font-medium text-[#263445]">
                            {formatMoney(s.recurringCost, s.currency)}
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#435366]">
                            {formatDateBr(s.renewalDate)}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant={meta.variant}>{meta.label}</Badge>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "reconciliation" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-2.5 text-xs text-[#435366]">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#1976D2]" />
                  <div>
                    <span className="font-semibold text-[#263445]">
                      Estimativa Operacional de Conformidade:
                    </span>{" "}
                    Os indicadores abaixo cruzam direitos cadastrados, atribuições ativas e instalações registradas manualmente ou via importação. Não substituem auditoria jurídica ou validação contratual definitiva do fabricante.
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleDownloadCsv("catalog")}
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV Catálogo
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleDownloadCsv("installations")}
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV Instalações
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleDownloadCsv("licenses")}
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV Licenças
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleDownloadCsv("assignments")}
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV Atribuições
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleDownloadCsv("reconciliation")}
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV Reconciliação
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E3EAF2] text-xs font-semibold uppercase text-[#607286]">
                      <th className="py-2.5 pr-4">Software</th>
                      <th className="py-2.5 pr-4">Direitos</th>
                      <th className="py-2.5 pr-4">Atribuídas</th>
                      <th className="py-2.5 pr-4">Instalações Ativas</th>
                      <th className="py-2.5 pr-4">Sem Licença</th>
                      <th className="py-2.5 pr-4">Situação Estimada</th>
                      <th className="py-2.5 pr-4">Observação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3F8]">
                    {filteredReconciliation.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-8 text-center text-sm text-[#7A8CA0]"
                        >
                          Nenhum dado de reconciliação disponível.
                        </td>
                      </tr>
                    ) : (
                      filteredReconciliation.map((row) => {
                        const meta = RECONCILIATION_FLAG_META[row.flag];
                        return (
                          <tr
                            key={row.productId}
                            className="hover:bg-[#F5F9FF]/60"
                          >
                            <td className="py-3 pr-4">
                              <div className="font-semibold text-[#263445]">
                                {row.productName}
                              </div>
                              <div className="text-xs text-[#7A8CA0]">
                                {row.publisher}
                              </div>
                            </td>
                            <td className="py-3 pr-4 font-semibold text-[#263445]">
                              {row.totalRights}
                            </td>
                            <td className="py-3 pr-4 text-[#435366]">
                              {row.assignedQty}
                            </td>
                            <td className="py-3 pr-4 text-[#435366]">
                              {row.activeInstallations}
                            </td>
                            <td className="py-3 pr-4">
                              {row.unlicensedInstallations > 0 ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                                  <AlertTriangle className="h-3.5 w-3.5" />
                                  {row.unlicensedInstallations}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-emerald-700">
                                  <CheckCircle2 className="h-3.5 w-3.5" />0
                                </span>
                              )}
                            </td>
                            <td className="py-3 pr-4">
                              <Badge variant={meta.variant}>{meta.label}</Badge>
                            </td>
                            <td className="py-3 pr-4 text-xs text-[#607286]">
                              {row.note}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Card>

      <ProductFormModal
        open={openModal === "product"}
        onClose={() => setOpenModal(null)}
        onSaved={handleSaved}
      />
      <InstallationFormModal
        open={openModal === "installation"}
        products={products}
        cis={cis}
        licenses={licenses}
        owners={owners}
        onClose={() => setOpenModal(null)}
        onSaved={handleSaved}
      />
      <LicenseFormModal
        open={openModal === "license"}
        products={products}
        suppliers={suppliers}
        onClose={() => setOpenModal(null)}
        onSaved={handleSaved}
      />
      <AssignLicenseModal
        open={openModal === "assign"}
        licenses={licenses}
        owners={owners}
        cis={cis}
        onClose={() => setOpenModal(null)}
        onSaved={handleSaved}
      />
      <SaasFormModal
        open={openModal === "saas"}
        suppliers={suppliers}
        onClose={() => setOpenModal(null)}
        onSaved={handleSaved}
      />
      <SamCsvImportModal
        open={openModal === "csv"}
        onClose={() => setOpenModal(null)}
        onImported={handleSaved}
      />
    </div>
  );
}
