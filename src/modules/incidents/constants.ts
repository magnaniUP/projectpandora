import {
  IncidentChannel,
  IncidentImpact,
  IncidentOrigin,
  IncidentPriority,
  IncidentSlaStatus,
  IncidentStatus,
  IncidentType,
  IncidentUrgency,
} from "@/types/database";

export const INCIDENT_STATUS_META: Record<
  IncidentStatus,
  { label: string; variant: "neutral" | "info" | "success" | "warning" | "danger" }
> = {
  new: { label: "Novo", variant: "info" },
  open: { label: "Aberto", variant: "info" },
  assigned: { label: "Atribuído", variant: "info" },
  in_progress: { label: "Em andamento", variant: "warning" },
  pending: { label: "Pendente", variant: "warning" },
  on_hold: { label: "Em espera", variant: "neutral" },
  resolved: { label: "Resolvido", variant: "success" },
  closed: { label: "Encerrado", variant: "neutral" },
  cancelled: { label: "Cancelado", variant: "danger" },
};

export const INCIDENT_TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  new: ["open", "assigned", "in_progress", "cancelled"],
  open: ["assigned", "in_progress", "pending", "on_hold", "resolved", "cancelled"],
  assigned: ["in_progress", "pending", "on_hold", "resolved", "cancelled"],
  in_progress: ["pending", "on_hold", "resolved", "cancelled"],
  pending: ["in_progress", "on_hold", "resolved", "cancelled"],
  on_hold: ["in_progress", "pending", "resolved", "cancelled"],
  resolved: ["closed", "in_progress"],
  closed: [],
  cancelled: [],
};

export const INCIDENT_PRIORITY_META: Record<
  IncidentPriority,
  { label: string; shortLabel: string; variant: "danger" | "warning" | "info" | "neutral" }
> = {
  P1: { label: "P1 — Crítica", shortLabel: "P1 Crítica", variant: "danger" },
  P2: { label: "P2 — Alta", shortLabel: "P2 Alta", variant: "warning" },
  P3: { label: "P3 — Média", shortLabel: "P3 Média", variant: "info" },
  P4: { label: "P4 — Baixa", shortLabel: "P4 Baixa", variant: "neutral" },
};

export const IMPACT_LABELS: Record<IncidentImpact, string> = {
  high: "Alto",
  medium: "Médio",
  low: "Baixo",
};

export const URGENCY_LABELS: Record<IncidentUrgency, string> = {
  high: "Alta",
  medium: "Média",
  low: "Baixa",
};

export const CHANNEL_LABELS: Record<IncidentChannel, string> = {
  portal: "Portal Web",
  email: "E-mail",
  phone: "Telefone",
  chat: "Chat / Mensageria",
  monitoring: "Monitoramento",
  internal: "Registro Interno",
};

export const ORIGIN_LABELS: Record<IncidentOrigin, string> = {
  user: "Usuário Final",
  monitoring: "Monitoramento",
  discovery: "Discovery",
  support: "Equipe de Suporte",
  security: "Segurança",
  other: "Outros",
};

export const INCIDENT_TYPE_LABELS: Record<IncidentType, string> = {
  failure: "Falha",
  degradation: "Degradação",
  interruption: "Indisponibilidade",
  access_issue: "Problema de Acesso",
  security_alert: "Alerta de Segurança",
  other: "Outro",
};

export const SLA_STATUS_META: Record<
  IncidentSlaStatus,
  { label: string; variant: "success" | "warning" | "danger" | "neutral" | "info" }
> = {
  within_sla: { label: "Dentro do SLA", variant: "success" },
  at_risk: { label: "Em risco", variant: "warning" },
  breached: { label: "Violado", variant: "danger" },
  paused: { label: "Pausado", variant: "neutral" },
  completed: { label: "Cumprido", variant: "info" },
};

export const SUPPORT_GROUPS = [
  "Service Desk N1",
  "Suporte N2 — Infraestrutura",
  "Suporte N2 — Sistemas",
  "Redes & Conectividade",
  "Banco de Dados",
  "Segurança da Informação",
  "Cloud & DevOps",
];
