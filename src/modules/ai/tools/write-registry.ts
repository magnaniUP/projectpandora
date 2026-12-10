import { hasPermission } from "@/lib/permissions";
import {
  assetsCreateAssetTool,
  assetsLinkCiTool,
  assetsUpdateAssetTool,
  cmdbCreateCiTool,
  cmdbCreateRelationshipTool,
  cmdbUpdateCiStatusTool,
  cmdbUpdateCiTool,
  samCreateInstallationTool,
  samCreateSoftwareTool,
  samUpdateSoftwareTool,
} from "./write-cmdb-assets-sam";
import {
  changesCreateTool,
  incidentsAddCommentTool,
  incidentsCreateTool,
  incidentsTransitionStatusTool,
  knowledgeCreateArticleTool,
  problemsCreateKnownErrorTool,
  problemsCreateTool,
  reportsScheduleReportTool,
  servicesCreateTool,
} from "./write-itsm-catalog";
import { discoveryRunScanTool } from "./research-and-discovery";
import type {
  AiPrepareMissingFields,
  AiPreparedOperation,
  AiWriteToolContext,
  AiWriteToolDefinition,
} from "./write-types";

const WRITE_TOOLS: AiWriteToolDefinition[] = [
  cmdbCreateCiTool,
  cmdbUpdateCiTool,
  cmdbUpdateCiStatusTool,
  cmdbCreateRelationshipTool,
  assetsCreateAssetTool,
  assetsUpdateAssetTool,
  assetsLinkCiTool,
  samCreateSoftwareTool,
  samUpdateSoftwareTool,
  samCreateInstallationTool,
  incidentsCreateTool,
  incidentsAddCommentTool,
  incidentsTransitionStatusTool,
  problemsCreateTool,
  problemsCreateKnownErrorTool,
  changesCreateTool,
  knowledgeCreateArticleTool,
  servicesCreateTool,
  discoveryRunScanTool,
  reportsScheduleReportTool,
];

const WRITE_TOOL_MAP = new Map<string, AiWriteToolDefinition>(
  WRITE_TOOLS.map((t) => [t.name, t])
);

const BLOCKED_KEYWORDS = [
  "delete",
  "excluir",
  "remover",
  "apagar",
  "drop",
  "truncate",
  "permission",
  "permiss",
  "role",
  "api_key",
  "apikey",
  "token",
  "credential",
  "credencial",
  "cab_approve",
  "aprovar_mudanca",
  "remote_exec",
  "shell",
  "sql",
];

export function isBlockedCriticalOperation(toolOrIntent: string): boolean {
  const lower = toolOrIntent.toLowerCase();
  return BLOCKED_KEYWORDS.some((kw) => lower.includes(kw));
}

export function getAiWriteToolCatalogSummary() {
  return WRITE_TOOLS.map((t) => ({
    name: t.name,
    module: t.module,
    description: t.description,
    allowedParams: t.allowedParams,
  }));
}

export function getAiWriteTool(name: string): AiWriteToolDefinition | null {
  return WRITE_TOOL_MAP.get(name) ?? null;
}

export async function prepareAiWriteOperation(
  ctx: AiWriteToolContext,
  toolName: string,
  rawArgs: Record<string, unknown>
): Promise<AiPreparedOperation | AiPrepareMissingFields> {
  if (isBlockedCriticalOperation(toolName)) {
    return {
      ok: false,
      needsClarification: false,
      error:
        "Operação crítica bloqueada: exclusões, alterações de permissões/credenciais, aprovações CAB e comandos remotos não são permitidos pelo Assistente.",
    };
  }

  const tool = WRITE_TOOL_MAP.get(toolName);
  if (!tool) {
    return {
      ok: false,
      needsClarification: false,
      error: `Ferramenta de escrita não suportada: ${toolName}.`,
    };
  }

  if (!hasPermission(ctx.userRole, tool.requiredPermission)) {
    return {
      ok: false,
      needsClarification: false,
      error: `Seu perfil (${ctx.userRole}) não possui permissão "${tool.requiredPermission}" para preparar esta operação em ${tool.module}.`,
    };
  }

  const sanitizedArgs: Record<string, unknown> = {};
  for (const key of tool.allowedParams) {
    if (key in rawArgs && rawArgs[key] !== undefined) {
      sanitizedArgs[key] = rawArgs[key];
    }
  }

  return tool.prepare(ctx, sanitizedArgs);
}
