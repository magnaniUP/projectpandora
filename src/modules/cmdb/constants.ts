import {
  CiCriticality,
  CiDataClassification,
  CiEnvironment,
  CiLifecycleStatus,
  CiOperationalStatus,
  CiRelationshipType,
} from "@/types/database";

export const CI_OPERATIONAL_STATUS_META: Record<
  CiOperationalStatus,
  { label: string; variant: "success" | "warning" | "info" | "danger" }
> = {
  operational: { label: "Operacional", variant: "success" },
  degraded: { label: "Degradado", variant: "warning" },
  maintenance: { label: "Em manutenção", variant: "info" },
  offline: { label: "Indisponível", variant: "danger" },
};

export const CI_LIFECYCLE_STATUS_META: Record<
  CiLifecycleStatus,
  { label: string; variant: "primary" | "success" | "neutral" | "warning" }
> = {
  planned: { label: "Planejado", variant: "primary" },
  active: { label: "Ativo", variant: "success" },
  inactive: { label: "Inativo", variant: "neutral" },
  retired: { label: "Descontinuado", variant: "warning" },
  archived: { label: "Arquivado", variant: "neutral" },
};

export const CI_ENVIRONMENT_LABELS: Record<CiEnvironment, string> = {
  production: "Produção",
  staging: "Homologação",
  development: "Desenvolvimento",
  test: "Teste",
  other: "Outro",
};

export const CI_CRITICALITY_META: Record<
  CiCriticality,
  { label: string; variant: "danger" | "warning" | "primary" | "neutral" }
> = {
  critical: { label: "Crítica", variant: "danger" },
  high: { label: "Alta", variant: "warning" },
  medium: { label: "Média", variant: "primary" },
  low: { label: "Baixa", variant: "neutral" },
};

export const CI_DATA_CLASSIFICATION_LABELS: Record<
  CiDataClassification,
  string
> = {
  public: "Pública",
  internal: "Interna",
  confidential: "Confidencial",
  restricted: "Restrita",
};

export const CI_RELATIONSHIP_LABELS: Record<CiRelationshipType, string> = {
  depends_on: "Depende de",
  used_by: "Utilizado por",
  runs_on: "Executado em",
  hosted_on: "Hospedado em",
  connects_to: "Conectado a",
  connected_by: "Recebe conexão de",
  contains: "Contém",
  part_of: "Faz parte de",
  supports: "Dá suporte a",
  supported_by: "Suportado por",
  communicates_with: "Comunica-se com",
  backs_up: "Realiza backup de",
  backed_up_by: "Possui backup realizado por",
  replicates_to: "Replica para",
  replicated_by: "Recebe replicação de",
  redundant_with: "Redundante com",
  located_in: "Localizado em",
  managed_by: "Gerenciado por",
  uses_database: "Utiliza banco de dados",
  hosted_by: "Hospedado por",
};

export const CI_RELATIONSHIP_INVERSE_LABELS: Record<CiRelationshipType, string> = {
  depends_on: "É dependência de",
  used_by: "Utiliza",
  runs_on: "Executa",
  hosted_on: "Hospeda",
  connects_to: "Recebe conexão de",
  connected_by: "Conecta-se a",
  contains: "Faz parte de",
  part_of: "Contém",
  supports: "É suportado por",
  supported_by: "Dá suporte a",
  communicates_with: "Comunica-se com",
  backs_up: "Tem backup realizado por",
  backed_up_by: "Realiza backup de",
  replicates_to: "Recebe replicação de",
  replicated_by: "Replica para",
  redundant_with: "Redundante com",
  located_in: "Abriga",
  managed_by: "Gerencia",
  uses_database: "É utilizado por",
  hosted_by: "Hospeda",
};

export const SELECTABLE_RELATIONSHIP_TYPES: CiRelationshipType[] = [
  "depends_on",
  "used_by",
  "runs_on",
  "hosted_on",
  "connects_to",
  "connected_by",
  "contains",
  "part_of",
  "supports",
  "supported_by",
  "communicates_with",
  "backs_up",
  "backed_up_by",
  "replicates_to",
  "replicated_by",
  "redundant_with",
  "located_in",
  "managed_by",
];
