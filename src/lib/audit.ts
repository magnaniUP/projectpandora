import crypto from "node:crypto";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { Json } from "@/types/database";

export interface AuditLogInput {
  organizationId?: string | null;
  branchId?: string | null;
  userId: string;
  actorType?: "platform_owner" | "organization_member" | "branch_member" | "system";
  action: string;
  entityType: string;
  entityId?: string | null;
  description?: string;
  oldValues?: Record<string, Json | undefined> | null;
  newValues?: Record<string, Json | undefined> | null;
  ipAddress?: string | null;
  metadata?: Record<string, Json | undefined>;
}

const SENSITIVE_KEY_PATTERN = /(password|passwd|secret|token|apikey|api_key|credential|authorization|cookie|private_key)/i;

function sanitizeMetadataObject(
  input?: Record<string, Json | undefined> | null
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

export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const sanitizedMetadata = sanitizeMetadataObject({
    ...(input.metadata ?? {}),
    ...(input.description ? { description: input.description } : {}),
  });

  const { error } = await supabase.from("audit_logs").insert({
    actor_user_id: input.userId,
    actor_type: input.actorType ?? "system",
    organization_id: input.organizationId ?? null,
    branch_id: input.branchId ?? null,
    action: input.action,
    module: input.entityType,
    resource_id: input.entityId ?? null,
    old_values: input.oldValues ? sanitizeMetadataObject(input.oldValues) : null,
    new_values: input.newValues ? sanitizeMetadataObject(input.newValues) : null,
    ip_address: input.ipAddress ?? null,
    metadata: sanitizedMetadata,
  });

  if (error) {
    console.error("Falha ao registrar auditoria:", error.message);
  }
}

export async function recordSecurityEvent(input: {
  organizationId?: string | null;
  branchId?: string | null;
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const admin = createSupabaseAdminClient() as any;
    const correlationId = crypto.randomUUID();
    const sanitized = sanitizeMetadataObject({
      ...(input.metadata ?? {}),
      description: input.description,
      severity: input.severity,
      category: input.category,
      result: input.result,
      source: input.source,
      correlationId,
    });

    await admin.from("audit_logs").insert({
      actor_user_id: input.userId ?? null,
      actor_type: "system",
      organization_id: input.organizationId ?? null,
      branch_id: input.branchId ?? null,
      action: input.action,
      module: input.entityType,
      resource_id: input.entityId ?? null,
      metadata: sanitized,
    });
  } catch {
    // Nunca interrompe o fluxo principal
  }
}
