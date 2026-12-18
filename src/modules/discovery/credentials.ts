import type { SupabaseClient } from "@supabase/supabase-js";
import { decryptSecret, encryptSecret } from "@/lib/settings/security";
import type { Database, DiscoveryConnectorType, Json } from "@/types/database";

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

export interface ResolvedConnectorConfig {
  credential_id: string;
  credential_name: string;
  connector_type: string;
  public: Record<string, unknown>;
  secrets: Record<string, unknown>;
}

export function encryptConnectorSecrets(secrets: Record<string, unknown>): string {
  return encryptSecret(JSON.stringify(secrets));
}

export function decryptConnectorSecrets(packed: string): Record<string, unknown> {
  try {
    const raw = decryptSecret(packed);
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return {};
  } catch {
    return {};
  }
}

/**
 * Resolve a credencial ativa de um conector para envio seguro (HTTPS) ao Endpoint Agent autenticado.
 */
export async function resolveActiveConnectorConfig(
  admin: SupabaseClient<Database>,
  organizationId: string,
  connectorType: string,
  credentialId?: string | null
): Promise<ResolvedConnectorConfig | null> {
  if (!isInfraConnectorType(connectorType)) {
    return null;
  }

  let query = admin
    .from("discovery_credentials")
    .select("id, name, connector_type, config_public, encrypted_secrets, is_active")
    .eq("organization_id", organizationId)
    .eq("is_active", true);

  if (credentialId) {
    query = query.eq("id", credentialId);
  } else {
    query = query.eq("connector_type", connectorType).order("updated_at", { ascending: false }).limit(1);
  }

  const { data } = await query.maybeSingle();
  if (!data) return null;

  const publicCfg =
    data.config_public && typeof data.config_public === "object" && !Array.isArray(data.config_public)
      ? (data.config_public as Record<string, unknown>)
      : {};

  return {
    credential_id: data.id,
    credential_name: data.name,
    connector_type: data.connector_type,
    public: publicCfg,
    secrets: decryptConnectorSecrets(data.encrypted_secrets),
  };
}

export function toJsonObject(input: Record<string, unknown>): Json {
  const out: Record<string, Json | undefined> = {};
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined) continue;
    if (v === null || typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
      out[k] = v;
    } else if (Array.isArray(v)) {
      out[k] = v.filter(
        (item): item is string | number | boolean | null =>
          item === null || typeof item === "string" || typeof item === "number" || typeof item === "boolean"
      );
    }
  }
  return out;
}

export function defaultScopeFromCredential(
  connectorType: DiscoveryConnectorType,
  configPublic: Record<string, unknown>
): string | null {
  if (connectorType === "virtualization_api" || connectorType === "external_inventory_api") {
    const url = typeof configPublic.endpointUrl === "string" ? configPublic.endpointUrl.trim() : "";
    return url || null;
  }
  if (connectorType === "cloud_api") {
    const provider = typeof configPublic.provider === "string" ? configPublic.provider.trim() : "aws";
    const region = typeof configPublic.region === "string" ? configPublic.region.trim() : "";
    const projectId = typeof configPublic.projectId === "string" ? configPublic.projectId.trim() : "";
    return [provider, region || projectId].filter(Boolean).join(":") || provider;
  }
  return null;
}
