import { ReportSourceModule, ReportVisualization } from "@/types/database";

export type ReportPeriodPreset =
  | "all"
  | "today"
  | "7d"
  | "30d"
  | "90d"
  | "this_month"
  | "last_month"
  | "this_year"
  | "custom";

export const PERIOD_PRESET_LABELS: Record<ReportPeriodPreset, string> = {
  all: "Todo o período",
  today: "Hoje",
  "7d": "Últimos 7 dias",
  "30d": "Últimos 30 dias",
  "90d": "Últimos 90 dias",
  this_month: "Este mês",
  last_month: "Mês anterior",
  this_year: "Este ano",
  custom: "Intervalo personalizado",
};

export const MODULE_CATALOG_META: Record<
  ReportSourceModule,
  {
    label: string;
    permission: string;
    allowedFields: Array<{ key: string; label: string }>;
  }
> = {
  cmdb: {
    label: "CMDB (Configuration Items)",
    permission: "cmdb:read",
    allowedFields: [
      { key: "code", label: "Código" },
      { key: "name", label: "Nome" },
      { key: "typeName", label: "Tipo" },
      { key: "category", label: "Categoria" },
      { key: "operationalStatus", label: "Status Operacional" },
      { key: "environment", label: "Ambiente" },
      { key: "location", label: "Localização" },
    ],
  },
  assets: {
    label: "IT Asset Management (Ativos)",
    permission: "assets:read",
    allowedFields: [
      { key: "assetTag", label: "Patrimônio" },
      { key: "name", label: "Nome" },
      { key: "categoryName", label: "Categoria" },
      { key: "lifecycleStatus", label: "Ciclo de Vida" },
      { key: "department", label: "Departamento" },
      { key: "acquisitionValue", label: "Valor Aquisição" },
      { key: "warrantyEndDate", label: "Fim Garantia" },
    ],
  },
  sam: {
    label: "Software Asset Management (SAM)",
    permission: "sam:read",
    allowedFields: [
      { key: "commercialName", label: "Software" },
      { key: "publisher", label: "Fabricante" },
      { key: "category", label: "Categoria" },
      { key: "version", label: "Versão" },
      { key: "status", label: "Status" },
    ],
  },
  discovery: {
    label: "Discovery & Inventory Automation",
    permission: "discovery:read",
    allowedFields: [
      { key: "jobCode", label: "Tarefa" },
      { key: "title", label: "Título" },
      { key: "method", label: "Método" },
      { key: "status", label: "Status" },
      { key: "totalFound", label: "Encontrados" },
      { key: "newCount", label: "Novos" },
    ],
  },
  incidents: {
    label: "Incident Management",
    permission: "incidents:read",
    allowedFields: [
      { key: "incidentNumber", label: "Número" },
      { key: "title", label: "Título" },
      { key: "categoryName", label: "Categoria" },
      { key: "priority", label: "Prioridade" },
      { key: "status", label: "Status" },
      { key: "liveSlaStatus", label: "SLA" },
      { key: "assignedUserName", label: "Técnico" },
      { key: "assignedGroup", label: "Grupo" },
    ],
  },
  problems: {
    label: "Problem Management",
    permission: "problems:read",
    allowedFields: [
      { key: "problemNumber", label: "Número" },
      { key: "title", label: "Título" },
      { key: "categoryName", label: "Categoria" },
      { key: "priority", label: "Prioridade" },
      { key: "status", label: "Status" },
      { key: "relatedIncidentsCount", label: "Incidentes" },
    ],
  },
  changes: {
    label: "Change Management",
    permission: "changes:read",
    allowedFields: [
      { key: "changeNumber", label: "Número" },
      { key: "title", label: "Título" },
      { key: "changeType", label: "Tipo" },
      { key: "priority", label: "Prioridade" },
      { key: "riskLevel", label: "Risco" },
      { key: "status", label: "Status" },
      { key: "affectedService", label: "Serviço" },
    ],
  },
  knowledge: {
    label: "Knowledge Management",
    permission: "knowledge:read",
    allowedFields: [
      { key: "articleNumber", label: "Número" },
      { key: "title", label: "Título" },
      { key: "categoryName", label: "Categoria" },
      { key: "articleType", label: "Tipo" },
      { key: "effectiveStatus", label: "Status" },
      { key: "viewsCount", label: "Visualizações" },
      { key: "helpfulCount", label: "Úteis" },
    ],
  },
};

export const VISUALIZATION_LABELS: Record<ReportVisualization, string> = {
  table: "Tabela Detalhada",
  kpi: "Indicadores (KPIs)",
  bar: "Gráfico de Barras",
  line: "Gráfico de Linhas / Tendência",
  pie: "Distribuição (Pizza)",
};
