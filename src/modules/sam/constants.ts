import {
  LicenseRecipientType,
  SaasSubscriptionStatus,
  SoftwareCategory,
  SoftwareInstallationSource,
  SoftwareInstallationStatus,
  SoftwareLicenseModality,
  SoftwareLicenseStatus,
} from "@/types/database";

export const SOFTWARE_CATEGORY_LABELS: Record<SoftwareCategory, string> = {
  corporate: "Software corporativo",
  productivity: "Software de produtividade",
  operating_system: "Sistema operacional",
  database: "Banco de dados",
  enterprise_app: "Aplicação empresarial",
  security: "Segurança",
  development: "Desenvolvimento",
  infrastructure: "Infraestrutura",
  communication: "Comunicação",
  admin_tool: "Ferramenta administrativa",
  saas: "SaaS",
  other: "Outros",
};

export const LICENSE_MODALITY_LABELS: Record<SoftwareLicenseModality, string> = {
  perpetual: "Perpétua",
  subscription: "Assinatura",
  per_user: "Por usuário",
  per_device: "Por dispositivo",
  per_install: "Por instalação",
  per_core: "Por núcleo",
  per_processor: "Por processador",
  concurrent: "Concorrente",
  volume: "Volume",
  site: "Site",
  enterprise_agreement: "Enterprise Agreement",
  other: "Outra modalidade",
};

export const LICENSE_STATUS_META: Record<
  SoftwareLicenseStatus,
  { label: string; variant: "success" | "warning" | "danger" | "neutral" }
> = {
  active: { label: "Ativa", variant: "success" },
  expiring: { label: "Próxima do vencimento", variant: "warning" },
  expired: { label: "Vencida", variant: "danger" },
  cancelled: { label: "Cancelada", variant: "neutral" },
  suspended: { label: "Suspensa", variant: "warning" },
};

export const INSTALLATION_SOURCE_META: Record<
  SoftwareInstallationSource,
  { label: string; variant: "success" | "primary" | "info" | "warning" }
> = {
  confirmed: { label: "Confirmada", variant: "success" },
  manual: { label: "Informada manualmente", variant: "primary" },
  imported: { label: "Importada", variant: "info" },
  estimated: { label: "Estimada / Não verificada", variant: "warning" },
};

export const INSTALLATION_STATUS_META: Record<
  SoftwareInstallationStatus,
  { label: string; variant: "success" | "neutral" | "warning" }
> = {
  active: { label: "Ativa", variant: "success" },
  inactive: { label: "Inativa", variant: "neutral" },
  uninstalled: { label: "Desinstalada", variant: "neutral" },
  pending_validation: { label: "Pendente de validação", variant: "warning" },
};

export const RECIPIENT_TYPE_LABELS: Record<LicenseRecipientType, string> = {
  user: "Usuário",
  device: "Dispositivo",
  ci: "Configuration Item",
  server: "Servidor",
  environment: "Ambiente",
  group: "Grupo",
};

export const SAAS_STATUS_META: Record<
  SaasSubscriptionStatus,
  { label: string; variant: "success" | "primary" | "warning" | "neutral" }
> = {
  active: { label: "Ativa", variant: "success" },
  trial: { label: "Trial", variant: "primary" },
  suspended: { label: "Suspensa", variant: "warning" },
  cancelled: { label: "Cancelada", variant: "neutral" },
};
