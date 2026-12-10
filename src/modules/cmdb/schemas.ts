export type CiSpecSection =
  | "technical"
  | "network"
  | "operation"
  | "security"
  | "support";

export type CiSpecFieldType = "text" | "number" | "date" | "boolean" | "select";

export interface CiSpecFieldDef {
  key: string;
  label: string;
  section: CiSpecSection;
  type: CiSpecFieldType;
  placeholder?: string;
  options?: string[];
  validation?: "ipv4" | "ipv6" | "mac";
}

const IPV4_REGEX =
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const MAC_REGEX = /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/;
const FORBIDDEN_SECRET_KEYS = [
  "password",
  "senha",
  "secret",
  "private_key",
  "token",
  "api_key",
  "credential",
];

function f(
  key: string,
  label: string,
  section: CiSpecSection,
  type: CiSpecFieldType = "text",
  extra?: Partial<Omit<CiSpecFieldDef, "key" | "label" | "section" | "type">>
): CiSpecFieldDef {
  return { key, label, section, type, ...extra };
}

export const CI_SPEC_SCHEMAS: Record<string, CiSpecFieldDef[]> = {
  server: [
    f("service_tag", "Service Tag", "technical"),
    f("part_number", "Part Number", "technical"),
    f("manufacture_date", "Data de fabricação", "technical", "date"),
    f("acquisition_date", "Data de aquisição", "technical", "date"),
    f("cpu_manufacturer", "Fabricante do processador", "technical"),
    f("cpu_model", "Modelo do processador", "technical"),
    f("cpu_sockets", "Quantidade de sockets", "technical", "number"),
    f("cpu_cores", "Quantidade de núcleos", "technical", "number"),
    f("ram_installed", "Memória RAM instalada", "technical", "text", { placeholder: "Ex.: 128 GB" }),
    f("ram_type", "Tipo de memória", "technical", "text", { placeholder: "Ex.: DDR5 ECC" }),
    f("ram_modules", "Quantidade de módulos", "technical", "number"),
    f("storage_total", "Armazenamento total", "technical", "text", { placeholder: "Ex.: 4 TB" }),
    f("storage_type", "Tipo de armazenamento", "technical", "text", { placeholder: "Ex.: NVMe / SAS" }),
    f("raid_controller", "Controladora RAID", "technical"),
    f("power_supply", "Fonte de alimentação", "technical"),
    f("psu_redundancy", "Redundância de fontes", "technical", "boolean"),
    f("expansion_cards", "Placas de expansão", "technical"),
    f("hostname", "Hostname", "network"),
    f("ipv4", "Endereço IPv4", "network", "text", { validation: "ipv4", placeholder: "Ex.: 10.0.10.25" }),
    f("ipv6", "Endereço IPv6", "network"),
    f("mac_address", "Endereço MAC", "network", "text", { validation: "mac", placeholder: "AA:BB:CC:DD:EE:FF" }),
    f("network_interfaces", "Interfaces de rede", "network"),
    f("interface_speed", "Velocidade das interfaces", "network"),
    f("vlan", "VLAN", "network"),
    f("gateway", "Gateway", "network", "text", { validation: "ipv4" }),
    f("dns", "DNS", "network"),
    f("domain", "Domínio", "network"),
    f("os_name", "Sistema operacional", "operation"),
    f("os_version", "Versão do SO", "operation"),
    f("os_build", "Build", "operation"),
    f("architecture", "Arquitetura", "operation", "select", { options: ["x86_64", "ARM64", "Outra"] }),
    f("server_role", "Função do servidor", "operation"),
    f("hosted_services", "Serviços hospedados", "operation"),
    f("is_virtualization_host", "É host de virtualização?", "operation", "boolean"),
    f("virtualization_platform", "Plataforma de virtualização", "operation"),
    f("hypervisor", "Hypervisor", "operation"),
    f("hosted_vms_count", "Qtd. máquinas virtuais hospedadas", "operation", "number"),
    f("cluster_name", "Cluster", "operation"),
    f("last_maintenance_date", "Última manutenção", "operation", "date"),
    f("warranty_info", "Garantia", "support"),
    f("warranty_start", "Início da garantia", "support", "date"),
    f("warranty_end", "Término da garantia", "support", "date"),
    f("support_contract", "Contrato de suporte", "support"),
    f("vendor", "Fornecedor", "support"),
    f("sla", "SLA aplicável", "support"),
  ],
  virtual_server: [
    f("vm_id", "Identificador da VM", "technical"),
    f("virtualization_platform", "Plataforma de virtualização", "technical"),
    f("hypervisor", "Hypervisor", "technical"),
    f("physical_host", "Host físico", "technical"),
    f("cluster_name", "Cluster", "technical"),
    f("datacenter", "Datacenter", "technical"),
    f("vcpu", "vCPU", "technical", "number"),
    f("ram_memory", "Memória RAM", "technical", "text", { placeholder: "Ex.: 32 GB" }),
    f("disk_provisioned", "Disco provisionado", "technical"),
    f("disk_used", "Disco utilizado", "technical"),
    f("ip_addresses", "Endereços IP", "network"),
    f("mac_address", "Endereço MAC", "network", "text", { validation: "mac" }),
    f("network_interfaces", "Interfaces de rede", "network"),
    f("os_name", "Sistema operacional", "operation"),
    f("os_version", "Versão", "operation"),
    f("last_migration_date", "Data da última migração", "operation", "date"),
    f("backup_policy", "Política de backup", "support"),
  ],
  computer: [
    f("service_tag", "Service Tag", "technical"),
    f("cpu", "Processador", "technical"),
    f("ram_memory", "Memória RAM", "technical"),
    f("storage", "Armazenamento", "technical"),
    f("gpu", "Placa gráfica", "technical"),
    f("hostname", "Hostname", "network"),
    f("ipv4", "Endereço IP", "network", "text", { validation: "ipv4" }),
    f("mac_address", "Endereço MAC", "network", "text", { validation: "mac" }),
    f("domain", "Domínio", "network"),
    f("os_name", "Sistema operacional", "operation"),
    f("os_version", "Versão e build", "operation"),
    f("primary_user", "Usuário principal", "operation"),
    f("usage_status", "Status de utilização", "operation"),
    f("acquisition_date", "Data de aquisição", "support", "date"),
    f("warranty", "Garantia", "support"),
    f("last_maintenance", "Última manutenção", "support", "date"),
  ],
  notebook: [
    f("service_tag", "Service Tag", "technical"),
    f("cpu", "Processador", "technical"),
    f("ram_memory", "Memória RAM", "technical"),
    f("storage", "Armazenamento", "technical"),
    f("screen_size", "Tamanho da tela", "technical"),
    f("resolution", "Resolução", "technical"),
    f("gpu", "Placa gráfica", "technical"),
    f("hostname", "Hostname", "network"),
    f("ipv4", "Endereço IP", "network", "text", { validation: "ipv4" }),
    f("mac_address", "Endereço MAC", "network", "text", { validation: "mac" }),
    f("os_name", "Sistema operacional", "operation"),
    f("disk_encryption_id", "Identificação de criptografia", "security"),
    f("disk_encryption_status", "Estado de criptografia", "security", "select", {
      options: ["Ativa (BitLocker/FileVault)", "Inativa", "Desconhecido"],
    }),
    f("acquisition_date", "Data de aquisição", "support", "date"),
    f("warranty", "Garantia", "support"),
  ],
  network_device: [
    f("equipment_type", "Tipo de equipamento", "technical", "text", { placeholder: "Switch Core, Switch Acesso..." }),
    f("firmware", "Firmware", "technical"),
    f("os_version", "Versão do sistema", "technical"),
    f("port_count", "Quantidade de portas", "technical", "number"),
    f("port_type", "Tipo de portas", "technical"),
    f("supported_speed", "Velocidade suportada", "technical"),
    f("poe_ports", "Portas PoE", "technical", "number"),
    f("switching_capacity", "Capacidade de switching", "technical"),
    f("routing_capacity", "Capacidade de roteamento", "technical"),
    f("redundancy_features", "Recursos de redundância", "technical"),
    f("hostname", "Hostname", "network"),
    f("management_ip", "IP de gerenciamento", "network", "text", { validation: "ipv4" }),
    f("mac_address", "Endereço MAC", "network", "text", { validation: "mac" }),
    f("ipv6", "Endereço IPv6", "network"),
    f("netmask", "Máscara", "network"),
    f("gateway", "Gateway", "network", "text", { validation: "ipv4" }),
    f("management_vlan", "VLAN de gerenciamento", "network"),
    f("network_domain", "Domínio de rede", "network"),
    f("protocols_supported", "Protocolos suportados", "network"),
    f("stack_info", "Stack / Cluster", "operation"),
    f("last_maintenance", "Última manutenção", "operation", "date"),
    f("support_contract", "Contrato de suporte", "support"),
  ],
  router: [
    f("firmware", "Firmware", "technical"),
    f("throughput", "Capacidade de throughput", "technical"),
    f("redundancy", "Redundância", "technical"),
    f("hostname", "Hostname", "network"),
    f("management_ip", "IP de gerenciamento", "network", "text", { validation: "ipv4" }),
    f("interfaces", "Interfaces e IPs", "network"),
    f("routing_protocols", "Protocolos de roteamento", "network"),
    f("static_routes", "Rotas estáticas", "network"),
    f("vlans", "VLANs", "network"),
    f("vrf", "VRF", "network"),
    f("vpn_reference", "VPNs configuradas (referência)", "security"),
    f("support_warranty", "Suporte e garantia", "support"),
  ],
  firewall: [
    f("firmware", "Firmware", "technical"),
    f("firewall_type", "Tipo de firewall", "technical", "select", { options: ["NGFW", "Stateful", "WAF", "Virtual Appliance"] }),
    f("throughput", "Capacidade de throughput", "technical"),
    f("high_availability", "Alta disponibilidade", "technical", "boolean"),
    f("operation_mode", "Modo de operação", "operation"),
    f("management_ip", "IP de gerenciamento", "network", "text", { validation: "ipv4" }),
    f("interfaces", "Interfaces", "network"),
    f("security_zones", "Zonas de segurança", "security"),
    f("vpn_reference", "VPNs existentes (referência)", "security"),
    f("last_rules_review", "Última revisão de regras", "security", "date"),
    f("support_contract", "Contrato de suporte", "support"),
  ],
  access_point: [
    f("firmware", "Firmware", "technical"),
    f("wifi_standards", "Padrões Wi-Fi suportados", "technical", "text", { placeholder: "Wi-Fi 6 / 6E / 7" }),
    f("frequencies", "Frequências", "technical", "text", { placeholder: "2.4 GHz, 5 GHz, 6 GHz" }),
    f("radio_count", "Quantidade de rádios", "technical", "number"),
    f("management_ip", "IP de gerenciamento", "network", "text", { validation: "ipv4" }),
    f("mac_address", "Endereço MAC", "network", "text", { validation: "mac" }),
    f("controller", "Controladora associada", "network"),
    f("ssids_reference", "SSIDs associados (referência)", "network"),
    f("vlans", "VLANs", "network"),
    f("coverage_area", "Área de cobertura", "operation"),
  ],
  printer: [
    f("printer_type", "Tipo de impressora", "technical"),
    f("print_technology", "Tecnologia de impressão", "technical", "select", { options: ["Laser", "Jato de Tinta", "Térmica", "Matricial"] }),
    f("color_mode", "Cor / Monocromática", "technical", "select", { options: ["Monocromática", "Colorida"] }),
    f("speed_ppm", "Velocidade (PPM)", "technical"),
    f("resolution", "Resolução", "technical"),
    f("duplex", "Duplex automático", "technical", "boolean"),
    f("paper_formats", "Formatos de papel", "technical"),
    f("ipv4", "Endereço IP", "network", "text", { validation: "ipv4" }),
    f("mac_address", "Endereço MAC", "network", "text", { validation: "mac" }),
    f("hostname", "Hostname", "network"),
    f("page_counter", "Contador de páginas", "operation", "number"),
    f("consumables", "Consumíveis compatíveis", "support"),
    f("maintenance_contract", "Contrato de manutenção", "support"),
    f("warranty", "Garantia", "support"),
  ],
  storage: [
    f("storage_type", "Tipo de storage", "technical", "select", { options: ["SAN", "NAS", "DAS", "All-Flash", "Híbrido"] }),
    f("raw_capacity", "Capacidade bruta", "technical"),
    f("usable_capacity", "Capacidade utilizável", "technical"),
    f("provisioned_capacity", "Capacidade provisionada", "technical"),
    f("free_capacity", "Capacidade livre", "technical"),
    f("controllers", "Controladoras", "technical"),
    f("raid_level", "Nível RAID", "technical"),
    f("pools_volumes_luns", "Pools / Volumes / LUNs", "technical"),
    f("protocols", "Protocolos suportados", "network", "text", { placeholder: "iSCSI, FC, NFS, SMB" }),
    f("interfaces", "Interfaces", "network"),
    f("replication", "Replicação", "operation"),
    f("high_availability", "Alta disponibilidade", "operation", "boolean"),
    f("support_contract", "Contrato de suporte", "support"),
  ],
  mobile_device: [
    f("imei", "IMEI", "technical"),
    f("storage_capacity", "Capacidade de armazenamento", "technical"),
    f("ram_memory", "Memória", "technical"),
    f("os_name", "Sistema operacional", "operation"),
    f("os_version", "Versão", "operation"),
    f("mac_address", "Endereço MAC", "network", "text", { validation: "mac" }),
    f("carrier", "Operadora", "network"),
    f("mdm_id", "Identificação MDM", "security"),
    f("encryption_status", "Estado de criptografia", "security"),
    f("warranty", "Garantia", "support"),
  ],
  software: [
    f("product_name", "Produto", "technical"),
    f("version", "Versão", "technical"),
    f("edition", "Edição", "technical"),
    f("compatible_os", "SO compatível", "operation"),
    f("platform", "Plataforma", "operation"),
    f("license_type", "Tipo de licença", "support"),
    f("licensing_model", "Modelo de licenciamento", "support"),
    f("contracted_qty", "Quantidade contratada", "support", "number"),
    f("installed_qty", "Quantidade instalada", "support", "number"),
    f("acquisition_date", "Data de aquisição", "support", "date"),
    f("expiration_date", "Data de validade", "support", "date"),
    f("vendor", "Fornecedor", "support"),
    f("associated_contract", "Contrato associado", "support"),
    f("eol_date", "Fim de suporte", "support", "date"),
  ],
  application: [
    f("app_version", "Versão", "technical"),
    f("tech_stack", "Linguagem / Plataforma", "technical"),
    f("architecture", "Arquitetura", "technical"),
    f("developer_vendor", "Fabricante ou desenvolvedor", "technical"),
    f("access_url", "URL ou endereço de acesso", "network"),
    f("business_owner", "Responsável de negócio", "operation"),
    f("maintenance_window", "Janela de manutenção", "operation"),
    f("deployment_date", "Data de implantação", "operation", "date"),
    f("sla", "SLA", "support"),
    f("eol_date", "Data de fim de suporte", "support", "date"),
    f("documentation_url", "Documentação associada", "support"),
  ],
  database: [
    f("dbms", "SGBD", "technical", "text", { placeholder: "PostgreSQL, Oracle, SQL Server..." }),
    f("version", "Versão", "technical"),
    f("edition", "Edição", "technical"),
    f("instance_name", "Instância", "technical"),
    f("capacity", "Capacidade", "technical"),
    f("used_space", "Espaço utilizado", "technical"),
    f("storage_type", "Tipo de armazenamento", "technical"),
    f("host", "Host", "network"),
    f("port", "Porta", "network", "number"),
    f("ha_model", "Modelo de alta disponibilidade", "operation"),
    f("replication", "Replicação", "operation"),
    f("backup_policy", "Política de backup", "support"),
    f("backup_frequency", "Frequência de backup", "support"),
  ],
  it_service: [
    f("business_service", "Serviço de negócio relacionado", "operation"),
    f("business_owner", "Responsável de negócio", "operation"),
    f("operation_hours", "Horário de operação", "operation"),
    f("maintenance_window", "Janela de manutenção", "operation"),
    f("supporting_apps", "Aplicações que sustentam", "technical"),
    f("related_infra", "Infraestrutura relacionada", "technical"),
    f("sla", "SLA", "support"),
    f("documentation_url", "Documentação", "support"),
  ],
};

const DEFAULT_OTHER_SCHEMA: CiSpecFieldDef[] = [
  f("technical_identifier", "Identificador técnico", "technical"),
  f("capacity_or_spec", "Capacidade / Especificação", "technical"),
  f("management_ip", "IP de gerenciamento", "network", "text", { validation: "ipv4" }),
  f("hostname", "Hostname / Endereço", "network"),
  f("maintenance_window", "Janela de manutenção", "operation"),
  f("support_contract", "Contrato de suporte", "support"),
  f("warranty_end", "Término da garantia", "support", "date"),
];

export function getSpecSchemaForType(slug: string): CiSpecFieldDef[] {
  return CI_SPEC_SCHEMAS[slug] ?? DEFAULT_OTHER_SCHEMA;
}

export function sanitizeAndValidateSpecifications(
  slug: string,
  raw: Record<string, unknown> | undefined
): { ok: true; data: Record<string, string | number | boolean> } | { ok: false; error: string } {
  if (!raw) {
    return { ok: true, data: {} };
  }

  const schema = getSpecSchemaForType(slug);
  const fieldMap = new Map(schema.map((field) => [field.key, field]));
  const result: Record<string, string | number | boolean> = {};

  for (const [key, value] of Object.entries(raw)) {
    const lowerKey = key.toLowerCase();
    if (FORBIDDEN_SECRET_KEYS.some((forbidden) => lowerKey.includes(forbidden))) {
      return {
        ok: false,
        error: `O campo "${key}" não pode armazenar senhas, tokens ou segredos diretamente.`,
      };
    }

    if (value === undefined || value === null || value === "") {
      continue;
    }

    const def = fieldMap.get(key);
    if (!def) {
      continue;
    }

    if (def.type === "boolean") {
      result[key] = Boolean(value);
      continue;
    }

    if (def.type === "number") {
      const num = Number(value);
      if (Number.isNaN(num)) {
        return { ok: false, error: `Valor numérico inválido para "${def.label}".` };
      }
      result[key] = num;
      continue;
    }

    const strVal = String(value).trim();
    if (!strVal) continue;

    if (def.validation === "ipv4" && !IPV4_REGEX.test(strVal)) {
      return { ok: false, error: `Endereço IPv4 inválido em "${def.label}".` };
    }
    if (def.validation === "mac" && !MAC_REGEX.test(strVal)) {
      return {
        ok: false,
        error: `Endereço MAC inválido em "${def.label}" (use XX:XX:XX:XX:XX:XX).`,
      };
    }

    result[key] = strVal;
  }

  return { ok: true, data: result };
}
