import { AssetListRow } from "./queries";
import { ASSET_LIFECYCLE_META } from "./constants";

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportAssetsToCsv(assets: AssetListRow[]): string {
  const headers = [
    "Numero_Patrimonial",
    "Nome",
    "Categoria",
    "Fabricante",
    "Modelo",
    "Numero_Serie",
    "Ciclo_Vida",
    "Departamento",
    "Responsavel",
    "Unidade",
    "Cidade",
    "Valor_Aquisicao",
    "Data_Aquisicao",
    "Fim_Garantia",
    "CI_Vinculado",
  ];

  const rows = assets.map((a) => [
    a.assetTag,
    a.name,
    a.categoryName,
    a.manufacturer,
    a.model,
    a.serialNumber,
    ASSET_LIFECYCLE_META[a.lifecycleStatus].label,
    a.department,
    a.assignedUserName,
    a.siteUnit,
    a.city,
    a.acquisitionValue,
    a.acquisitionDate,
    a.warrantyEndDate,
    a.ciCode,
  ]);

  return [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ].join("\r\n");
}

export interface ParsedCsvAssetRow {
  lineNumber: number;
  assetTag: string;
  name: string;
  categorySlug: string;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  department?: string;
  city?: string;
  acquisitionValue?: number;
  errors: string[];
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseAssetsCsv(csvText: string): ParsedCsvAssetRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return [];
  }

  const delimiter = lines[0].includes(";") ? ";" : ",";
  const headers = splitCsvLine(lines[0], delimiter).map((h) =>
    h.toLowerCase().replace(/\s+/g, "_")
  );

  const idx = (names: string[]) =>
    headers.findIndex((h) => names.includes(h));

  const tagIdx = idx(["numero_patrimonial", "asset_tag", "patrimonio"]);
  const nameIdx = idx(["nome", "name", "ativo"]);
  const catIdx = idx(["categoria", "category", "category_slug"]);
  const mfgIdx = idx(["fabricante", "manufacturer"]);
  const modelIdx = idx(["modelo", "model"]);
  const serialIdx = idx(["numero_serie", "serial_number", "serie"]);
  const deptIdx = idx(["departamento", "department"]);
  const cityIdx = idx(["cidade", "city"]);
  const valIdx = idx(["valor_aquisicao", "acquisition_value", "valor"]);

  const parsed: ParsedCsvAssetRow[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i], delimiter);
    const assetTag = (tagIdx >= 0 ? cols[tagIdx] : "")?.trim().toUpperCase() || "";
    const name = (nameIdx >= 0 ? cols[nameIdx] : "")?.trim() || "";
    const categorySlug =
      (catIdx >= 0 ? cols[catIdx] : "")?.trim().toLowerCase() ||
      "other_it_equipment";
    const rawVal = valIdx >= 0 ? cols[valIdx]?.replace(",", ".") : "";
    const numVal = rawVal ? Number(rawVal) : undefined;

    const errors: string[] = [];
    if (!assetTag) errors.push("Número patrimonial obrigatório");
    if (name.length < 2) errors.push("Nome inválido");
    if (rawVal && Number.isNaN(numVal)) errors.push("Valor de aquisição inválido");

    parsed.push({
      lineNumber: i + 1,
      assetTag,
      name,
      categorySlug,
      manufacturer: mfgIdx >= 0 ? cols[mfgIdx] : undefined,
      model: modelIdx >= 0 ? cols[modelIdx] : undefined,
      serialNumber: serialIdx >= 0 ? cols[serialIdx] : undefined,
      department: deptIdx >= 0 ? cols[deptIdx] : undefined,
      city: cityIdx >= 0 ? cols[cityIdx] : undefined,
      acquisitionValue: numVal,
      errors,
    });
  }

  return parsed;
}
