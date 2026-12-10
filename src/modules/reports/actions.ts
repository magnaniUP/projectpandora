"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import {
  Json,
  ReportScheduleFrequency,
  ReportSourceModule,
  ReportVisualization,
} from "@/types/database";
import { MODULE_CATALOG_META } from "./constants";

export async function saveReportConfigAction(input: {
  name: string;
  description?: string;
  sourceModule: ReportSourceModule;
  selectedFields: string[];
  groupBy?: string;
  visualization: ReportVisualization;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "reports:build")) {
    return { ok: false as const, error: "Sem permissão para salvar relatórios." };
  }

  const name = input.name.trim();
  if (!name) return { ok: false as const, error: "Informe o nome do relatório." };

  const allowedKeys = new Set(
    MODULE_CATALOG_META[input.sourceModule].allowedFields.map((f) => f.key)
  );
  const safeFields = input.selectedFields.filter((f) => allowedKeys.has(f));
  if (safeFields.length === 0) {
    return { ok: false as const, error: "Selecione ao menos um campo autorizado." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  const { data: created, error } = await supabase
    .from("report_configurations")
    .insert({
      organization_id: orgId,
      name,
      description: input.description?.trim() || null,
      source_module: input.sourceModule,
      selected_fields: safeFields,
      group_by: input.groupBy && allowedKeys.has(input.groupBy) ? input.groupBy : null,
      visualization: input.visualization,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    return { ok: false as const, error: error?.message ?? "Erro ao salvar." };
  }

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "REPORT_CONFIG_SAVED",
    entityType: "report_configuration",
    entityId: created.id,
    description: `Relatório personalizado "${name}" (${input.sourceModule}) salvo.`,
  });

  revalidatePath("/reports");
  return { ok: true as const, id: created.id };
}

export async function saveReportScheduleAction(input: {
  name: string;
  reportKey: string;
  frequency: ReportScheduleFrequency;
  recipients: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "reports:schedule")) {
    return { ok: false as const, error: "Sem permissão para agendar relatórios." };
  }

  const name = input.name.trim();
  if (!name) return { ok: false as const, error: "Informe o nome do agendamento." };

  const recipients = input.recipients
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("report_schedules").insert({
    organization_id: orgId,
    name,
    report_key: input.reportKey,
    frequency: input.frequency,
    export_format: "csv",
    recipients,
    is_active: true,
    created_by: ctx.user.id,
  });

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "REPORT_SCHEDULE_CREATED",
    entityType: "report_schedule",
    description: `Agendamento "${name}" (${input.frequency}) configurado.`,
  });

  revalidatePath("/reports");
  return { ok: true as const };
}

export async function logReportExecutionAction(input: {
  reportKey: string;
  reportName: string;
  sourceModule: string;
  exportFormat: "view" | "csv";
  rowCount: number;
  filters?: Record<string, string>;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (
    input.exportFormat === "csv" &&
    !hasPermission(ctx.activeOrganization.role, "reports:export")
  ) {
    return { ok: false as const, error: "Sem permissão para exportar." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();

  await supabase.from("report_execution_history").insert({
    organization_id: orgId,
    report_key: input.reportKey,
    report_name: input.reportName,
    source_module: input.sourceModule,
    export_format: input.exportFormat,
    filters: (input.filters ?? {}) as Json,
    row_count: input.rowCount,
    status: "completed",
    executed_by: ctx.user.id,
  });

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: input.exportFormat === "csv" ? "REPORT_EXPORTED" : "REPORT_VIEWED",
    entityType: "report",
    description: `Relatório "${input.reportName}" (${input.exportFormat}, ${input.rowCount} linhas).`,
  });

  revalidatePath("/reports");
  return { ok: true as const };
}
