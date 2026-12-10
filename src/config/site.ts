import { env } from "@/lib/env";

export const SITE_CONFIG = {
  name: env.appName,
  tagline: "ITSM & CMDB Multi-Tenant",
  description:
    "Plataforma Enterprise de gerenciamento de configuração (CMDB) e serviços de TI (ITSM) multiempresa.",
  locale: "pt-BR",
  stage: "Etapa 02 — Configuração Técnica",
} as const;
