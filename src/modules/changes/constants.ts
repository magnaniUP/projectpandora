import {
  ChangeApprovalDecision,
  ChangeApproverRole,
  ChangePirOutcome,
  ChangeRiskLevel,
  ChangeStatus,
  ChangeTaskStatus,
  ChangeType,
} from "@/types/database";

export const CHANGE_TYPE_META: Record<
  ChangeType,
  { label: string; variant: "info" | "warning" | "danger" }
> = {
  standard: { label: "Padrão (Standard)", variant: "info" },
  normal: { label: "Normal", variant: "warning" },
  emergency: { label: "Emergencial", variant: "danger" },
};

export const CHANGE_RISK_META: Record<
  ChangeRiskLevel,
  { label: string; variant: "success" | "info" | "warning" | "danger" }
> = {
  low: { label: "Baixo", variant: "success" },
  medium: { label: "Médio", variant: "info" },
  high: { label: "Alto", variant: "warning" },
  critical: { label: "Crítico", variant: "danger" },
};

export const CHANGE_STATUS_META: Record<
  ChangeStatus,
  { label: string; variant: "neutral" | "info" | "success" | "warning" | "danger" }
> = {
  draft: { label: "Rascunho", variant: "neutral" },
  submitted: { label: "Submetida", variant: "info" },
  assessment: { label: "Em Avaliação", variant: "info" },
  awaiting_approval: { label: "Aguardando Aprovação", variant: "warning" },
  approved: { label: "Aprovada", variant: "success" },
  scheduled: { label: "Agendada", variant: "info" },
  in_progress: { label: "Em Execução", variant: "warning" },
  on_hold: { label: "Em Espera", variant: "neutral" },
  implemented: { label: "Implementada", variant: "info" },
  under_review: { label: "Em Revisão (PIR)", variant: "warning" },
  completed: { label: "Concluída", variant: "success" },
  rejected: { label: "Rejeitada", variant: "danger" },
  cancelled: { label: "Cancelada", variant: "neutral" },
  failed: { label: "Falhou", variant: "danger" },
};

export const CHANGE_TRANSITIONS: Record<ChangeStatus, ChangeStatus[]> = {
  draft: ["submitted", "cancelled"],
  submitted: ["assessment", "cancelled"],
  assessment: ["awaiting_approval", "cancelled"],
  awaiting_approval: ["approved", "rejected", "assessment", "cancelled"],
  approved: ["scheduled", "in_progress", "cancelled"],
  scheduled: ["in_progress", "on_hold", "cancelled"],
  in_progress: ["implemented", "on_hold", "failed"],
  on_hold: ["in_progress", "scheduled", "cancelled"],
  implemented: ["under_review"],
  under_review: ["completed", "failed"],
  completed: [],
  rejected: ["draft"],
  cancelled: [],
  failed: ["under_review", "draft"],
};

export const APPROVER_ROLE_LABELS: Record<ChangeApproverRole, string> = {
  manager: "Gestor Responsável",
  technical_owner: "Responsável Técnico",
  service_owner: "Responsável pelo Serviço",
  security: "Segurança da Informação",
  change_manager: "Change Manager",
  cab: "CAB — Change Advisory Board",
};

export const APPROVAL_DECISION_META: Record<
  ChangeApprovalDecision,
  { label: string; variant: "warning" | "success" | "danger" | "info" }
> = {
  pending: { label: "Pendente", variant: "warning" },
  approved: { label: "Aprovada", variant: "success" },
  rejected: { label: "Rejeitada", variant: "danger" },
  changes_requested: { label: "Ajustes Solicitados", variant: "info" },
};

export const CHANGE_TASK_STATUS_META: Record<
  ChangeTaskStatus,
  { label: string; variant: "neutral" | "info" | "success" | "warning" | "danger" }
> = {
  pending: { label: "Pendente", variant: "neutral" },
  in_progress: { label: "Em andamento", variant: "info" },
  completed: { label: "Concluída", variant: "success" },
  blocked: { label: "Bloqueada", variant: "warning" },
  cancelled: { label: "Cancelada", variant: "danger" },
};

export const PIR_OUTCOME_LABELS: Record<ChangePirOutcome, string> = {
  successful: "Bem-sucedida",
  successful_with_issues: "Bem-sucedida com ressalvas",
  failed: "Falhou",
  rolled_back: "Revertida (Rollback)",
};
