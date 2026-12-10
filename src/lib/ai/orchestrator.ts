/**
 * Contratos preparatórios para o Orquestrador do Enterprise AI Assistant (Etapa 17.1+).
 *
 * REGRAS DA ETAPA 17:
 * - Apenas abstrações e políticas de confirmação obrigatória.
 * - Nenhuma execução automática ou SQL arbitrário permitido nesta etapa.
 */

export type AiToolRiskLevel = "read_only" | "mutation_requires_confirmation" | "critical_requires_approval";

export interface AiToolContract {
  name: string;
  module: string;
  description: string;
  riskLevel: AiToolRiskLevel;
  requiredPermission: string;
  requiresExplicitConfirmation: boolean;
}

export interface AiPendingConfirmation {
  confirmationId: string;
  organizationId: string;
  userId: string;
  toolName: string;
  operationSummary: string;
  exactPayloadHash: string;
  expiresAt: string;
  confirmedAt: string | null;
}

export interface AiOrchestratorPlan {
  requestId: string;
  organizationId: string;
  userId: string;
  intent: string;
  selectedTools: AiToolContract[];
  pendingConfirmations: AiPendingConfirmation[];
  blockedReason?: string;
}

export function assertConfirmationPolicy(
  tool: AiToolContract,
  confirmation?: AiPendingConfirmation | null
): { allowed: boolean; reason?: string } {
  if (tool.riskLevel === "read_only" && !tool.requiresExplicitConfirmation) {
    return { allowed: true };
  }
  if (!confirmation || !confirmation.confirmedAt) {
    return {
      allowed: false,
      reason: `Operação "${tool.name}" exige confirmação explícita vinculada à operação exata.`,
    };
  }
  if (new Date(confirmation.expiresAt).getTime() <= Date.now()) {
    return {
      allowed: false,
      reason: "Confirmação expirada. Solicite nova confirmação ao usuário.",
    };
  }
  return { allowed: true };
}
