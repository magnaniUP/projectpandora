"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  Database,
  HardDrive,
  Link2,
  Loader2,
  Plus,
  Unlink,
  Wrench,
  X,
} from "lucide-react";
import {
  AssetDetails,
  AssetSupplierRow,
  UnlinkedCiOption,
} from "@/modules/assets/queries";
import {
  createMaintenanceAction,
  linkAssetToCiAction,
  registerAssetMovementAction,
  updateMaintenanceStatusAction,
} from "@/modules/assets/actions";
import {
  ALLOWED_LIFECYCLE_TRANSITIONS,
  ASSET_LIFECYCLE_META,
  ASSET_MAINTENANCE_STATUS_META,
  ASSET_MAINTENANCE_TYPE_LABELS,
  ASSET_MOVEMENT_LABELS,
  ASSET_PATRIMONIAL_STATUS_LABELS,
  ASSET_USAGE_STATUS_LABELS,
} from "@/modules/assets/constants";
import { CiOwnerOption } from "@/modules/cmdb/queries";
import { hasPermission } from "@/lib/permissions";
import {
  AssetLifecycleStatus,
  AssetMaintenanceStatus,
  AssetMaintenanceType,
  AssetMovementType,
  OrganizationRole,
} from "@/types/database";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

type DetailTabId =
  | "overview"
  | "patrimonial"
  | "financial"
  | "warranty"
  | "responsibility"
  | "location"
  | "ci"
  | "movements"
  | "maintenances"
  | "history";

interface AssetDetailsPanelProps {
  asset: AssetDetails;
  owners: CiOwnerOption[];
  suppliers: AssetSupplierRow[];
  unlinkedCis: UnlinkedCiOption[];
  activeRole: OrganizationRole;
}

export function AssetDetailsPanel({
  asset,
  owners,
  suppliers,
  unlinkedCis,
  activeRole,
}: AssetDetailsPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<DetailTabId>("overview");
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  // Link CI state
  const [selectedCiId, setSelectedCiId] = useState(unlinkedCis[0]?.id ?? "");

  // Movement modal
  const [movOpen, setMovOpen] = useState(false);
  const [movType, setMovType] = useState<AssetMovementType>("assignment");
  const [movUserId, setMovUserId] = useState(asset.assignedUserId ?? "");
  const [movDept, setMovDept] = useState(asset.department ?? "");
  const [movSite, setMovSite] = useState(asset.siteUnit ?? "");
  const [movCity, setMovCity] = useState(asset.city ?? "");
  const [movLifecycle, setMovLifecycle] = useState<AssetLifecycleStatus>(
    asset.lifecycleStatus
  );
  const [movReason, setMovReason] = useState("");
  const [movNotes, setMovNotes] = useState("");

  // Maintenance modal
  const [maintOpen, setMaintOpen] = useState(false);
  const [maintType, setMaintType] =
    useState<AssetMaintenanceType>("corrective");
  const [maintSupplierId, setMaintSupplierId] = useState("");
  const [maintTech, setMaintTech] = useState("");
  const [maintProblem, setMaintProblem] = useState("");
  const [maintCost, setMaintCost] = useState("");

  const canWrite = hasPermission(activeRole, "assets:write");
  const lcMeta = ASSET_LIFECYCLE_META[asset.lifecycleStatus];
  const allowedNextStates = [
    asset.lifecycleStatus,
    ...ALLOWED_LIFECYCLE_TRANSITIONS[asset.lifecycleStatus],
  ];

  const tabs: Array<{ id: DetailTabId; label: string }> = [
    { id: "overview", label: "1. Visão geral" },
    { id: "patrimonial", label: "2. Patrimonial" },
    { id: "financial", label: "3. Aquisição & Fin." },
    { id: "warranty", label: "4. Garantia & Contratos" },
    { id: "responsibility", label: "5. Responsabilidade" },
    { id: "location", label: "6. Localização" },
    { id: "ci", label: "7. CI Vinculado" },
    { id: "movements", label: `8. Movimentações (${asset.movements.length})` },
    { id: "maintenances", label: `9. Manutenções (${asset.maintenances.length})` },
    { id: "history", label: `10. Auditoria (${asset.history.length})` },
  ];

  function handleLinkCi(ciId: string | null) {
    setFeedback(null);
    startTransition(async () => {
      const res = await linkAssetToCiAction(asset.id, ciId);
      if (!res.ok) {
        setFeedback({ variant: "error", message: res.error });
        return;
      }
      setFeedback({
        variant: "success",
        message: ciId
          ? "Configuration Item vinculado ao ativo."
          : "Vínculo com Configuration Item removido.",
      });
      router.refresh();
    });
  }

  function handleRegisterMovement(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await registerAssetMovementAction({
        assetId: asset.id,
        movementType: movType,
        newUserId: movUserId,
        newDepartment: movDept,
        newSiteUnit: movSite,
        newCity: movCity,
        newLifecycleStatus: movLifecycle,
        reason: movReason,
        notes: movNotes,
      });

      if (!res.ok) {
        setFeedback({ variant: "error", message: res.error });
        return;
      }

      setMovOpen(false);
      setMovReason("");
      setMovNotes("");
      setFeedback({
        variant: "success",
        message: "Movimentação registrada no histórico imutável.",
      });
      router.refresh();
    });
  }

  function handleCreateMaintenance(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createMaintenanceAction({
        assetId: asset.id,
        maintenanceType: maintType,
        supplierId: maintSupplierId,
        technicianName: maintTech,
        problemDescription: maintProblem,
        cost: maintCost,
      });
      if (!res.ok) {
        setFeedback({ variant: "error", message: res.error });
        return;
      }
      setMaintOpen(false);
      setMaintProblem("");
      setMaintCost("");
      setFeedback({
        variant: "success",
        message: "Manutenção registrada com sucesso.",
      });
      router.refresh();
    });
  }

  function handleUpdateMaintenance(
    maintenanceId: string,
    status: AssetMaintenanceStatus
  ) {
    startTransition(async () => {
      const res = await updateMaintenanceStatusAction({
        maintenanceId,
        assetId: asset.id,
        status,
      });
      if (!res.ok) {
        setFeedback({ variant: "error", message: res.error });
        return;
      }
      setFeedback({
        variant: "success",
        message: "Status da manutenção atualizado.",
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2196F3] text-white">
            <HardDrive className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-[#263445]">{asset.name}</h2>
              <Badge variant={lcMeta.variant}>{lcMeta.label}</Badge>
            </div>
            <p className="font-mono text-xs text-[#8291A5]">
              {asset.assetTag} • {asset.categoryName}
            </p>
          </div>
        </div>

        <Link href="/assets">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Voltar aos ativos
          </Button>
        </Link>
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.variant} message={feedback.message} />
      )}

      {/* 10 Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-[#E3EAF2] pb-px">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`shrink-0 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === t.id
                ? "border-[#2196F3] text-[#1976D2]"
                : "border-transparent text-[#8291A5] hover:text-[#263445]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Resumo do Ativo</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-[#8291A5]">Número patrimonial</p>
                <p className="font-mono font-semibold text-[#263445]">
                  {asset.assetTag}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8291A5]">Categoria</p>
                <p className="font-medium text-[#263445]">
                  {asset.categoryName}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8291A5]">Fabricante / Modelo</p>
                <p className="font-medium text-[#263445]">
                  {[asset.manufacturer, asset.model].filter(Boolean).join(" • ") ||
                    "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8291A5]">Número de série</p>
                <p className="font-mono font-medium text-[#263445]">
                  {asset.serialNumber || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8291A5]">Responsável atual</p>
                <p className="font-medium text-[#263445]">
                  {asset.assignedUserName || "Não atribuído"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8291A5]">Departamento</p>
                <p className="font-medium text-[#263445]">
                  {asset.department || "—"}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Situação e Controle</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-[#8291A5]">Ciclo de vida</p>
                <Badge variant={lcMeta.variant} className="mt-1">
                  {lcMeta.label}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-[#8291A5]">Status patrimonial / Uso</p>
                <p className="font-medium text-[#263445]">
                  {ASSET_PATRIMONIAL_STATUS_LABELS[asset.patrimonialStatus]} •{" "}
                  {ASSET_USAGE_STATUS_LABELS[asset.usageStatus]}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8291A5]">CI na CMDB</p>
                {asset.ciId && asset.ciCode ? (
                  <Link
                    href={`/cmdb/${asset.ciId}`}
                    className="font-mono font-semibold text-[#1976D2] hover:underline"
                  >
                    {asset.ciCode} — {asset.ciName}
                  </Link>
                ) : (
                  <p className="text-[#8291A5]">Sem vínculo</p>
                )}
              </div>
              <div>
                <p className="text-xs text-[#8291A5]">Atualizado em</p>
                <p className="text-xs font-medium text-[#263445]">
                  {new Date(asset.updatedAt).toLocaleString("pt-BR")}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "patrimonial" && (
        <Card>
          <CardHeader>
            <CardTitle>Informações Patrimoniais</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
            <div>
              <p className="text-xs text-[#8291A5]">Número patrimonial</p>
              <p className="font-mono font-semibold">{asset.assetTag}</p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Código interno</p>
              <p>{asset.internalCode || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Identificador externo</p>
              <p>{asset.externalId || "—"}</p>
            </div>
            <div className="sm:col-span-3">
              <p className="text-xs text-[#8291A5]">Descrição / Observações</p>
              <p>{asset.description || asset.notes || "—"}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === "financial" && (
        <Card>
          <CardHeader>
            <CardTitle>Aquisição e Financeiro</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
            <div>
              <p className="text-xs text-[#8291A5]">Fornecedor</p>
              <p className="font-medium">{asset.supplierName || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Data de aquisição</p>
              <p>{asset.acquisitionDate || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Nota fiscal / Pedido</p>
              <p>
                {[asset.invoiceNumber, asset.purchaseOrder]
                  .filter(Boolean)
                  .join(" / ") || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Valor de aquisição</p>
              <p className="font-semibold">
                {asset.acquisitionValue !== null
                  ? `${asset.currency} ${asset.acquisitionValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`
                  : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Valor atual / Residual</p>
              <p>
                {asset.currentValue !== null
                  ? `${asset.currency} ${asset.currentValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`
                  : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Depreciação / Vida útil</p>
              <p>
                {asset.depreciationMethod || "—"}{" "}
                {asset.usefulLifeMonths ? `(${asset.usefulLifeMonths} meses)` : ""}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === "warranty" && (
        <Card>
          <CardHeader>
            <CardTitle>Garantia e Contratos</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
            <div>
              <p className="text-xs text-[#8291A5]">Possui garantia?</p>
              <p className="font-medium">{asset.hasWarranty ? "Sim" : "Não"}</p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Vigência garantia</p>
              <p>
                {asset.warrantyStartDate || "—"} até{" "}
                {asset.warrantyEndDate || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Fornecedor garantia</p>
              <p>{asset.warrantyProvider || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Contrato</p>
              <p>
                {[asset.contractName, asset.contractNumber]
                  .filter(Boolean)
                  .join(" • ") || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Vencimento contrato</p>
              <p>{asset.contractEndDate || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Cobertura / SLA</p>
              <p>
                {[asset.coverageType, asset.sla].filter(Boolean).join(" • ") ||
                  "—"}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === "responsibility" && (
        <Card>
          <CardHeader>
            <CardTitle>Responsabilidade</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
            <div>
              <p className="text-xs text-[#8291A5]">Responsável atual</p>
              <p className="font-medium">
                {asset.assignedUserName || "Não atribuído"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Departamento</p>
              <p>{asset.department || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Centro de custo</p>
              <p>{asset.costCenter || "—"}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === "location" && (
        <Card>
          <CardHeader>
            <CardTitle>Localização Patrimonial</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
            <div>
              <p className="text-xs text-[#8291A5]">Cidade / Estado / País</p>
              <p>
                {[asset.city, asset.state, asset.country]
                  .filter(Boolean)
                  .join(", ") || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Unidade / Prédio</p>
              <p>
                {[asset.siteUnit, asset.building].filter(Boolean).join(" • ") ||
                  "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Sala / Rack</p>
              <p>
                {[asset.room, asset.rackPosition].filter(Boolean).join(" • ") ||
                  "—"}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === "ci" && (
        <Card>
          <CardHeader>
            <CardTitle>Configuration Item Vinculado (CMDB)</CardTitle>
            <CardDescription>
              Integração direta entre registro patrimonial e item técnico na CMDB
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {asset.ciId && asset.ciCode ? (
              <div className="flex flex-col gap-3 rounded-xl border border-[#BBDEFB] bg-[#E3F2FD]/50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <Database className="h-5 w-5 text-[#1976D2]" />
                  <div>
                    <p className="text-sm font-semibold text-[#263445]">
                      {asset.ciName}
                    </p>
                    <p className="font-mono text-xs text-[#8291A5]">
                      {asset.ciCode}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link href={`/cmdb/${asset.ciId}`}>
                    <Button variant="primary" size="sm">
                      Abrir CI na CMDB
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                  {canWrite && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleLinkCi(null)}
                    >
                      <Unlink className="h-3.5 w-3.5" />
                      Desvincular
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <EmptyState
                  title="Nenhum CI vinculado a este ativo"
                  description="Associe um Configuration Item existente da mesma organização."
                  className="min-h-[140px]"
                />
                {canWrite && unlinkedCis.length > 0 && (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <select
                      value={selectedCiId}
                      onChange={(e) => setSelectedCiId(e.target.value)}
                      className="h-9 flex-1 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs focus:border-[#2196F3] focus:outline-none"
                    >
                      {unlinkedCis.map((ci) => (
                        <option key={ci.id} value={ci.id}>
                          {ci.name} ({ci.code}) — {ci.ciTypeName}
                        </option>
                      ))}
                    </select>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={!selectedCiId || isPending}
                      onClick={() => handleLinkCi(selectedCiId)}
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      Vincular CI
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "movements" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Movimentações e Responsabilidade</CardTitle>
              <CardDescription>
                Histórico imutável de transferências, entregas e devoluções
              </CardDescription>
            </div>
            {canWrite && (
              <Button variant="soft" size="sm" onClick={() => setMovOpen(true)}>
                <ArrowRightLeft className="h-4 w-4" />
                Registrar movimentação
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {asset.movements.length === 0 ? (
              <EmptyState
                title="Nenhuma movimentação registrada"
                className="min-h-[140px]"
              />
            ) : (
              <ul className="divide-y divide-[#E3EAF2]">
                {asset.movements.map((m) => (
                  <li key={m.id} className="py-3 text-xs space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="primary">
                        {ASSET_MOVEMENT_LABELS[m.movementType]}
                      </Badge>
                      <span className="text-[#8291A5]">
                        {new Date(m.performedAt).toLocaleString("pt-BR")} por{" "}
                        <strong>{m.performedByName}</strong>
                      </span>
                    </div>
                    <p className="font-medium text-[#263445]">
                      Motivo: {m.reason || "—"}
                    </p>
                    <p className="text-[#8291A5]">
                      Responsável: {m.previousUserName || "—"} →{" "}
                      {m.newUserName || "—"} • Depto:{" "}
                      {m.previousDepartment || "—"} → {m.newDepartment || "—"} •
                      Local: {m.previousLocation || "—"} →{" "}
                      {m.newLocation || "—"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "maintenances" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Manutenções</CardTitle>
              <CardDescription>
                Histórico de manutenções preventivas e corretivas
              </CardDescription>
            </div>
            {canWrite && (
              <Button
                variant="soft"
                size="sm"
                onClick={() => setMaintOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Registrar manutenção
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {asset.maintenances.length === 0 ? (
              <EmptyState
                title="Nenhuma manutenção registrada"
                className="min-h-[140px]"
              />
            ) : (
              <ul className="divide-y divide-[#E3EAF2]">
                {asset.maintenances.map((mt) => {
                  const stMeta = ASSET_MAINTENANCE_STATUS_META[mt.status];
                  return (
                    <li
                      key={mt.id}
                      className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Wrench className="h-3.5 w-3.5 text-[#2196F3]" />
                          <span className="font-semibold text-[#263445]">
                            {ASSET_MAINTENANCE_TYPE_LABELS[mt.maintenanceType]}
                          </span>
                          <Badge variant={stMeta.variant}>{stMeta.label}</Badge>
                        </div>
                        <p className="text-[#263445]">{mt.problemDescription}</p>
                        <p className="text-[#8291A5]">
                          Abertura: {mt.openedAt}
                          {mt.supplierName ? ` • ${mt.supplierName}` : ""}
                          {mt.cost !== null ? ` • Custo: R$ ${mt.cost}` : ""}
                        </p>
                      </div>
                      {canWrite && mt.status !== "completed" && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() =>
                            handleUpdateMaintenance(mt.id, "completed")
                          }
                        >
                          Concluir
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "history" && (
        <Card>
          <CardHeader>
            <CardTitle>Histórico e Auditoria</CardTitle>
          </CardHeader>
          <CardContent>
            {asset.history.length === 0 ? (
              <EmptyState
                title="Sem registros de auditoria"
                className="min-h-[120px]"
              />
            ) : (
              <ul className="divide-y divide-[#E3EAF2]">
                {asset.history.map((h) => (
                  <li key={h.id} className="flex items-start gap-3 py-3 text-xs">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E3F2FD] text-[#1976D2]">
                      <Activity className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <p className="font-semibold text-[#263445]">
                        {h.description}
                      </p>
                      <p className="text-[#8291A5]">
                        {h.actorName} •{" "}
                        {new Date(h.createdAt).toLocaleString("pt-BR")}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {/* Modal Registrar Movimentação */}
      {movOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
              <h3 className="text-base font-bold text-[#263445]">
                Registrar Movimentação
              </h3>
              <button
                type="button"
                onClick={() => setMovOpen(false)}
                className="rounded-lg p-1 text-[#8291A5] hover:bg-[#F5F9FF] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRegisterMovement} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  value={movType}
                  onChange={(e) =>
                    setMovType(e.target.value as AssetMovementType)
                  }
                  className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs"
                >
                  {(
                    Object.keys(ASSET_MOVEMENT_LABELS) as AssetMovementType[]
                  ).map((t) => (
                    <option key={t} value={t}>
                      {ASSET_MOVEMENT_LABELS[t]}
                    </option>
                  ))}
                </select>
                <select
                  value={movLifecycle}
                  onChange={(e) =>
                    setMovLifecycle(e.target.value as AssetLifecycleStatus)
                  }
                  className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs"
                >
                  {allowedNextStates.map((s) => (
                    <option key={s} value={s}>
                      {ASSET_LIFECYCLE_META[s].label}
                    </option>
                  ))}
                </select>
                <select
                  value={movUserId}
                  onChange={(e) => setMovUserId(e.target.value)}
                  className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs"
                >
                  <option value="">Sem responsável</option>
                  {owners.map((o) => (
                    <option key={o.userId} value={o.userId}>
                      {o.fullName}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={movDept}
                  onChange={(e) => setMovDept(e.target.value)}
                  placeholder="Novo departamento"
                  className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs"
                />
                <input
                  type="text"
                  value={movSite}
                  onChange={(e) => setMovSite(e.target.value)}
                  placeholder="Nova unidade"
                  className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs"
                />
                <input
                  type="text"
                  value={movCity}
                  onChange={(e) => setMovCity(e.target.value)}
                  placeholder="Nova cidade"
                  className="h-9 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs"
                />
              </div>
              <input
                type="text"
                required
                value={movReason}
                onChange={(e) => setMovReason(e.target.value)}
                placeholder="Motivo da movimentação *"
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs"
              />
              <textarea
                rows={2}
                value={movNotes}
                onChange={(e) => setMovNotes(e.target.value)}
                placeholder="Observações..."
                className="w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3 text-xs"
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setMovOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" variant="primary" disabled={isPending}>
                  {isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Registrar"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Registrar Manutenção */}
      {maintOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
              <h3 className="text-base font-bold text-[#263445]">
                Registrar Manutenção
              </h3>
              <button
                type="button"
                onClick={() => setMaintOpen(false)}
                className="rounded-lg p-1 text-[#8291A5] hover:bg-[#F5F9FF] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateMaintenance} className="mt-4 space-y-3">
              <select
                value={maintType}
                onChange={(e) =>
                  setMaintType(e.target.value as AssetMaintenanceType)
                }
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs"
              >
                <option value="corrective">Corretiva</option>
                <option value="preventive">Preventiva</option>
              </select>
              <select
                value={maintSupplierId}
                onChange={(e) => setMaintSupplierId(e.target.value)}
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs"
              >
                <option value="">Fornecedor (opcional)</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.tradeName || s.corporateName}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={maintTech}
                onChange={(e) => setMaintTech(e.target.value)}
                placeholder="Técnico responsável"
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs"
              />
              <textarea
                rows={2}
                required
                value={maintProblem}
                onChange={(e) => setMaintProblem(e.target.value)}
                placeholder="Descrição do problema / serviço *"
                className="w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3 text-xs"
              />
              <input
                type="number"
                step="0.01"
                value={maintCost}
                onChange={(e) => setMaintCost(e.target.value)}
                placeholder="Custo estimado"
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-3 text-xs"
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setMaintOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" variant="primary" disabled={isPending}>
                  Salvar manutenção
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
