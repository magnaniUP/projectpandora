import {
  AssetLifecycleStatus,
  AssetMaintenanceStatus,
  AssetMaintenanceType,
  AssetMovementType,
  AssetPatrimonialStatus,
  AssetUsageStatus,
} from "@/types/database";

export const ASSET_LIFECYCLE_META: Record<
  AssetLifecycleStatus,
  { label: string; variant: "primary" | "success" | "warning" | "danger" | "neutral" }
> = {
  requested: { label: "Solicitado", variant: "neutral" },
  in_approval: { label: "Em aprovação", variant: "primary" },
  awaiting_purchase: { label: "Aguardando aquisição", variant: "primary" },
  purchased: { label: "Adquirido", variant: "primary" },
  received: { label: "Recebido", variant: "primary" },
  in_preparation: { label: "Em preparação", variant: "primary" },
  available: { label: "Disponível", variant: "success" },
  in_use: { label: "Em utilização", variant: "success" },
  in_maintenance: { label: "Em manutenção", variant: "warning" },
  in_stock: { label: "Em estoque", variant: "neutral" },
  in_transfer: { label: "Em transferência", variant: "primary" },
  returned: { label: "Devolvido", variant: "neutral" },
  awaiting_disposal: { label: "Aguardando descarte", variant: "warning" },
  disposed: { label: "Descartado", variant: "danger" },
  written_off: { label: "Baixado", variant: "danger" },
};

export const ASSET_LIFECYCLE_ORDER: AssetLifecycleStatus[] = [
  "requested",
  "in_approval",
  "awaiting_purchase",
  "purchased",
  "received",
  "in_preparation",
  "available",
  "in_use",
  "in_maintenance",
  "in_stock",
  "in_transfer",
  "returned",
  "awaiting_disposal",
  "disposed",
  "written_off",
];

export const ALLOWED_LIFECYCLE_TRANSITIONS: Record<
  AssetLifecycleStatus,
  AssetLifecycleStatus[]
> = {
  requested: ["in_approval", "awaiting_purchase", "written_off"],
  in_approval: ["awaiting_purchase", "purchased", "written_off"],
  awaiting_purchase: ["purchased", "written_off"],
  purchased: ["received", "written_off"],
  received: ["in_preparation", "in_stock", "available"],
  in_preparation: ["available", "in_stock", "in_use", "in_maintenance"],
  available: ["in_use", "in_stock", "in_maintenance", "in_transfer", "awaiting_disposal"],
  in_use: ["in_maintenance", "in_transfer", "returned", "available", "awaiting_disposal"],
  in_maintenance: ["available", "in_use", "in_stock", "awaiting_disposal"],
  in_stock: ["available", "in_preparation", "in_use", "in_transfer", "awaiting_disposal"],
  in_transfer: ["available", "in_use", "in_stock", "received"],
  returned: ["in_stock", "available", "in_maintenance", "awaiting_disposal"],
  awaiting_disposal: ["disposed", "written_off", "in_stock"],
  disposed: ["written_off"],
  written_off: [],
};

export function isValidLifecycleTransition(
  from: AssetLifecycleStatus,
  to: AssetLifecycleStatus
): boolean {
  if (from === to) return true;
  return ALLOWED_LIFECYCLE_TRANSITIONS[from].includes(to);
}

export const ASSET_PATRIMONIAL_STATUS_LABELS: Record<
  AssetPatrimonialStatus,
  string
> = {
  active: "Ativo",
  inactive: "Inativo",
  written_off: "Baixado",
  disposed: "Descartado",
};

export const ASSET_USAGE_STATUS_LABELS: Record<AssetUsageStatus, string> = {
  available: "Disponível",
  in_use: "Em uso",
  maintenance: "Manutenção",
  reserved: "Reservado",
  returned: "Devolvido",
  disposed: "Descartado",
};

export const ASSET_MOVEMENT_LABELS: Record<AssetMovementType, string> = {
  assignment: "Atribuição a usuário",
  user_transfer: "Transferência entre usuários",
  department_transfer: "Transferência de departamento",
  unit_transfer: "Transferência de unidade",
  location_change: "Alteração de localização",
  delivery: "Entrega",
  return: "Devolução",
  lifecycle_change: "Mudança de ciclo de vida",
};

export const ASSET_MAINTENANCE_TYPE_LABELS: Record<
  AssetMaintenanceType,
  string
> = {
  preventive: "Preventiva",
  corrective: "Corretiva",
};

export const ASSET_MAINTENANCE_STATUS_META: Record<
  AssetMaintenanceStatus,
  { label: string; variant: "primary" | "warning" | "success" | "neutral" }
> = {
  open: { label: "Aberta", variant: "primary" },
  in_progress: { label: "Em andamento", variant: "warning" },
  completed: { label: "Concluída", variant: "success" },
  cancelled: { label: "Cancelada", variant: "neutral" },
};
