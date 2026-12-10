"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, Loader2, Upload, X } from "lucide-react";
import { parseAssetsCsv, ParsedCsvAssetRow } from "@/modules/assets/csv";
import { importAssetsCsvAction } from "@/modules/assets/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

interface CsvImportModalProps {
  open: boolean;
  existingTags: Set<string>;
  onClose: () => void;
  onImported: (msg: string) => void;
}

export function CsvImportModal({
  open,
  existingTags,
  onClose,
  onImported,
}: CsvImportModalProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [rows, setRows] = useState<ParsedCsvAssetRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const parsed = parseAssetsCsv(text);
      if (parsed.length === 0) {
        setError(
          "Arquivo CSV vazio ou cabeçalho inválido. Use colunas: Numero_Patrimonial,Nome,Categoria,Fabricante,Modelo,Numero_Serie,Departamento,Cidade,Valor_Aquisicao."
        );
        setRows([]);
        return;
      }
      setRows(parsed);
    };
    reader.readAsText(file, "utf-8");
  }

  const validRows = rows.filter(
    (r) => r.errors.length === 0 && !existingTags.has(r.assetTag)
  );

  function handleConfirmImport() {
    if (validRows.length === 0) return;
    startTransition(async () => {
      const res = await importAssetsCsvAction(
        validRows.map((r) => ({
          assetTag: r.assetTag,
          name: r.name,
          categorySlug: r.categorySlug,
          manufacturer: r.manufacturer,
          model: r.model,
          serialNumber: r.serialNumber,
          department: r.department,
          city: r.city,
          acquisitionValue: r.acquisitionValue,
        }))
      );

      if (!res.ok) {
        setError(res.error);
        return;
      }

      onImported(
        `Importação concluída: ${res.importedCount} ativo(s) gravado(s).`
      );
      setRows([]);
      router.refresh();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-[#2196F3]" />
            <h3 className="text-base font-bold text-[#263445]">
              Importação de Ativos via CSV
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#8291A5] hover:bg-[#F5F9FF] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs text-[#8291A5]">
          Cabeçalho esperado: <code className="font-mono">Numero_Patrimonial,Nome,Categoria,Fabricante,Modelo,Numero_Serie,Departamento,Cidade,Valor_Aquisicao</code>. Duplicidades não são sobrescritas.
        </p>

        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#64B5F6] bg-[#F5F9FF] p-4 text-xs font-semibold text-[#1976D2] hover:bg-[#E3F2FD]">
          <Upload className="h-4 w-4" />
          <span>Selecionar arquivo .csv</span>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {error && <FeedbackBanner variant="error" message={error} />}

        {rows.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span>
                Pré-visualização: <strong>{rows.length}</strong> linha(s) •{" "}
                <strong className="text-[#2E7D32]">{validRows.length}</strong>{" "}
                pronta(s) para importar
              </span>
            </div>

            <div className="max-h-64 overflow-auto rounded-xl border border-[#E3EAF2]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E3EAF2] bg-[#F5F9FF] text-[#8291A5]">
                  <tr>
                    <th className="px-3 py-2">Linha</th>
                    <th className="px-3 py-2">Patrimônio</th>
                    <th className="px-3 py-2">Nome</th>
                    <th className="px-3 py-2">Validação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3EAF2]">
                  {rows.map((r) => {
                    const isDup = existingTags.has(r.assetTag);
                    return (
                      <tr key={r.lineNumber}>
                        <td className="px-3 py-2">{r.lineNumber}</td>
                        <td className="px-3 py-2 font-mono">{r.assetTag}</td>
                        <td className="px-3 py-2">{r.name}</td>
                        <td className="px-3 py-2">
                          {r.errors.length > 0 ? (
                            <Badge variant="danger">{r.errors.join(", ")}</Badge>
                          ) : isDup ? (
                            <Badge variant="warning">Duplicado (ignorado)</Badge>
                          ) : (
                            <Badge variant="success">Válido</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-[#E3EAF2] pt-3">
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            disabled={validRows.length === 0 || isPending}
            onClick={handleConfirmImport}
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Importando...
              </>
            ) : (
              `Confirmar importação (${validRows.length})`
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
