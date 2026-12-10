import {
  KnownErrorStatus,
  ProblemActionStatus,
  ProblemOrigin,
  ProblemStatus,
  ProblemType,
  RcaMethod,
  RootCauseStatus,
} from "@/types/database";

export const PROBLEM_STATUS_META: Record<
  ProblemStatus,
  { label: string; variant: "neutral" | "info" | "success" | "warning" | "danger" }
> = {
  new: { label: "Novo", variant: "info" },
  assessment: { label: "Em Avaliação", variant: "info" },
  investigation: { label: "Em Investigação", variant: "warning" },
  root_cause_identified: { label: "Causa-Raiz Identificada", variant: "info" },
  known_error: { label: "Erro Conhecido", variant: "warning" },
  workaround_available: { label: "Workaround Disponível", variant: "info" },
  resolution_in_progress: { label: "Resolução em Andamento", variant: "warning" },
  resolved: { label: "Resolvido", variant: "success" },
  closed: { label: "Encerrado", variant: "neutral" },
  cancelled: { label: "Cancelado", variant: "danger" },
};

export const PROBLEM_TRANSITIONS: Record<ProblemStatus, ProblemStatus[]> = {
  new: ["assessment", "investigation", "cancelled"],
  assessment: ["investigation", "cancelled"],
  investigation: [
    "root_cause_identified",
    "workaround_available",
    "resolution_in_progress",
    "cancelled",
  ],
  root_cause_identified: [
    "known_error",
    "workaround_available",
    "resolution_in_progress",
    "investigation",
  ],
  known_error: [
    "workaround_available",
    "resolution_in_progress",
    "investigation",
  ],
  workaround_available: [
    "known_error",
    "resolution_in_progress",
    "investigation",
    "resolved",
  ],
  resolution_in_progress: ["resolved", "investigation", "cancelled"],
  resolved: ["closed", "investigation"],
  closed: [],
  cancelled: [],
};

export const PROBLEM_TYPE_LABELS: Record<ProblemType, string> = {
  reactive: "Reativo (de incidentes)",
  proactive: "Proativo (preventivo)",
  recurring: "Recorrente (falhas repetidas)",
};

export const PROBLEM_ORIGIN_LABELS: Record<ProblemOrigin, string> = {
  incident: "Incidentes Relacionados",
  proactive_analysis: "Análise Proativa",
  monitoring: "Monitoramento",
  discovery: "Discovery",
  audit: "Auditoria",
  other: "Outros",
};

export const ROOT_CAUSE_STATUS_META: Record<
  RootCauseStatus,
  { label: string; variant: "neutral" | "warning" | "success" }
> = {
  unknown: { label: "Ainda desconhecida", variant: "neutral" },
  probable: { label: "Causa provável", variant: "warning" },
  confirmed: { label: "Causa-raiz confirmada", variant: "success" },
};

export const RCA_METHOD_LABELS: Record<RcaMethod, string> = {
  "5_whys": "5 Whys (5 Porquês)",
  ishikawa: "Diagrama de Ishikawa",
  timeline: "Análise de Linha do Tempo",
  related_events: "Análise de Eventos Relacionados",
};

export const ISHIKAWA_CATEGORIES = [
  "Pessoas",
  "Processos",
  "Tecnologia",
  "Infraestrutura",
  "Ambiente",
  "Fornecedores",
];

export const KNOWN_ERROR_STATUS_META: Record<
  KnownErrorStatus,
  { label: string; variant: "neutral" | "success" | "warning" }
> = {
  draft: { label: "Rascunho", variant: "warning" },
  published: { label: "Publicado (KEDB)", variant: "success" },
  inactive: { label: "Desativado", variant: "neutral" },
};

export const PROBLEM_ACTION_STATUS_META: Record<
  ProblemActionStatus,
  { label: string; variant: "neutral" | "info" | "success" | "warning" | "danger" }
> = {
  pending: { label: "Pendente", variant: "neutral" },
  in_progress: { label: "Em andamento", variant: "info" },
  completed: { label: "Concluída", variant: "success" },
  blocked: { label: "Bloqueada", variant: "warning" },
  cancelled: { label: "Cancelada", variant: "danger" },
};
