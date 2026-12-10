import type { Permission } from "@/lib/permissions";
import type { OrganizationRole } from "@/types/database";

export interface AiToolExecutionContext {
  organizationId: string;
  organizationName: string;
  organizationsCount: number;
  userId: string;
  userRole: OrganizationRole;
}

export interface AiToolReferenceItem {
  id: string;
  code?: string;
  title: string;
  subtitle?: string;
  status?: string;
  href?: string;
}

export interface AiToolResult {
  tool: string;
  module: string;
  ok: boolean;
  error?: string;
  totalCount: number;
  returnedCount: number;
  page: number;
  limit: number;
  filtersApplied: Record<string, unknown>;
  metrics?: Record<string, unknown>;
  items: AiToolReferenceItem[];
}

export interface AiReadToolDefinition {
  name: string;
  module: string;
  description: string;
  requiredPermission: Permission;
  allowedParams: string[];
  execute: (
    ctx: AiToolExecutionContext,
    args: Record<string, unknown>
  ) => Promise<AiToolResult>;
}

export function clampPage(val: unknown): number {
  const n = typeof val === "number" ? Math.floor(val) : Number(val);
  return Number.isFinite(n) && n >= 1 ? Math.min(20, n) : 1;
}

export function clampLimit(val: unknown): number {
  const n = typeof val === "number" ? Math.floor(val) : Number(val);
  return Number.isFinite(n) && n >= 1 ? Math.min(25, n) : 10;
}

export function strArg(val: unknown, maxLen = 100): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLen) : null;
}

export function paginateItems<T>(items: T[], page: number, limit: number): T[] {
  const start = (page - 1) * limit;
  return items.slice(start, start + limit);
}

export function matchesText(haystack: Array<string | null | undefined>, query: string | null): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  return haystack.some((h) => (h ?? "").toLowerCase().includes(q));
}
