import crypto from "node:crypto";
import type { Permission } from "@/lib/permissions";
import type { OrganizationRole } from "@/types/database";

export interface AiWriteToolContext {
  organizationId: string;
  organizationName: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: OrganizationRole;
}

export interface AiPreparedOperation {
  ok: true;
  module: string;
  operationType: string;
  operationLabel: string;
  targetRecordId: string | null;
  targetRecordLabel: string | null;
  currentValues: Record<string, unknown> | null;
  proposedPayload: Record<string, unknown>;
  changedFields: string[];
  warnings: string[];
  consequences: string[];
}

export interface AiPrepareMissingFields {
  ok: false;
  needsClarification: boolean;
  error: string;
  missingFields?: string[];
}

export interface AiWriteExecutionResult {
  ok: boolean;
  resultRecordId?: string;
  resultHref?: string;
  message: string;
  error?: string;
}

export interface AiWriteToolDefinition {
  name: string;
  module: string;
  label: string;
  description: string;
  requiredPermission: Permission;
  allowedParams: string[];
  prepare: (
    ctx: AiWriteToolContext,
    args: Record<string, unknown>
  ) => Promise<AiPreparedOperation | AiPrepareMissingFields>;
  execute: (
    ctx: AiWriteToolContext,
    targetRecordId: string | null,
    payload: Record<string, unknown>
  ) => Promise<AiWriteExecutionResult>;
}

function sortDeep(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortDeep);
  if (val && typeof val === "object") {
    const sorted: Record<string, unknown> = {};
    for (const k of Object.keys(val as Record<string, unknown>).sort()) {
      sorted[k] = sortDeep((val as Record<string, unknown>)[k]);
    }
    return sorted;
  }
  return val;
}

export function computeOperationPayloadHash(input: {
  organizationId: string;
  userId: string;
  module: string;
  operationType: string;
  targetRecordId: string | null;
  proposedPayload: Record<string, unknown>;
}): string {
  const canonical = JSON.stringify(sortDeep(input));
  return crypto.createHash("sha256").update(canonical, "utf8").digest("hex");
}

export function readStr(val: unknown, maxLen = 255): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLen) : null;
}
