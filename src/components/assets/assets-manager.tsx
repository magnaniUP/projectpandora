"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Edit3,
  Eye,
  HardDrive,
  Plus,
  Search,
  Upload,
} from "lucide-react";
import {
  AssetCategoryOption,
  AssetListRow,
  AssetsDashboardMetrics,
  AssetSupplierRow,
  UnlinkedCiOption,
} from "@/modules/assets/queries";
import { CiOwnerOption } from "@/modules/cmdb/queries";
import {
  ASSET_LIFECYCLE_META,
  ASSET_LIFECYCLE_ORDER,
} from "@/modules/assets/constants";
import { exportAssetsToCsv } from "@/modules/assets/csv";
import { hasPermission } from "@/lib/permissions";
import { AssetLifecycleStatus, OrganizationRole } from "@/types/database";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { FeedbackBanner } from "@/components/shared/feedback-banner";
import { AssetsDashboard } from "./assets-dashboard";
import { AssetFormModal } from "./asset-form-modal";
import { SuppliersModal } from "./suppliers-modal";
import { CsvImportModal } from "./csv-import-modal";

interface AssetsManagerProps {
  assets: AssetListRow[];
  metrics: AssetsDashboardMetrics;
  categories: AssetCategoryOption[];
  suppliers: AssetSupplierRow[];
  owners: CiOwnerOption[];
  unlinkedCis: UnlinkedCiOption[];
  activeRole: OrganizationRole;
  organizationName: string;
}

const PAGE_SIZE = 8;

export function AssetsManager({
  assets,
  metrics,
  categories,
  suppliers,
  owners,
  unlinkedCis,
  activeRole,
  organizationName,
}: AssetsManagerProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [lifecycleFilter, setLifecycleFilter] = useState<
    "all" | AssetLifecycleStatus
  >("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [warrantyFilter, setWarrantyFilter] = useState<
    "all" | "with_warranty" | "expiring" | "no_ci"
  >("all");
  const [sortBy, setSortBy] = useState<"updated_desc" | "name_asc" | "tag_asc">(
    "updated_desc"
  );
  const [page, setPage] = useState(1);

  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<AssetListRow | null>(null);
  const [suppliersOpen, setSuppliersOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const canWrite = hasPermission(activeRole, "assets:write");
  const canCreateCi = hasPermission(activeRole, "cmdb:write");

  const departments = useMemo(
    () =>
      Array.from(
        new Set(assets.map((a) => a.department).filter((d): d is string => Boolean(d)))
      ).sort(),
    [assets]
  );

  const existingTags = useMemo(
    () => new Set(assets.map((a) => a.assetTag.toUpperCase())),
    [assets]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    const in30Days = now + 30 * 24 * 60 * 60 * 1000;

    const list = assets.filter((a) => {
      const matchesQ =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.assetTag.toLowerCase().includes(q) ||
        (a.serialNumber?.toLowerCase().includes(q) ?? false);
      const matchesCat =
        categoryFilter === "all" || a.categoryId === categoryFilter;
      const matchesLc =
        lifecycleFilter === "all" || a.lifecycleStatus === lifecycleFilter;
      const matchesDept =
        departmentFilter === "all" || a.department === departmentFilter;

      let matchesWarranty = true;
      if (warrantyFilter === "with_warranty") {
        matchesWarranty = a.hasWarranty;
      } else if (warrantyFilter === "expiring") {
        const end = a.warrantyEndDate
          ? new Date(a.warrantyEndDate).getTime()
          : 0;
        matchesWarranty = a.hasWarranty && end >= now && end <= in30Days;
      } else if (warrantyFilter === "no_ci") {
        matchesWarranty = !a.ciId;
      }

      return (
        matchesQ &&
        matchesCat &&
        matchesLc &&
        matchesDept &&
        matchesWarranty
      );
    });

    list.sort((a, b) => {
      if (sortBy === "name_asc") return a.name.localeCompare(b.name, "pt-BR");
      if (sortBy === "tag_asc")
        return a.assetTag.localeCompare(b.assetTag, "pt-BR");
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

    return list;
  }, [
    assets,
    search,
    categoryFilter,
    lifecycleFilter,
    departmentFilter,
    warrantyFilter,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  function handleExportCsv() {
    const csv = exportAssetsToCsv(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ativos-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#263445]">
            IT Asset Management (Ativos de TI)
          </h2>
          <p className="mt-0.5 text-xs text-[#8291A5]">
            Ciclo de vida patrimonial, garantias e integração CMDB de{" "}
            <strong className="text-[#263445]">{organizationName}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSuppliersOpen(true)}
          >
            <Building2 className="h-4 w-4" />
            Fornecedores ({suppliers.length})
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
          >
            <Download className="h-4 w-4" />
            Exportar CSV
          </Button>
          {canWrite && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setImportOpen(true)}
              >
                <Upload className="h-4 w-4" />
                Importar CSV
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingAsset(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Novo ativo
              </Button>
            </>
          )}
        </div>
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.variant} message={feedback.message} />
      )}

      <AssetsDashboard metrics={metrics} />

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Pesquisar por nome, patrimônio ou série..."
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-3 text-sm focus:border-[#2196F3] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-2.5 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
              >
                <option value="all">Todas categorias</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={lifecycleFilter}
                onChange={(e) => {
                  setLifecycleFilter(
                    e.target.value as "all" | AssetLifecycleStatus
                  );
                  setPage(1);
                }}
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-2.5 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
              >
                <option value="all">Todos estados</option>
                {ASSET_LIFECYCLE_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {ASSET_LIFECYCLE_META[s].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={departmentFilter}
                onChange={(e) => {
                  setDepartmentFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-2.5 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
              >
                <option value="all">Todos deptos.</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 flex gap-2">
              <select
                value={warrantyFilter}
                onChange={(e) => {
                  setWarrantyFilter(
                    e.target.value as
                      | "all"
                      | "with_warranty"
                      | "expiring"
                      | "no_ci"
                  );
                  setPage(1);
                }}
                className="h-9 flex-1 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-2.5 text-xs focus:border-[#2196F3] focus:bg-white focus:outline-none"
              >
                <option value="all">Garantia / CI: Todos</option>
                <option value="with_warranty">Com garantia</option>
                <option value="expiring">Garantia vence (30d)</option>
                <option value="no_ci">Sem CI vinculado</option>
              </select>
              <Button
                variant="outline"
                size="sm"
                title={`Ordenação: ${sortBy}`}
                onClick={() =>
                  setSortBy((s) =>
                    s === "updated_desc"
                      ? "name_asc"
                      : s === "name_asc"
                        ? "tag_asc"
                        : "updated_desc"
                  )
                }
              >
                A-Z
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      {paginated.length === 0 ? (
        <EmptyState
          title="Nenhum ativo encontrado"
          description={
            assets.length === 0
              ? "Cadastre o primeiro ativo de TI da organização para iniciar o controle do ciclo de vida."
              : "Ajuste os filtros de busca para localizar os ativos desejados."
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E3EAF2] bg-[#F5F9FF] text-xs font-semibold uppercase tracking-wider text-[#8291A5]">
                <tr>
                  <th className="px-5 py-3.5">Ativo / Patrimônio</th>
                  <th className="px-5 py-3.5">Categoria</th>
                  <th className="px-5 py-3.5">Ciclo de Vida</th>
                  <th className="px-5 py-3.5">Responsável / Depto.</th>
                  <th className="px-5 py-3.5">CI Vinculado</th>
                  <th className="px-5 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAF2] bg-white">
                {paginated.map((asset) => {
                  const lcMeta = ASSET_LIFECYCLE_META[asset.lifecycleStatus];
                  return (
                    <tr key={asset.id} className="hover:bg-[#F5F9FF]/60">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
                            <HardDrive className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/assets/${asset.id}`}
                              className="font-semibold text-[#263445] hover:text-[#2196F3] hover:underline"
                            >
                              {asset.name}
                            </Link>
                            <p className="font-mono text-xs text-[#8291A5]">
                              {asset.assetTag}
                              {asset.serialNumber
                                ? ` • SN: ${asset.serialNumber}`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs text-[#263445]">
                        {asset.categoryName}
                      </td>
                      <td className="px-5 py-4">
                        <Badge variant={lcMeta.variant}>{lcMeta.label}</Badge>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p className="font-medium text-[#263445]">
                          {asset.assignedUserName || "Não atribuído"}
                        </p>
                        <p className="text-[#8291A5]">
                          {asset.department || "Sem departamento"}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        {asset.ciId && asset.ciCode ? (
                          <Link
                            href={`/cmdb/${asset.ciId}`}
                            className="inline-flex items-center gap-1 font-mono font-semibold text-[#1976D2] hover:underline"
                          >
                            <Database className="h-3.5 w-3.5" />
                            {asset.ciCode}
                          </Link>
                        ) : (
                          <span className="text-[#8291A5]">Sem vínculo</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <Link href={`/assets/${asset.id}`}>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Ver detalhes"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          {canWrite && (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Editar ativo"
                              onClick={() => {
                                setEditingAsset(asset);
                                setFormOpen(true);
                              }}
                            >
                              <Edit3 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#E3EAF2] px-5 py-3 text-xs text-[#8291A5]">
              <span>
                Mostrando {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filtered.length)} de{" "}
                {filtered.length}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Próxima
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {formOpen && (
        <AssetFormModal
          key={editingAsset?.id ?? "new"}
          open={formOpen}
          editingAsset={editingAsset}
          categories={categories}
          suppliers={suppliers}
          owners={owners}
          unlinkedCis={unlinkedCis}
          canCreateCi={canCreateCi}
          onClose={() => setFormOpen(false)}
          onSaved={(msg) => {
            setFormOpen(false);
            setFeedback({ variant: "success", message: msg });
          }}
        />
      )}

      <SuppliersModal
        open={suppliersOpen}
        suppliers={suppliers}
        canWrite={canWrite}
        onClose={() => setSuppliersOpen(false)}
      />

      <CsvImportModal
        open={importOpen}
        existingTags={existingTags}
        onClose={() => setImportOpen(false)}
        onImported={(msg) => {
          setImportOpen(false);
          setFeedback({ variant: "success", message: msg });
        }}
      />
    </div>
  );
}
