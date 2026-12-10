import {
  CiCriticality,
  IncidentImpact,
  IncidentPriority,
  IncidentUrgency,
} from "@/types/database";

/**
 * Calcula a prioridade do problema no servidor considerando:
 * Impacto, Urgência, quantidade de incidentes relacionados, criticidade do serviço e CIs afetados.
 */
export function calculateProblemPriority(input: {
  impact: IncidentImpact;
  urgency: IncidentUrgency;
  relatedIncidentsCount: number;
  affectedCisCount: number;
  serviceCriticality: CiCriticality;
}): IncidentPriority {
  const scoreMap = { high: 3, medium: 2, low: 1 } as const;
  let score = scoreMap[input.impact] + scoreMap[input.urgency]; // 2..6

  if (input.serviceCriticality === "critical") score += 2;
  else if (input.serviceCriticality === "high") score += 1;

  if (input.relatedIncidentsCount >= 5) score += 2;
  else if (input.relatedIncidentsCount >= 2) score += 1;

  if (input.affectedCisCount >= 3) score += 1;

  if (score >= 8) return "P1";
  if (score >= 6) return "P2";
  if (score >= 4) return "P3";
  return "P4";
}
