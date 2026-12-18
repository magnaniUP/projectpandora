import {
  DiscoveryApprovalStatus,
  DiscoveryConnectorType,
  DiscoveryFindingType,
  DiscoveryJobStatus,
  DiscoveryMethod,
  DiscoveryResultMatchStatus,
  DiscoveryScheduleFrequency,
  DiscoverySourceReliability,
} from "@/types/database";

export interface DiscoveryMethodMeta {
  label: string;
  description: string;
  supportedInCurrentEnv: boolean;
  defaultConnector: DiscoveryConnectorType;
  limitationReason?: string;
}

export const DISCOVERY_METHOD_META: Record<DiscoveryMethod, DiscoveryMethodMeta> = {
  local_runtime_inspection: {
    label: "Coleta Real do Host Local (Runtime)",
    description:
      "Coleta telemetria real de hardware, sistema operacional, interfaces de rede e hostname do servidor onde a aplicação executa via APIs nativas do SO (node:os).",
    supportedInCurrentEnv: true,
    defaultConnector: "local_host_runtime",
  },
  external_import: {
    label: "Importação de Inventário Externo (JSON / CSV)",
    description:
      "Processa inventários estruturados exportados por ferramentas externas, planilhas ou scripts de coleta (CSV/JSON) com validação e conciliação na CMDB.",
    supportedInCurrentEnv: true,
    defaultConnector: "csv_json_import",
  },
  endpoint_agent: {
    label: "Agente de Inventário (Endpoint Agent)",
    description:
      "Coleta automática executada pelo agente multiplataforma instalado em estações e servidores com fila local e API HTTPS autenticada.",
    supportedInCurrentEnv: true,
    defaultConnector: "agent",
  },
  ip_address: {
    label: "Descoberta por Endereço IP",
    description: "Sondagem direta de host específico via conector de rede.",
    supportedInCurrentEnv: false,
    defaultConnector: "snmp",
    limitationReason:
      "Requer agente ou coletor de rede (SNMP/SSH/WMI) com credenciais seguras configuradas fora da aplicação web.",
  },
  ip_range: {
    label: "Descoberta por Intervalo de IPs",
    description: "Varredura controlada de faixa de endereços IP.",
    supportedInCurrentEnv: false,
    defaultConnector: "snmp",
    limitationReason:
      "Varredura ativa de rede desabilitada sem worker/coletor dedicado e autorizado.",
  },
  subnet: {
    label: "Descoberta por Sub-rede (CIDR)",
    description: "Descoberta de ativos em sub-redes corporativas.",
    supportedInCurrentEnv: false,
    defaultConnector: "snmp",
    limitationReason:
      "Requer coletor de rede local/VPC com permissão de varredura CIDR.",
  },
  server_scan: {
    label: "Descoberta de Servidores",
    description: "Coleta profunda em servidores Linux/Windows.",
    supportedInCurrentEnv: false,
    defaultConnector: "ssh",
    limitationReason:
      "Requer conector SSH/WinRM com cofre de credenciais integrado.",
  },
  vm_scan: {
    label: "Descoberta de Máquinas Virtuais",
    description: "Descoberta via APIs de hypervisors (VMware/Hyper-V/KVM).",
    supportedInCurrentEnv: false,
    defaultConnector: "virtualization_api",
    limitationReason:
      "Requer integração autenticada com API do hypervisor.",
  },
  network_device_scan: {
    label: "Descoberta de Equipamentos de Rede",
    description: "Descoberta de switches, roteadores e firewalls via SNMP.",
    supportedInCurrentEnv: false,
    defaultConnector: "snmp",
    limitationReason:
      "Requer coletor SNMPv3 com credenciais armazenadas em cofre.",
  },
  workstation_scan: {
    label: "Descoberta de Estações de Trabalho",
    description: "Coleta em desktops e notebooks corporativos.",
    supportedInCurrentEnv: false,
    defaultConnector: "agent",
    limitationReason:
      "Requer agente endpoint instalado ou importação de inventário externo.",
  },
  printer_scan: {
    label: "Descoberta de Impressoras",
    description: "Identificação de impressoras de rede via MIB/SNMP.",
    supportedInCurrentEnv: false,
    defaultConnector: "snmp",
    limitationReason:
      "Requer coletor SNMP na rede local.",
  },
  infrastructure_scan: {
    label: "Descoberta de Infraestrutura",
    description: "Storage, racks, UPS e appliances de datacenter.",
    supportedInCurrentEnv: false,
    defaultConnector: "snmp",
    limitationReason:
      "Requer conectores SNMP/IPMI dedicados.",
  },
  connector_api: {
    label: "Descoberta por Conectores / APIs",
    description: "Sincronização via APIs Cloud ou ferramentas externas.",
    supportedInCurrentEnv: false,
    defaultConnector: "cloud_api",
    limitationReason:
      "Requer tokens/credenciais externas configuradas em secret manager.",
  },
};

export const CONNECTOR_TYPE_META: Record<
  DiscoveryConnectorType,
  { label: string; enabled: boolean; note: string }
> = {
  none: { label: "Nenhum", enabled: true, note: "Sem conector externo" },
  local_host_runtime: {
    label: "Runtime Local (Node.js OS)",
    enabled: true,
    note: "Operacional neste servidor",
  },
  csv_json_import: {
    label: "Importador CSV / JSON",
    enabled: true,
    note: "Operacional via upload ou payload estruturado",
  },
  agent: {
    label: "Agente de Inventário",
    enabled: true,
    note: "Operacional via API /api/agents/* e tokens de ativação",
  },
  snmp: {
    label: "SNMP v2c/v3",
    enabled: true,
    note: "Operacional via Agente Coletor e Cofre de Credenciais (v2c community / v3 authPriv)",
  },
  ssh: {
    label: "SSH",
    enabled: true,
    note: "Operacional via Agente Coletor e Cofre de Chaves/Credenciais (Linux/Unix)",
  },
  wmi: {
    label: "WMI",
    enabled: true,
    note: "Operacional via Agente Coletor Windows/WinRM com credenciais do cofre",
  },
  winrm: {
    label: "WinRM",
    enabled: true,
    note: "Operacional via Agente Coletor WS-Management HTTP/HTTPS e credenciais do cofre",
  },
  virtualization_api: {
    label: "API de Virtualização",
    enabled: true,
    note: "Operacional para VMware vSphere/ESXi, Proxmox VE e Hyper-V via credenciais do cofre",
  },
  cloud_api: {
    label: "API de Cloud (AWS/Azure/GCP)",
    enabled: true,
    note: "Operacional para AWS EC2, Azure Compute e GCP Compute via credenciais IAM do cofre",
  },
  external_inventory_api: {
    label: "API de Inventário Externa",
    enabled: true,
    note: "Operacional via REST/JSON com Bearer Token, API Key ou Basic Auth do cofre",
  },
};

export const JOB_STATUS_META: Record<
  DiscoveryJobStatus,
  { label: string; variant: "neutral" | "info" | "success" | "warning" | "danger" }
> = {
  draft: { label: "Rascunho", variant: "neutral" },
  scheduled: { label: "Agendada", variant: "info" },
  pending: { label: "Pendente", variant: "info" },
  running: { label: "Em execução", variant: "info" },
  completed: { label: "Concluída", variant: "success" },
  completed_with_warnings: { label: "Concluída com alertas", variant: "warning" },
  failed: { label: "Falhou", variant: "danger" },
  cancelled: { label: "Cancelada", variant: "neutral" },
};

export const MATCH_STATUS_META: Record<
  DiscoveryResultMatchStatus,
  { label: string; variant: "info" | "success" | "warning" | "danger" }
> = {
  new_device: { label: "Novo dispositivo", variant: "info" },
  matched_ci: { label: "CI correspondente", variant: "success" },
  possible_duplicate: { label: "Possível duplicidade", variant: "warning" },
  conflict: { label: "Conflito de dados", variant: "warning" },
  error: { label: "Erro de coleta", variant: "danger" },
};

export const APPROVAL_STATUS_META: Record<
  DiscoveryApprovalStatus,
  { label: string; variant: "neutral" | "info" | "success" | "warning" | "danger" }
> = {
  pending: { label: "Pendente aprovação", variant: "warning" },
  approved_create_ci: { label: "Aprovado (CI criado)", variant: "success" },
  approved_update_ci: { label: "Aprovado (CI atualizado)", variant: "success" },
  rejected: { label: "Rejeitado", variant: "danger" },
  auto_updated: { label: "Atualizado auto", variant: "info" },
  not_required: { label: "Não requerido", variant: "neutral" },
};

export const FINDING_TYPE_LABELS: Record<DiscoveryFindingType, string> = {
  new_ci_candidate: "Novo candidato a CI",
  ci_updated: "CI atualizado via Discovery",
  possible_duplicate: "Possível duplicidade de CI",
  ci_field_conflict: "Conflito com dados do CI",
  itam_divergence: "Divergência CMDB vs ITAM",
  itam_unmatched_asset: "Ativo ITAM sem correspondência",
  sam_software_detected: "Software detectado",
  sam_version_changed: "Alteração de versão (SAM)",
  sam_software_removed: "Evidência de remoção (SAM)",
  execution_error: "Erro de execução",
  stale_inventory: "Inventário desatualizado",
};

export const SCHEDULE_FREQUENCY_LABELS: Record<DiscoveryScheduleFrequency, string> = {
  manual_only: "Somente manual",
  once: "Execução única (agendada)",
  daily: "Diária",
  weekly: "Semanal",
  monthly: "Mensal",
  custom: "Intervalo personalizado",
};

export const SOURCE_RELIABILITY_LABELS: Record<DiscoverySourceReliability, string> = {
  verified_runtime: "Telemetria real do SO",
  imported_inventory: "Inventário externo importado",
  manual_entry: "Entrada manual",
  connector_payload: "Payload de conector",
};
