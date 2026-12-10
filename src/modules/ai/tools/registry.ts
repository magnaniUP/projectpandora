import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import type { Json } from "@/types/database";
import type {
  AiReadToolDefinition,
  AiToolExecutionContext,
  AiToolResult,
} from "./types";
import {
  queryAssetsTool,
  queryCmdbTool,
  queryDiscoveryTool,
  queryIncidentsTool,
  querySamTool,
} from "./modules-1";
import {
  queryChangesTool,
  queryKnowledgeTool,
  queryProblemsTool,
  queryReportsTool,
  queryServicesTool,
} from "./modules-2";
import {
  analyzeDiscoveryReconciliationTool,
  externalResearchTool,
} from "./research-and-discovery";
import { generateIntelligentReportTool } from "./analytics-and-reports";

const TOOLS: AiReadToolDefinition[] = [
  queryCmdbTool,
  queryAssetsTool,
  querySamTool,
  queryDiscoveryTool,
  queryIncidentsTool,
  queryProblemsTool,
  queryChangesTool,
  queryKnowledgeTool,
  queryReportsTool,
  queryServicesTool,
  externalResearchTool,
  analyzeDiscoveryReconciliationTool,
  generateIntelligentReportTool,
];

const TOOL_MAP = new Map<string, AiReadToolDefinition>(
  TOOLS.map((t) => [t.name, t])
);

export function getAiToolCatalogSummary(): Array<{
  name: string;
  module: string;
  description: string;
  allowedParams: string[];
}> {
  return TOOLS.map((t) => ({
    name: t.name,
    module: t.module,
    description: t.description,
    allowedParams: t.allowedParams,
  }));
}

export async function executeControlledAiTool(
  ctx: AiToolExecutionContext,
  toolName: string,
  rawArgs: Record<string, unknown>
): Promise<AiToolResult> {
  const tool = TOOL_MAP.get(toolName);
  if (!tool) {
    return {
      tool: toolName,
      module: "unknown",
      ok: false,
      error: `Ferramenta de consulta desconhecida: ${toolName}.`,
      totalCount: 0,
      returnedCount: 0,
      page: 1,
      limit: 10,
      filtersApplied: {},
      items: [],
    };
  }

  if (!hasPermission(ctx.userRole, tool.requiredPermission)) {
    return {
      tool: tool.name,
      module: tool.module,
      ok: false,
      error: `Sem permissão (${tool.requiredPermission}) para consultar ${tool.module}.`,
      totalCount: 0,
      returnedCount: 0,
      page: 1,
      limit: 10,
      filtersApplied: {},
      items: [],
    };
  }

  // Filtrar apenas parâmetros permitidos e jamais aceitar organizationId do modelo
  const sanitizedArgs: Record<string, unknown> = {};
  for (const key of tool.allowedParams) {
    if (key in rawArgs && rawArgs[key] !== undefined) {
      sanitizedArgs[key] = rawArgs[key];
    }
  }

  try {
    const result = await tool.execute(ctx, sanitizedArgs);
    await recordAuditLog({
      organizationId: ctx.organizationId,
      userId: ctx.userId,
      action: "AI_MODULE_QUERY",
      entityType: "ai_tool",
      description: `Consulta IA somente leitura em ${tool.module} (${tool.name}): ${result.totalCount} registro(s).`,
      metadata: {
        tool: tool.name,
        module: tool.module,
        filters: result.filtersApplied as Json,
        totalCount: result.totalCount,
      },
    });
    return result;
  } catch (err) {
    return {
      tool: tool.name,
      module: tool.module,
      ok: false,
      error: err instanceof Error ? err.message : `Erro ao consultar ${tool.module}.`,
      totalCount: 0,
      returnedCount: 0,
      page: 1,
      limit: 10,
      filtersApplied: sanitizedArgs,
      items: [],
    };
  }
}
