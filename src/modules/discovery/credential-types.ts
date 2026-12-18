export type InfraConnectorType =
  | "snmp"
  | "ssh"
  | "wmi"
  | "winrm"
  | "virtualization_api"
  | "cloud_api"
  | "external_inventory_api";

export const INFRA_CONNECTOR_TYPES: readonly InfraConnectorType[] = [
  "snmp",
  "ssh",
  "wmi",
  "winrm",
  "virtualization_api",
  "cloud_api",
  "external_inventory_api",
] as const;

export function isInfraConnectorType(value: string): value is InfraConnectorType {
  return (INFRA_CONNECTOR_TYPES as readonly string[]).includes(value);
}

export interface DiscoveryCredentialSummary {
  id: string;
  connectorType: InfraConnectorType;
  name: string;
  description: string | null;
  configPublic: Record<string, unknown>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
