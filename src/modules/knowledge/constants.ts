import {
  KnowledgeAccessLevel,
  KnowledgeArticleStatus,
  KnowledgeArticleType,
} from "@/types/database";

export const ARTICLE_TYPE_LABELS: Record<KnowledgeArticleType, string> = {
  how_to: "How-to (Passo a passo)",
  troubleshooting: "Troubleshooting",
  faq: "FAQ",
  technical_doc: "Documentação Técnica",
  known_error: "Erro Conhecido",
  workaround: "Solução de Contorno",
  policy: "Política Corporativa",
  procedure: "Procedimento Operacional",
  reference: "Material de Referência",
};

export const ACCESS_LEVEL_LABELS: Record<KnowledgeAccessLevel, string> = {
  org_public: "Público na Organização",
  restricted_roles: "Restrito a Perfis Autorizados",
  internal_only: "Uso Interno (Equipe Técnica)",
};

export const ARTICLE_STATUS_META: Record<
  KnowledgeArticleStatus,
  { label: string; variant: "neutral" | "info" | "success" | "warning" | "danger" }
> = {
  draft: { label: "Rascunho", variant: "neutral" },
  in_review: { label: "Em Revisão", variant: "info" },
  pending_approval: { label: "Aguardando Aprovação", variant: "warning" },
  approved: { label: "Aprovado", variant: "info" },
  published: { label: "Publicado", variant: "success" },
  rejected: { label: "Rejeitado", variant: "danger" },
  archived: { label: "Arquivado", variant: "neutral" },
  expired: { label: "Expirado", variant: "danger" },
};
