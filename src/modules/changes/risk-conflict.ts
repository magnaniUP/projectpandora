import { ChangeRiskLevel, IncidentImpact } from "@/types/database";

export interface RiskAssessmentInput {
  operationalImpact: IncidentImpact;
  financialImpact: IncidentImpact;
  securityImpact: IncidentImpact;
  availabilityImpact: IncidentImpact;
  performanceImpact: IncidentImpact;
  affectedCisCount: number;
  dependentServicesCount: number;
  affectedUsersEstimate: number;
  technicalComplexity: IncidentImpact;
  downtimeExpected: boolean;
}

export function calculateChangeRisk(input: RiskAssessmentInput): {
  riskLevel: ChangeRiskLevel;
  factors: string[];
} {
  const w = { high: 3, medium: 2, low: 1 } as const;
  let score =
    w[input.operationalImpact] +
    w[input.financialImpact] +
    w[input.securityImpact] +
    w[input.availabilityImpact] +
    w[input.performanceImpact] +
    w[input.technicalComplexity];

  const factors: string[] = [];

  if (input.securityImpact === "high") {
    score += 2;
    factors.push("Alto impacto de segurança");
  }
  if (input.availabilityImpact === "high") {
    score += 2;
    factors.push("Alto impacto em disponibilidade");
  }
  if (input.downtimeExpected) {
    score += 2;
    factors.push("Indisponibilidade prevista na janela");
  }
  if (input.affectedCisCount >= 5) {
    score += 2;
    factors.push(`${input.affectedCisCount} CIs afetados`);
  } else if (input.affectedCisCount >= 2) {
    score += 1;
    factors.push(`${input.affectedCisCount} CIs afetados`);
  }
  if (input.dependentServicesCount >= 2) {
    score += 1;
    factors.push(`${input.dependentServicesCount} serviços dependentes`);
  }
  if (input.affectedUsersEstimate >= 100) {
    score += 2;
    factors.push(`>= 100 usuários impactados`);
  }
  if (input.technicalComplexity === "high") {
    factors.push("Alta complexidade técnica");
  }

  let riskLevel: ChangeRiskLevel = "low";
  if (score >= 16) riskLevel = "critical";
  else if (score >= 12) riskLevel = "high";
  else if (score >= 8) riskLevel = "medium";

  if (factors.length === 0) {
    factors.push("Escopo técnico controlado e impacto reduzido");
  }

  return { riskLevel, factors };
}

export function detectScheduleOverlap(
  aStart: string | null,
  aEnd: string | null,
  bStart: string | null,
  bEnd: string | null
): boolean {
  if (!aStart || !aEnd || !bStart || !bEnd) return false;
  const s1 = new Date(aStart).getTime();
  const e1 = new Date(aEnd).getTime();
  const s2 = new Date(bStart).getTime();
  const e2 = new Date(bEnd).getTime();
  if ([s1, e1, s2, e2].some(Number.isNaN)) return false;
  return s1 < e2 && s2 < e1;
}
