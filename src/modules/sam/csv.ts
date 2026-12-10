import {
  LicenseAssignmentRow,
  ReconciliationEntry,
  SoftwareInstallationRow,
  SoftwareLicenseRow,
  SoftwareProductRow,
} from "./queries";
import {
  INSTALLATION_SOURCE_META,
  LICENSE_MODALITY_LABELS,
  LICENSE_STATUS_META,
  SOFTWARE_CATEGORY_LABELS,
} from "./constants";
import { SoftwareCategory } from "@/types/database";

function esc(val: string | number | boolean | null | undefined): string {
  const s = val === null || val === undefined ? "" : String(val);
  return s.includes(",") || s.includes('"') || s.includes("\n")
    ? `"${s.replace(/"/g, '""')}"`
    : s;
}

export function exportSamReportCsv(
  reportType:
    | "catalog"
    | "installations"
    | "licenses"
    | "assignments"
    | "reconciliation",
  data: {
    products: SoftwareProductRow[];
    installations: SoftwareInstallationRow[];
    licenses: SoftwareLicenseRow[];
    assignments: LicenseAssignmentRow[];
    reconciliation: ReconciliationEntry[];
  }
): string {
  if (reportType === "catalog") {
    const h = ["Nome_Comercial", "Produto", "Fabricante", "Categoria", "Versao", "Status"];
    const r = data.products.map((p) => [
      p.commercialName,
      p.productName,
      p.publisher,
      SOFTWARE_CATEGORY_LABELS[p.category],
      p.version,
      p.status,
    ]);
    return [h.map(esc).join(","), ...r.map((row) => row.map(esc).join(","))].join("\r\n");
  }

  if (reportType === "installations") {
    const h = ["Produto", "CI_Codigo", "CI_Nome", "Versao", "Ambiente", "Origem", "Status", "Licenca"];
    const r = data.installations.map((i) => [
      i.productName,
      i.ciCode,
      i.ciName,
      i.installedVersion,
      i.environment,
      INSTALLATION_SOURCE_META[i.source].label,
      i.status,
      i.licenseName || "Sem licença associada",
    ]);
    return [h.map(esc).join(","), ...r.map((row) => row.map(esc).join(","))].join("\r\n");
  }

  if (reportType === "licenses") {
    const h = ["Licenca", "Produto", "Modalidade", "Contratada", "Atribuida", "Disponivel", "Vencimento", "Status"];
    const r = data.licenses.map((l) => [
      l.licenseName,
      l.productName,
      LICENSE_MODALITY_LABELS[l.modality],
      l.contractedQty,
      l.assignedQty,
      l.availableQty,
      l.endDate,
      LICENSE_STATUS_META[l.status].label,
    ]);
    return [h.map(esc).join(","), ...r.map((row) => row.map(esc).join(","))].join("\r\n");
  }

  if (reportType === "assignments") {
    const h = ["Licenca", "Produto", "Tipo_Destinatario", "Destinatario", "Status", "Data"];
    const r = data.assignments.map((a) => [
      a.licenseName,
      a.productName,
      a.recipientType,
      a.recipientLabel,
      a.status,
      a.assignedAt,
    ]);
    return [h.map(esc).join(","), ...r.map((row) => row.map(esc).join(","))].join("\r\n");
  }

  const h = ["Produto", "Fabricante", "Direitos_Registrados", "Atribuidas", "Instalacoes_Ativas", "Sem_Licenca", "Situacao_Estimada"];
  const r = data.reconciliation.map((rec) => [
    rec.productName,
    rec.publisher,
    rec.totalRights,
    rec.assignedQty,
    rec.activeInstallations,
    rec.unlicensedInstallations,
    rec.note,
  ]);
  return [h.map(esc).join(","), ...r.map((row) => row.map(esc).join(","))].join("\r\n");
}

export interface ParsedSamProductCsvRow {
  lineNumber: number;
  commercialName: string;
  productName: string;
  publisher: string;
  category: SoftwareCategory;
  version?: string;
  internalCode?: string;
  errors: string[];
}

export function parseSamProductsCsv(text: string): ParsedSamProductCsvRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const delim = lines[0].includes(";") ? ";" : ",";
  const headers = lines[0].split(delim).map((h) => h.trim().toLowerCase());

  const idx = (keys: string[]) => headers.findIndex((h) => keys.includes(h));
  const cIdx = idx(["nome_comercial", "commercial_name", "nome"]);
  const pIdx = idx(["produto", "product_name"]);
  const pubIdx = idx(["fabricante", "publisher"]);
  const catIdx = idx(["categoria", "category"]);
  const verIdx = idx(["versao", "version"]);
  const codeIdx = idx(["codigo", "internal_code"]);

  const validCats = new Set(Object.keys(SOFTWARE_CATEGORY_LABELS));

  return lines.slice(1).map((line, i) => {
    const cols = line.split(delim).map((c) => c.trim());
    const commercialName = cIdx >= 0 ? cols[cIdx] || "" : "";
    const productName = pIdx >= 0 ? cols[pIdx] || commercialName : commercialName;
    const publisher = pubIdx >= 0 ? cols[pubIdx] || "" : "";
    const rawCat = catIdx >= 0 ? (cols[catIdx] || "corporate").toLowerCase() : "corporate";
    const category = (validCats.has(rawCat) ? rawCat : "other") as SoftwareCategory;

    const errors: string[] = [];
    if (commercialName.length < 2) errors.push("Nome comercial obrigatório");
    if (publisher.length < 2) errors.push("Fabricante obrigatório");

    return {
      lineNumber: i + 2,
      commercialName,
      productName,
      publisher,
      category,
      version: verIdx >= 0 ? cols[verIdx] : undefined,
      internalCode: codeIdx >= 0 ? cols[codeIdx] : undefined,
      errors,
    };
  });
}
