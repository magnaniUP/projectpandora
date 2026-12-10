"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ExternalLink,
  FolderPlus,
  LayoutGrid,
  Layers,
  List,
  Plus,
  Search,
} from "lucide-react";
import {
  ServiceCatalogMetrics,
  ServiceCatalogRow,
  ServiceCategoryRow,
} from "@/modules/services/queries";
import {
  SERVICE_SCOPE_LABELS,
  SERVICE_STATUS_META,
} from "@/modules/services/constants";
import { toggleServiceCategoryAction } from "@/modules/services/actions";
import { CiOwnerOption, ConfigurationItemListRow } from "@/modules/cmdb/queries";
import { ServiceDashboard } from "./service-dashboard";
import { NewServiceModal, ServiceCategoryModal } from "./service-modals";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

export function ServicesManager({
  services,
  categories,
  metrics,
  cis,
  owners,
  canWrite,
  canManageCategories,
}: {
  services: ServiceCatalogRow[];
  categories: ServiceCategoryRow[];
  metrics: ServiceCatalogMetrics;
  cis: ConfigurationItemListRow[];
  owners: CiOwnerOption[];
  canWrite: boolean;
  canManageCategories: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"catalog" | "admin" | "categories">("catalog");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [openModal, setOpenModal] = useState<null | "service" | "category">(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const q = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    return services.filter((s) => {
      if (tab === "catalog" && !canWrite && s.status !== "published") return false;
      if (categoryFilter !== "all" && s.categoryName !== categoryFilter) {
        return false;
      }
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.serviceCode.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.shortDescription.toLowerCase().includes(q) ||
        s.targetAudience.toLowerCase().includes(q)
      );
    });
  }, [services, tab, canWrite, categoryFilter, statusFilter, q]);

  function handleToggleCategory(cat: ServiceCategoryRow) {
    startTransition(async () => {
      const res = await toggleServiceCategoryAction(cat.id, !cat.isActive);
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E3EAF2] bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E3F2FD] px-3 py-1 text-xs font-semibold text-[#1976D2]">
            <Layers className="h-3.5 w-3.5" />
            IT Service Catalog Management
          </div>
          <h1 className="mt-2 text-xl font-bold text-[#263445]">
            Catálogo de Serviços de TI
          </h1>
          <p className="mt-1 text-sm text-[#607286]">
            Serviços publicados, ofertas de atendimento, integração com CMDB, SLA e módulos ITSM.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageCategories && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOpenModal("category")}
            >
              <FolderPlus className="h-4 w-4" />
              Categoria
            </Button>
          )}
          {canWrite && (
            <Button size="sm" onClick={() => setOpenModal("service")}>
              <Plus className="h-4 w-4" />
              Novo Serviço
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.type} message={feedback.message} />
      )}

      <ServiceDashboard metrics={metrics} />

      <Card className="overflow-hidden border-[#E3EAF2] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E3EAF2] bg-[#F5F9FF] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTab("catalog")}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                  tab === "catalog"
                    ? "bg-[#2196F3] text-white"
                    : "bg-white text-[#607286] hover:bg-[#E3F2FD]"
                }`}
              >
                Catálogo ({services.length})
              </button>
              {canWrite && (
                <button
                  type="button"
                  onClick={() => setTab("admin")}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                    tab === "admin"
                      ? "bg-[#2196F3] text-white"
                      : "bg-white text-[#607286] hover:bg-[#E3F2FD]"
                  }`}
                >
                  Administração & Pendências
                </button>
              )}
              {canManageCategories && (
                <button
                  type="button"
                  onClick={() => setTab("categories")}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                    tab === "categories"
                      ? "bg-[#2196F3] text-white"
                      : "bg-white text-[#607286] hover:bg-[#E3F2FD]"
                  }`}
                >
                  Categorias ({categories.length})
                </button>
              )}
            </div>

            {tab === "catalog" && (
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={`rounded-lg p-1.5 ${
                    viewMode === "cards"
                      ? "bg-[#2196F3] text-white"
                      : "bg-white text-[#607286]"
                  }`}
                  title="Visualização em cards"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`rounded-lg p-1.5 ${
                    viewMode === "table"
                      ? "bg-[#2196F3] text-white"
                      : "bg-white text-[#607286]"
                  }`}
                  title="Visualização em tabela"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {tab !== "categories" && (
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8CA0]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar serviço, descrição, público..."
                  className="w-full rounded-xl border border-[#DCE5F0] bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#2196F3]"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
                >
                  <option value="all">Todas categorias</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {canWrite && (
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs"
                  >
                    <option value="all">Todos os status</option>
                    {Object.entries(SERVICE_STATUS_META).map(([k, m]) => (
                      <option key={k} value={k}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="p-4">
          {tab === "catalog" && viewMode === "cards" && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filtered.length === 0 ? (
                <p className="col-span-full py-8 text-center text-sm text-[#7A8CA0]">
                  Nenhum serviço disponível com os filtros selecionados.
                </p>
              ) : (
                filtered.map((s) => {
                  const st = SERVICE_STATUS_META[s.status];
                  return (
                    <Link
                      key={s.id}
                      href={`/services/${s.id}`}
                      className="flex flex-col justify-between rounded-2xl border border-[#E3EAF2] bg-[#F5F9FF] p-4 hover:border-[#2196F3] transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#1976D2]">
                            {s.serviceCode} · {s.categoryName}
                          </span>
                          <Badge variant={st.variant}>{st.label}</Badge>
                        </div>
                        <h3 className="text-base font-bold text-[#263445]">
                          {s.name}
                        </h3>
                        <p className="text-xs text-[#435366] line-clamp-2">
                          {s.shortDescription}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-[#E3EAF2] pt-2.5 text-[11px] text-[#607286]">
                        <span>
                          {SERVICE_SCOPE_LABELS[s.serviceScope]} ·{" "}
                          {s.offeringsCount} oferta(s)
                        </span>
                        <span className="font-semibold text-[#1976D2]">
                          Ver detalhes →
                        </span>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          )}

          {(tab === "admin" || (tab === "catalog" && viewMode === "table")) && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E3EAF2] text-xs font-semibold uppercase text-[#607286]">
                    <th className="py-2.5 pr-4">Serviço</th>
                    <th className="py-2.5 pr-4">Categoria / Escopo</th>
                    <th className="py-2.5 pr-4">Responsável / Equipe</th>
                    <th className="py-2.5 pr-4">Ofertas</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F8]">
                  {filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-sm text-[#7A8CA0]"
                      >
                        Nenhum serviço encontrado.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((s) => {
                      const st = SERVICE_STATUS_META[s.status];
                      return (
                        <tr key={s.id} className="hover:bg-[#F5F9FF]/60">
                          <td className="py-3 pr-4">
                            <Link
                              href={`/services/${s.id}`}
                              className="font-semibold text-[#1976D2] hover:underline"
                            >
                              {s.serviceCode}
                            </Link>
                            <div className="font-medium text-[#263445]">
                              {s.name}
                            </div>
                            {s.missingEssentialInfo && (
                              <div className="inline-flex items-center gap-1 text-[11px] text-amber-700">
                                <AlertCircle className="h-3 w-3" />
                                Faltam dados essenciais (dono/equipe/canal)
                              </div>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#435366]">
                            <div>{s.categoryName}</div>
                            <div className="text-[#7A8CA0]">
                              {SERVICE_SCOPE_LABELS[s.serviceScope]}
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#435366]">
                            <div>{s.serviceOwnerName ?? "Sem responsável"}</div>
                            <div className="text-[#7A8CA0]">
                              {s.supportTeam ?? "Sem equipe"}
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-xs font-semibold text-[#1976D2]">
                            {s.offeringsCount}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant={st.variant}>{st.label}</Badge>
                          </td>
                          <td className="py-3 text-right">
                            <Link href={`/services/${s.id}`}>
                              <Button size="sm" variant="ghost">
                                <ExternalLink className="h-3.5 w-3.5" />
                                Abrir
                              </Button>
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === "categories" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#263445]">{c.name}</div>
                    <div className="text-[#7A8CA0]">
                      {c.organizationId ? "Personalizada" : "Padrão do sistema"}
                    </div>
                  </div>
                  {c.organizationId && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={isPending}
                      onClick={() => handleToggleCategory(c)}
                    >
                      {c.isActive ? "Desativar" : "Ativar"}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      <NewServiceModal
        open={openModal === "service"}
        categories={categories}
        cis={cis}
        owners={owners}
        onClose={() => setOpenModal(null)}
        onSaved={(msg) => {
          setOpenModal(null);
          setFeedback({ type: "success", message: msg });
          router.refresh();
        }}
      />

      <ServiceCategoryModal
        open={openModal === "category"}
        onClose={() => setOpenModal(null)}
        onSaved={(msg) => {
          setOpenModal(null);
          setFeedback({ type: "success", message: msg });
          router.refresh();
        }}
      />
    </div>
  );
}
