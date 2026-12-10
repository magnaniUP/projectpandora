"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Search,
} from "lucide-react";
import { CiTypeOption } from "@/modules/cmdb/queries";
import {
  CiSearchResultItem,
  createCiRelationshipsBatchAction,
  searchConfigurationItemsAction,
} from "@/modules/cmdb/actions";
import {
  CI_OPERATIONAL_STATUS_META,
  CI_RELATIONSHIP_LABELS,
  SELECTABLE_RELATIONSHIP_TYPES,
} from "@/modules/cmdb/constants";
import { CiRelationshipType } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

interface CiSearchPickerProps {
  sourceCiId: string;
  ciTypes: CiTypeOption[];
  onAdded: () => void;
}

export function CiSearchPicker({
  sourceCiId,
  ciTypes,
  onAdded,
}: CiSearchPickerProps) {
  const [isSearching, startSearch] = useTransition();
  const [isSaving, startSaving] = useTransition();

  const [query, setQuery] = useState("");
  const [ciTypeId, setCiTypeId] = useState("all");
  const [page, setPage] = useState(1);
  const [results, setResults] = useState<CiSearchResultItem[]>([]);
  const [total, setTotal] = useState(0);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [relationshipType, setRelationshipType] =
    useState<CiRelationshipType>("depends_on");
  const [description, setDescription] = useState("");
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const runSearch = useCallback(
    (nextQuery: string, nextTypeId: string, nextPage: number) => {
      startSearch(async () => {
        const res = await searchConfigurationItemsAction({
          query: nextQuery,
          ciTypeId: nextTypeId,
          excludeId: sourceCiId,
          page: nextPage,
          pageSize,
        });
        if (res.ok) {
          setResults(res.items);
          setTotal(res.total);
        }
      });
    },
    [sourceCiId]
  );

  useEffect(() => {
    runSearch(query, ciTypeId, page);
  }, [query, ciTypeId, page, runSearch]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleAddRelationships() {
    setFeedback(null);
    if (selectedIds.length === 0) {
      setFeedback({
        variant: "error",
        message: "Selecione ao menos um Configuration Item para vincular.",
      });
      return;
    }

    startSaving(async () => {
      const res = await createCiRelationshipsBatchAction({
        sourceCiId,
        targetCiIds: selectedIds,
        relationshipType,
        description,
      });

      if (!res.ok) {
        setFeedback({ variant: "error", message: res.error });
        return;
      }

      setSelectedIds([]);
      setDescription("");
      setFeedback({
        variant: "success",
        message: "Relacionamento(s) adicionado(s) com sucesso.",
      });
      onAdded();
    });
  }

  return (
    <div className="space-y-4 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF]/70 p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="relative sm:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar CI por nome ou código..."
            className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-white pl-9 pr-3 text-xs text-[#263445] focus:border-[#2196F3] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-4">
          <select
            value={ciTypeId}
            onChange={(e) => {
              setCiTypeId(e.target.value);
              setPage(1);
            }}
            aria-label="Filtrar por tipo de CI"
            className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-white px-3 text-xs text-[#263445] focus:border-[#2196F3] focus:outline-none"
          >
            <option value="all">Todos os tipos</option>
            {ciTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.category})
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={relationshipType}
            onChange={(e) =>
              setRelationshipType(e.target.value as CiRelationshipType)
            }
            aria-label="Tipo de relacionamento"
            className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-white px-3 text-xs font-medium text-[#263445] focus:border-[#2196F3] focus:outline-none"
          >
            {SELECTABLE_RELATIONSHIP_TYPES.map((type) => (
              <option key={type} value={type}>
                {CI_RELATIONSHIP_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.variant} message={feedback.message} />
      )}

      {/* Incremental paginated results */}
      <div className="rounded-xl border border-[#E3EAF2] bg-white divide-y divide-[#E3EAF2]">
        {isSearching && results.length === 0 ? (
          <div className="flex items-center justify-center gap-2 p-6 text-xs text-[#8291A5]">
            <Loader2 className="h-4 w-4 animate-spin text-[#2196F3]" />
            Buscando Configuration Items...
          </div>
        ) : results.length === 0 ? (
          <div className="p-5 text-center text-xs text-[#8291A5]">
            Nenhum CI compatível encontrado na organização ativa.
          </div>
        ) : (
          results.map((item) => {
            const selected = selectedIds.includes(item.id);
            const opMeta = CI_OPERATIONAL_STATUS_META[item.operationalStatus];

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleSelect(item.id)}
                className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                  selected ? "bg-[#E3F2FD]/70" : "hover:bg-[#F5F9FF]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-white ${
                      selected
                        ? "border-[#2196F3] bg-[#2196F3]"
                        : "border-[#CBD8E6] bg-white"
                    }`}
                  >
                    {selected && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#263445]">
                      {item.name}
                    </p>
                    <p className="truncate text-[11px] text-[#8291A5]">
                      <span className="font-mono">{item.code}</span> •{" "}
                      {item.ciTypeName} ({item.ciCategory})
                    </p>
                  </div>
                </div>
                <Badge variant={opMeta.variant}>{opMeta.label}</Badge>
              </button>
            );
          })
        )}
      </div>

      {/* Pagination + Action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs text-[#8291A5]">
          <span>
            Página {page} de {totalPages} ({total} itens)
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || isSearching}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || isSearching}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="flex flex-1 items-center gap-2 sm:max-w-md">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descrição/observação do vínculo (opcional)"
            className="h-9 flex-1 rounded-xl border border-[#E3EAF2] bg-white px-3 text-xs text-[#263445] focus:border-[#2196F3] focus:outline-none"
          />
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={selectedIds.length === 0 || isSaving}
            onClick={handleAddRelationships}
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            Vincular ({selectedIds.length})
          </Button>
        </div>
      </div>
    </div>
  );
}
