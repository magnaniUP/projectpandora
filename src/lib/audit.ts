import crypto from "node:crypto";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { Json } from "@/types/database";

export interface AuditLogInput {
  organizationId: string;
  userId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  description: string;
  metadata?: Record<string, Json | undefined>;
}

const SENSITIVE_KEY_PATTERN = /(password|passwd|secret|token|apikey|api_key|credential|authorization|cookie|private_key)/i;

function sanitizeMetadataObject(
  input?: Record<string, Json | undefined>
): Record<string, Json> {
  const sanitized: Record<string, Json> = {};
  if (!input) return sanitized;
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      sanitized[key] = "[REDACTED]";
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      sanitized[key] = sanitizeMetadataObject(value as Record<string, Json | undefined>);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

/**
 * Registra eventos administrativos na tabela audit_logs respeitando as políticas RLS.
 * Nunca armazena senhas, tokens brutos ou credenciais.
 */
export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const sanitizedMetadata = sanitizeMetadataObject(input.metadata);

  const { error } = await supabase.from("audit_logs").insert({
    organization_id: input.organizationId,
    user_id: input.userId,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    description: input.description,
    metadata: sanitizedMetadata,
  });

  if (error) {
    console.error("Falha ao registrar auditoria:", error.message);
  }
}

export async function recordSecurityEvent(input: {
  organizationId?: string | null;
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  description: string;
  severity: "info" | "low" | "medium" | "high" | "critical";
  category:
    | "auth"
    | "multi_tenant"
    | "platform_owner"
    | "agent"
    | "ai"
    | "api"
    | "config";
  result: "allowed" | "denied" | "blocked" | "error";
  source: string;
  metadata?: Record<string, Json | undefined>;
}): Promise<void> {
  try {
    const admin = createSupabaseAdminClient();
    let orgId = input.organizationId ?? null;
    if (!orgId) {
      const { data: firstOrg } = await admin
        .from("organizations")
        .select("id")
        .limit(1)
        .maybeSingle();
      orgId = firstOrg?.id ?? null;
    }
    if (!orgId) return;

    const correlationId = crypto.randomUUID();
    const sanitized = sanitizeMetadataObject({
      ...(input.metadata ?? {}),
      severity: input.severity,
      category: input.category,
      result: input.result,
      source: input.source,
      correlationId,
    });

    await admin.from("audit_logs").insert({
      organization_id: orgId,
      user_id: input.userId ?? null,
      action: input.action,
      entity_type: input.entityType,
      entity_id: input.entityId ?? null,
      description: input.description,
      metadata: sanitized,
    });
  } catch {
    // Nunca interrompe o fluxo principal caso o log de segurança falhe
  }
}
