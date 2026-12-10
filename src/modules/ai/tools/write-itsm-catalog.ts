import {
  addIncidentActivityAction,
  createIncidentAction,
  transitionIncidentStatusAction,
} from "@/modules/incidents/actions";
import { listIncidentsData } from "@/modules/incidents/queries";
import { createKnownErrorAction, createProblemAction } from "@/modules/problems/actions";
import { listProblemsData } from "@/modules/problems/queries";
import { createChangeAction } from "@/modules/changes/actions";
import { createKnowledgeArticleAction } from "@/modules/knowledge/actions";
import { createServiceCatalogItemAction } from "@/modules/services/actions";
import { saveReportScheduleAction } from "@/modules/reports/actions";
import type {
  ChangeType,
  CiCriticality,
  CiEnvironment,
  IncidentImpact,
  IncidentStatus,
  IncidentUrgency,
  KnowledgeAccessLevel,
  KnowledgeArticleType,
  ProblemOrigin,
  ProblemType,
  ReportScheduleFrequency,
  ServiceScope,
} from "@/types/database";
import { readStr, type AiWriteToolDefinition } from "./write-types";

function foldKey(val: string | null): string {
  return (val ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function normalizeImpactOrUrgency(raw: string | null): IncidentImpact {
  const k = foldKey(raw);
  if (k === "high" || k === "alta" || k === "alto" || k === "critica" || k === "critico") {
    return "high";
  }
  if (k === "low" || k === "baixa" || k === "baixo") return "low";
  return "medium";
}

function normalizeEnvironment(raw: string | null): CiEnvironment {
  const k = foldKey(raw);
  if (k === "staging" || k === "homologacao" || k === "hml") return "staging";
  if (k === "development" || k === "desenvolvimento" || k === "dev") return "development";
  if (k === "test" || k === "teste" || k === "qa") return "test";
  if (k === "other" || k === "outro") return "other";
  return "production";
}

function normalizeChangeType(raw: string | null): ChangeType {
  const k = foldKey(raw);
  if (k === "standard" || k === "padrao") return "standard";
  if (k === "emergency" || k === "emergencial" || k === "emergencia") return "emergency";
  return "normal";
}

function normalizeArticleType(raw: string | null): KnowledgeArticleType {
  const k = foldKey(raw);
  if (k === "how_to" || k.includes("como") || k.includes("guia")) return "how_to";
  if (k === "troubleshooting" || k.includes("diagnost")) return "troubleshooting";
  if (k === "faq" || k.includes("perguntas")) return "faq";
  if (k === "technical_doc" || k.includes("tecnic") || k.includes("arquitet")) return "technical_doc";
  if (k === "known_error" || k.includes("erro conhecido")) return "known_error";
  if (k === "workaround" || k.includes("contorno")) return "workaround";
  if (k === "policy" || k.includes("politic")) return "policy";
  return "procedure";
}

function normalizeIncidentStatus(raw: string | null): IncidentStatus | null {
  const k = foldKey(raw);
  if (!k) return null;
  if (k === "new" || k === "novo" || k === "aberto") return "new";
  if (k === "in_progress" || k === "em andamento" || k === "andamento") return "in_progress";
  if (k === "pending" || k === "pendente" || k === "aguardando") return "pending";
  if (k === "resolved" || k === "resolvido" || k === "resolvida") return "resolved";
  if (k === "closed" || k === "fechado" || k === "fechada" || k === "encerrado") return "closed";
  if (k === "cancelled" || k === "cancelado" || k === "cancelada") return "cancelled";
  return raw as IncidentStatus;
}

function normalizeReportFrequency(raw: string | null): ReportScheduleFrequency {
  const k = foldKey(raw);
  if (k === "daily" || k === "diario" || k === "diaria") return "daily";
  if (k === "monthly" || k === "mensal") return "monthly";
  if (k === "custom" || k === "personalizado") return "custom";
  return "weekly";
}

export const incidentsCreateTool: AiWriteToolDefinition = {
  name: "incidents.create_incident",
  module: "incidents",
  label: "Abrir Incidente",
  description: "Prepara a abertura de um novo incidente com cálculo automático de prioridade e SLA.",
  requiredPermission: "incidents:write",
  allowedParams: ["title", "description", "categoryName", "impact", "urgency", "environment", "affectedService"],
  async prepare(ctx, args) {
    const title = readStr(args.title, 200);
    const description = readStr(args.description, 2000);
    if (!title || !description) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o título e a descrição do incidente.",
        missingFields: ["title", "description"],
      };
    }

    const impact = normalizeImpactOrUrgency(readStr(args.impact, 24));
    const urgency = normalizeImpactOrUrgency(readStr(args.urgency, 24));
    const proposedPayload = {
      title,
      description,
      requesterName: ctx.userName,
      requesterEmail: ctx.userEmail,
      categoryName: readStr(args.categoryName, 100) ?? "Infraestrutura",
      impact,
      urgency,
      environment: normalizeEnvironment(readStr(args.environment, 32)),
      affectedService: readStr(args.affectedService, 160) ?? undefined,
    };

    return {
      ok: true,
      module: "incidents",
      operationType: "incidents.create_incident",
      operationLabel: `Abrir Incidente: ${title}`,
      targetRecordId: null,
      targetRecordLabel: title,
      currentValues: null,
      proposedPayload,
      changedFields: Object.keys(proposedPayload),
      warnings: [],
      consequences: ["Incidente será aberto com SLA calculado automaticamente pela matriz da organização."],
    };
  },
  async execute(ctx, _targetId, payload) {
    const res = await createIncidentAction({
      title: String(payload.title),
      description: String(payload.description),
      requesterUserId: ctx.userId,
      requesterName: String(payload.requesterName),
      requesterEmail: String(payload.requesterEmail),
      channel: "portal",
      origin: "user",
      categoryName: String(payload.categoryName),
      incidentType: "failure",
      affectedService: payload.affectedService ? String(payload.affectedService) : undefined,
      environment: payload.environment as CiEnvironment,
      impact: payload.impact as IncidentImpact,
      urgency: payload.urgency as IncidentUrgency,
    });
    if (!res.ok) return { ok: false, message: res.error, error: res.error };
    return {
      ok: true,
      resultRecordId: res.id,
      resultHref: `/incidents/${res.id}`,
      message: `Incidente ${res.incidentNumber} aberto com sucesso.`,
    };
  },
};

export const incidentsAddCommentTool: AiWriteToolDefinition = {
  name: "incidents.add_comment",
  module: "incidents",
  label: "Registrar Comentário em Incidente",
  description: "Adiciona comentário público ou nota técnica em um incidente existente.",
  requiredPermission: "incidents:write",
  allowedParams: ["incidentNumber", "content", "isInternal"],
  async prepare(ctx, args) {
    const incNum = readStr(args.incidentNumber, 40);
    const content = readStr(args.content, 2000);
    if (!incNum || !content) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o número do incidente (ex.: INC-...) e o texto do comentário.",
        missingFields: ["incidentNumber", "content"],
      };
    }

    const data = await listIncidentsData(ctx.organizationId);
    const inc = data.incidents.find(
      (i) => i.incidentNumber.toLowerCase() === incNum.toLowerCase()
    );
    if (!inc) {
      return { ok: false, needsClarification: true, error: `Incidente "${incNum}" não encontrado.` };
    }

    return {
      ok: true,
      module: "incidents",
      operationType: "incidents.add_comment",
      operationLabel: `Comentar em ${inc.incidentNumber}`,
      targetRecordId: inc.id,
      targetRecordLabel: `${inc.incidentNumber} — ${inc.title}`,
      currentValues: { status: inc.status },
      proposedPayload: { content, isInternal: Boolean(args.isInternal) },
      changedFields: ["activity_comment"],
      warnings: [],
      consequences: [`Comentário será registrado no histórico de ${inc.incidentNumber}.`],
    };
  },
  async execute(_ctx, targetId, payload) {
    if (!targetId) return { ok: false, message: "Incidente ausente.", error: "Incidente ausente." };
    const res = await addIncidentActivityAction({
      incidentId: targetId,
      activityType: payload.isInternal ? "internal_note" : "public_comment",
      body: String(payload.content),
    });
    if (!res.ok) return { ok: false, message: res.error, error: res.error };
    return {
      ok: true,
      resultRecordId: targetId,
      resultHref: `/incidents/${targetId}`,
      message: "Comentário registrado no incidente.",
    };
  },
};

export const problemsCreateTool: AiWriteToolDefinition = {
  name: "problems.create_problem",
  module: "problems",
  label: "Registrar Problema",
  description: "Prepara o registro de um novo problema no módulo Problem Management.",
  requiredPermission: "problems:write",
  allowedParams: ["title", "description", "categoryName", "impact", "urgency", "environment", "affectedService"],
  async prepare(_ctx, args) {
    const title = readStr(args.title, 200);
    const description = readStr(args.description, 2000);
    if (!title || !description) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o título e a descrição do problema.",
        missingFields: ["title", "description"],
      };
    }

    const proposedPayload = {
      title,
      description,
      categoryName: readStr(args.categoryName, 100) ?? "Infraestrutura",
      impact: normalizeImpactOrUrgency(readStr(args.impact, 24)),
      urgency: normalizeImpactOrUrgency(readStr(args.urgency, 24)),
      environment: normalizeEnvironment(readStr(args.environment, 32)),
      affectedService: readStr(args.affectedService, 160) ?? undefined,
    };

    return {
      ok: true,
      module: "problems",
      operationType: "problems.create_problem",
      operationLabel: `Registrar Problema: ${title}`,
      targetRecordId: null,
      targetRecordLabel: title,
      currentValues: null,
      proposedPayload,
      changedFields: Object.keys(proposedPayload),
      warnings: [],
      consequences: ["Novo problema será criado para investigação de causa-raiz."],
    };
  },
  async execute(_ctx, _targetId, payload) {
    const res = await createProblemAction({
      title: String(payload.title),
      description: String(payload.description),
      origin: "proactive" as ProblemOrigin,
      problemType: "recurring_incident" as ProblemType,
      categoryName: String(payload.categoryName),
      affectedService: payload.affectedService ? String(payload.affectedService) : undefined,
      serviceCriticality: "medium" as CiCriticality,
      environment: payload.environment as CiEnvironment,
      impact: payload.impact as IncidentImpact,
      urgency: payload.urgency as IncidentUrgency,
      incidentIds: [],
      ciIds: [],
    });
    if (!res.ok) return { ok: false, message: res.error, error: res.error };
    return {
      ok: true,
      resultRecordId: res.id,
      resultHref: `/problems/${res.id}`,
      message: `Problema ${res.problemNumber} registrado com sucesso.`,
    };
  },
};

export const changesCreateTool: AiWriteToolDefinition = {
  name: "changes.create_change",
  module: "changes",
  label: "Solicitar Mudança (Change)",
  description: "Prepara solicitação de mudança (RFC). Não aprova pelo CAB nem executa na infraestrutura.",
  requiredPermission: "changes:write",
  allowedParams: ["title", "description", "reason", "changeType", "categoryName", "environment", "affectedService"],
  async prepare(_ctx, args) {
    const title = readStr(args.title, 200);
    const description = readStr(args.description, 2000);
    const reason = readStr(args.reason, 1000) ?? description;
    if (!title || !description || !reason) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o título, a descrição e a justificativa da mudança.",
        missingFields: ["title", "description", "reason"],
      };
    }

    const proposedPayload = {
      title,
      description,
      reason,
      changeType: normalizeChangeType(readStr(args.changeType, 32)),
      categoryName: readStr(args.categoryName, 100) ?? "Infraestrutura",
      environment: normalizeEnvironment(readStr(args.environment, 32)),
      affectedService: readStr(args.affectedService, 160) ?? undefined,
    };

    return {
      ok: true,
      module: "changes",
      operationType: "changes.create_change",
      operationLabel: `Solicitar Mudança: ${title}`,
      targetRecordId: null,
      targetRecordLabel: title,
      currentValues: null,
      proposedPayload,
      changedFields: Object.keys(proposedPayload),
      warnings: [
        "Esta confirmação apenas registra a solicitação de mudança; aprovações do CAB continuam obrigatórias pelo fluxo oficial.",
      ],
      consequences: ["Solicitação de mudança será criada para avaliação."],
    };
  },
  async execute(_ctx, _targetId, payload) {
    const res = await createChangeAction({
      title: String(payload.title),
      description: String(payload.description),
      reason: String(payload.reason),
      changeType: payload.changeType as ChangeType,
      categoryName: String(payload.categoryName),
      affectedService: payload.affectedService ? String(payload.affectedService) : undefined,
      environment: payload.environment as CiEnvironment,
      priority: "P3",
      urgency: "medium",
      ciIds: [],
      incidentIds: [],
      problemIds: [],
    });
    if (!res.ok) return { ok: false, message: res.error, error: res.error };
    return {
      ok: true,
      resultRecordId: res.id,
      resultHref: `/changes/${res.id}`,
      message: `Mudança ${res.changeNumber} registrada com sucesso.`,
    };
  },
};

export const knowledgeCreateArticleTool: AiWriteToolDefinition = {
  name: "knowledge.create_article",
  module: "knowledge",
  label: "Criar Artigo na Base de Conhecimento",
  description: "Prepara a criação de um artigo em rascunho na Base de Conhecimento (sem publicação automática).",
  requiredPermission: "knowledge:write",
  allowedParams: ["title", "summary", "content", "categoryName", "articleType", "tags"],
  async prepare(_ctx, args) {
    const title = readStr(args.title, 200);
    const content = readStr(args.content, 5000);
    const summary = readStr(args.summary, 400) ?? (content ? content.slice(0, 200) : null);
    if (!title || !content || !summary) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o título e o conteúdo do artigo.",
        missingFields: ["title", "content"],
      };
    }

    const proposedPayload = {
      title,
      summary,
      content,
      categoryName: readStr(args.categoryName, 100) ?? "Operações",
      articleType: normalizeArticleType(readStr(args.articleType, 32)),
      tags: readStr(args.tags, 200) ?? "ia, procedimento",
    };

    return {
      ok: true,
      module: "knowledge",
      operationType: "knowledge.create_article",
      operationLabel: `Criar Artigo (Rascunho): ${title}`,
      targetRecordId: null,
      targetRecordLabel: title,
      currentValues: null,
      proposedPayload,
      changedFields: Object.keys(proposedPayload),
      warnings: ["O artigo será salvo como rascunho (draft) e seguirá o fluxo normal de revisão/publicação."],
      consequences: ["Novo rascunho será criado na Base de Conhecimento."],
    };
  },
  async execute(_ctx, _targetId, payload) {
    const res = await createKnowledgeArticleAction({
      title: String(payload.title),
      summary: String(payload.summary),
      content: String(payload.content),
      articleType: payload.articleType as KnowledgeArticleType,
      categoryName: String(payload.categoryName),
      tags: String(payload.tags),
      keywords: String(payload.tags),
      accessLevel: "internal" as KnowledgeAccessLevel,
      submitForReview: false,
    });
    if (!res.ok) return { ok: false, message: res.error, error: res.error };
    return {
      ok: true,
      resultRecordId: res.id,
      resultHref: `/knowledge/${res.id}`,
      message: `Artigo ${res.articleNumber} criado como rascunho.`,
    };
  },
};

export const servicesCreateTool: AiWriteToolDefinition = {
  name: "services.create_service",
  module: "services",
  label: "Cadastrar Serviço no Catálogo",
  description: "Prepara o cadastro de um serviço de TI no Catálogo de Serviços (em rascunho).",
  requiredPermission: "services:write",
  allowedParams: ["name", "shortDescription", "categoryName", "targetAudience", "supportTeam"],
  async prepare(_ctx, args) {
    const name = readStr(args.name, 160);
    const shortDescription = readStr(args.shortDescription, 400);
    if (!name || !shortDescription) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o nome e a descrição curta do serviço.",
        missingFields: ["name", "shortDescription"],
      };
    }

    const proposedPayload = {
      name,
      shortDescription,
      categoryName: readStr(args.categoryName, 100) ?? "Serviços Corporativos",
      targetAudience: readStr(args.targetAudience, 160) ?? "Colaboradores da organização",
      supportTeam: readStr(args.supportTeam, 120) ?? undefined,
    };

    return {
      ok: true,
      module: "services",
      operationType: "services.create_service",
      operationLabel: `Cadastrar Serviço: ${name}`,
      targetRecordId: null,
      targetRecordLabel: name,
      currentValues: null,
      proposedPayload,
      changedFields: Object.keys(proposedPayload),
      warnings: ["O serviço será criado em rascunho; a publicação exige fluxo específico."],
      consequences: ["Novo serviço será adicionado ao Catálogo de Serviços."],
    };
  },
  async execute(_ctx, _targetId, payload) {
    const res = await createServiceCatalogItemAction({
      name: String(payload.name),
      shortDescription: String(payload.shortDescription),
      categoryName: String(payload.categoryName),
      serviceScope: "internal" as ServiceScope,
      targetAudience: String(payload.targetAudience),
      criticality: "medium",
      supportTeam: payload.supportTeam ? String(payload.supportTeam) : undefined,
    });
    if (!res.ok) return { ok: false, message: res.error, error: res.error };
    return {
      ok: true,
      resultRecordId: res.id,
      resultHref: `/services/${res.id}`,
      message: `Serviço "${payload.name}" cadastrado no catálogo.`,
    };
  },
};

export const incidentsTransitionStatusTool: AiWriteToolDefinition = {
  name: "incidents.transition_status",
  module: "incidents",
  label: "Atualizar Status de Incidente",
  description: "Altera o estado de um incidente existente respeitando o ciclo de vida e SLA.",
  requiredPermission: "incidents:write",
  allowedParams: ["incidentNumber", "nextStatus", "notes"],
  async prepare(ctx, args) {
    const incNum = readStr(args.incidentNumber, 40);
    const nextStatus = normalizeIncidentStatus(readStr(args.nextStatus, 40));
    if (!incNum || !nextStatus) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o número do incidente e o novo status desejado.",
        missingFields: ["incidentNumber", "nextStatus"],
      };
    }

    const data = await listIncidentsData(ctx.organizationId);
    const inc = data.incidents.find(
      (i) => i.incidentNumber.toLowerCase() === incNum.toLowerCase()
    );
    if (!inc) {
      return { ok: false, needsClarification: true, error: `Incidente "${incNum}" não encontrado.` };
    }

    return {
      ok: true,
      module: "incidents",
      operationType: "incidents.transition_status",
      operationLabel: `Alterar status de ${inc.incidentNumber} para ${nextStatus}`,
      targetRecordId: inc.id,
      targetRecordLabel: `${inc.incidentNumber} — ${inc.title}`,
      currentValues: { status: inc.status },
      proposedPayload: { nextStatus, notes: readStr(args.notes, 500) ?? undefined },
      changedFields: ["status"],
      warnings: nextStatus === "closed" ? ["Fechar o incidente encerra o SLA em andamento."] : [],
      consequences: [`Status será alterado de "${inc.status}" para "${nextStatus}".`],
    };
  },
  async execute(_ctx, targetId, payload) {
    if (!targetId) return { ok: false, message: "Incidente ausente.", error: "Incidente ausente." };
    const res = await transitionIncidentStatusAction({
      incidentId: targetId,
      targetStatus: payload.nextStatus as IncidentStatus,
      justification: payload.notes ? String(payload.notes) : undefined,
    });
    if (!res.ok) return { ok: false, message: res.error, error: res.error };
    return {
      ok: true,
      resultRecordId: targetId,
      resultHref: `/incidents/${targetId}`,
      message: `Status do incidente atualizado para ${payload.nextStatus}.`,
    };
  },
};

export const problemsCreateKnownErrorTool: AiWriteToolDefinition = {
  name: "problems.create_known_error",
  module: "problems",
  label: "Registrar Known Error (KEDB)",
  description: "Registra um Erro Conhecido e workaround vinculado a um problema existente.",
  requiredPermission: "problems:write",
  allowedParams: ["problemNumber", "title", "knownSymptoms", "workaround", "identifiedCause"],
  async prepare(ctx, args) {
    const probNum = readStr(args.problemNumber, 40);
    const title = readStr(args.title, 200);
    const workaround = readStr(args.workaround, 2000);
    if (!probNum || !title || !workaround) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o número do problema (PRB-...), título e workaround do Known Error.",
        missingFields: ["problemNumber", "title", "workaround"],
      };
    }

    const data = await listProblemsData(ctx.organizationId);
    const prob = data.problems.find(
      (p) => p.problemNumber.toLowerCase() === probNum.toLowerCase()
    );
    if (!prob) {
      return { ok: false, needsClarification: true, error: `Problema "${probNum}" não encontrado.` };
    }

    return {
      ok: true,
      module: "problems",
      operationType: "problems.create_known_error",
      operationLabel: `Registrar Known Error em ${prob.problemNumber}`,
      targetRecordId: prob.id,
      targetRecordLabel: `${prob.problemNumber} — ${prob.title}`,
      currentValues: null,
      proposedPayload: {
        title,
        knownSymptoms: readStr(args.knownSymptoms, 1000) ?? title,
        workaround,
        identifiedCause: readStr(args.identifiedCause, 1000) ?? undefined,
      },
      changedFields: ["title", "knownSymptoms", "workaround"],
      warnings: [],
      consequences: [`Known Error será vinculado ao problema ${prob.problemNumber}.`],
    };
  },
  async execute(_ctx, targetId, payload) {
    if (!targetId) return { ok: false, message: "Problema ausente.", error: "Problema ausente." };
    const res = await createKnownErrorAction({
      problemId: targetId,
      title: String(payload.title),
      description: String(payload.title),
      knownSymptoms: String(payload.knownSymptoms),
      workaround: String(payload.workaround),
      identifiedCause: payload.identifiedCause ? String(payload.identifiedCause) : undefined,
    });
    if (!res.ok) return { ok: false, message: res.error, error: res.error };
    return {
      ok: true,
      resultRecordId: targetId,
      resultHref: `/problems/${targetId}`,
      message: "Known Error registrado com sucesso.",
    };
  },
};

export const reportsScheduleReportTool: AiWriteToolDefinition = {
  name: "reports.schedule_report",
  module: "reports",
  label: "Agendar Relatório",
  description:
    "Prepara o agendamento periódico de um relatório em report_schedules (requer confirmação explícita).",
  requiredPermission: "reports:schedule",
  allowedParams: ["name", "reportKey", "frequency", "recipients"],
  async prepare(_ctx, args) {
    const name = readStr(args.name, 140);
    const reportKey = readStr(args.reportKey, 80) ?? "executive";
    const frequency = normalizeReportFrequency(readStr(args.frequency, 24));
    const recipients = readStr(args.recipients, 400) ?? "";

    if (!name) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o nome do agendamento de relatório.",
        missingFields: ["name"],
      };
    }

    return {
      ok: true,
      module: "reports",
      operationType: "reports.schedule_report",
      operationLabel: `Agendar Relatório: ${name}`,
      targetRecordId: null,
      targetRecordLabel: `${name} (${frequency})`,
      currentValues: null,
      proposedPayload: {
        name,
        reportKey,
        frequency,
        recipients,
        exportFormat: "csv",
      },
      changedFields: ["name", "reportKey", "frequency", "recipients"],
      warnings: [
        "O agendamento registra a recorrência em report_schedules com formato CSV. O disparo automático por e-mail depende de integração SMTP/cron configurada na infraestrutura.",
      ],
      consequences: [
        `Novo agendamento "${name}" (${frequency}) será criado no módulo Reports & Analytics.`,
      ],
    };
  },
  async execute(_ctx, _targetId, payload) {
    const res = await saveReportScheduleAction({
      name: String(payload.name),
      reportKey: String(payload.reportKey ?? "executive"),
      frequency: (payload.frequency as ReportScheduleFrequency) ?? "weekly",
      recipients: String(payload.recipients ?? ""),
    });
    if (!res.ok) return { ok: false, message: res.error, error: res.error };
    return {
      ok: true,
      resultHref: "/reports",
      message: `Agendamento "${String(payload.name)}" criado com sucesso.`,
    };
  },
};
