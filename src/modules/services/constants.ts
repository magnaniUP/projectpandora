import {
  ServiceCatalogStatus,
  ServiceOfferingStatus,
  ServiceScope,
} from "@/types/database";

export const SERVICE_STATUS_META: Record<
  ServiceCatalogStatus,
  { label: string; variant: "neutral" | "info" | "success" | "warning" | "danger" }
> = {
  draft: { label: "Em elaboração", variant: "neutral" },
  in_review: { label: "Em revisão", variant: "info" },
  approved: { label: "Aprovado", variant: "info" },
  published: { label: "Publicado", variant: "success" },
  suspended: { label: "Suspenso", variant: "warning" },
  discontinued: { label: "Descontinuado", variant: "danger" },
};

export const SERVICE_TRANSITIONS: Record<
  ServiceCatalogStatus,
  ServiceCatalogStatus[]
> = {
  draft: ["in_review", "discontinued"],
  in_review: ["approved", "draft", "discontinued"],
  approved: ["published", "in_review", "discontinued"],
  published: ["suspended", "in_review", "discontinued"],
  suspended: ["published", "discontinued"],
  discontinued: [],
};

export const SERVICE_SCOPE_LABELS: Record<ServiceScope, string> = {
  internal: "Interno (TI)",
  corporate: "Corporativo",
  shared: "Compartilhado",
};

export const OFFERING_STATUS_META: Record<
  ServiceOfferingStatus,
  { label: string; variant: "neutral" | "success" | "warning" | "danger" }
> = {
  draft: { label: "Rascunho", variant: "neutral" },
  published: { label: "Publicada", variant: "success" },
  suspended: { label: "Suspensa", variant: "warning" },
  discontinued: { label: "Descontinuada", variant: "danger" },
};
