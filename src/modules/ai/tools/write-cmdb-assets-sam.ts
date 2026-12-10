import {
  createCiRelationshipsBatchAction,
  createConfigurationItemAction,
  updateCiStatusAction,
  updateConfigurationItemAction,
} from "@/modules/cmdb/actions";
import { listCiTypes, listConfigurationItems } from "@/modules/cmdb/queries";
import {
  createAssetAction,
  linkAssetToCiAction,
  updateAssetAction,
} from "@/modules/assets/actions";
import { listAssetCategories, listAssets } from "@/modules/assets/queries";
import {
  createInstallationAction,
  createSoftwareProductAction,
  updateSoftwareProductAction,
} from "@/modules/sam/actions";
import { listSoftwareData } from "@/modules/sam/queries";
import type {
  AssetLifecycleStatus,
  AssetPatrimonialStatus,
  AssetUsageStatus,
  CiCriticality,
  CiEnvironment,
  CiLifecycleStatus,
  CiOperationalStatus,
  CiRelationshipType,
  SoftwareCategory,
} from "@/types/database";
import { readStr, type AiWriteToolDefinition } from "./write-types";

function foldKey(val: string | null): string {
  return (val ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function normalizeCiEnvironment(raw: string | null): CiEnvironment {
  const k = foldKey(raw);
  if (k === "staging" || k === "homologacao" || k === "hml") return "staging";
  if (k === "development" || k === "desenvolvimento" || k === "dev") return "development";
  if (k === "test" || k === "teste" || k === "qa") return "test";
  if (k === "other" || k === "outro") return "other";
  return "production";
}

function normalizeCiOperationalStatus(raw: string | null): CiOperationalStatus {
  const k = foldKey(raw);
  if (k === "degraded" || k === "degradado" || k === "degradada") return "degraded";
  if (k === "maintenance" || k === "manutencao" || k === "em manutencao") return "maintenance";
  if (k === "offline" || k === "fora do ar" || k === "inativo" || k === "desligado") return "offline";
  return "operational";
}

function normalizeCiCriticality(raw: string | null): CiCriticality {
  const k = foldKey(raw);
  if (k === "critical" || k === "critica" || k === "critico") return "critical";
  if (k === "high" || k === "alta" || k === "alto") return "high";
  if (k === "low" || k === "baixa" || k === "baixo") return "low";
  return "medium";
}

function normalizeCiLifecycleStatus(raw: string | null): CiLifecycleStatus {
  const k = foldKey(raw);
  if (k === "planned" || k === "planejado") return "planned";
  if (k === "inactive" || k === "inativo" || k === "inativa") return "inactive";
  if (k === "retired" || k === "aposentado" || k === "descomissionado") return "retired";
  if (k === "archived" || k === "arquivado") return "archived";
  return "active";
}

function normalizeSoftwareCategory(raw: string | null): SoftwareCategory {
  const k = foldKey(raw);
  if (!k) return "productivity";
  if (k === "corporate" || k.includes("corporativ")) return "corporate";
  if (k === "productivity" || k.includes("produtiv") || k.includes("colabora") || k.includes("office")) return "productivity";
  if (k === "operating_system" || k.includes("sistema operacional") || k === "so" || k === "os") return "operating_system";
  if (k === "database" || k.includes("banco de dados") || k === "bd") return "database";
  if (k === "enterprise_app" || k.includes("erp") || k.includes("corporativa") || k.includes("empresarial")) return "enterprise_app";
  if (k === "security" || k.includes("seguranc") || k.includes("antivirus")) return "security";
  if (k === "development" || k.includes("desenvolv") || k.includes("programac")) return "development";
  if (k === "infrastructure" || k.includes("infraestrut")) return "infrastructure";
  if (k === "communication" || k.includes("comunicac")) return "communication";
  if (k === "admin_tool" || k.includes("administrac") || k.includes("ferramenta admin")) return "admin_tool";
  if (k === "saas" || k.includes("nuvem") || k === "cloud") return "saas";
  if (k === "other" || k.includes("outr")) return "other";
  return "other";
}

function normalizeAssetPatrimonialStatus(raw: string | null): AssetPatrimonialStatus {
  const k = foldKey(raw);
  if (k === "inactive" || k === "inativo") return "inactive";
  if (k === "written_off" || k === "baixado" || k === "baixa") return "written_off";
  if (k === "disposed" || k === "descartado") return "disposed";
  return "active";
}

function normalizeAssetUsageStatus(raw: string | null): AssetUsageStatus {
  const k = foldKey(raw);
  if (k === "available" || k === "disponivel") return "available";
  if (k === "maintenance" || k === "manutencao") return "maintenance";
  if (k === "reserved" || k === "reservado") return "reserved";
  if (k === "returned" || k === "devolvido") return "returned";
  if (k === "disposed" || k === "descartado") return "disposed";
  return "in_use";
}

function normalizeAssetLifecycleStatus(raw: string | null): AssetLifecycleStatus {
  const k = foldKey(raw);
  if (k === "requested" || k === "solicitado") return "requested";
  if (k === "in_approval" || k === "em aprovacao") return "in_approval";
  if (k === "awaiting_purchase" || k === "aguardando compra") return "awaiting_purchase";
  if (k === "purchased" || k === "comprado") return "purchased";
  if (k === "received" || k === "recebido") return "received";
  if (k === "in_preparation" || k === "em preparacao") return "in_preparation";
  if (k === "available" || k === "disponivel") return "available";
  if (k === "in_maintenance" || k === "em manutencao" || k === "manutencao") return "in_maintenance";
  if (k === "in_stock" || k === "em estoque" || k === "estoque") return "in_stock";
  if (k === "in_transfer" || k === "em transferencia") return "in_transfer";
  if (k === "returned" || k === "devolvido") return "returned";
  if (k === "awaiting_disposal" || k === "aguardando descarte") return "awaiting_disposal";
  if (k === "disposed" || k === "descartado") return "disposed";
  if (k === "written_off" || k === "baixado") return "written_off";
  return "in_use";
}

export const cmdbCreateCiTool: AiWriteToolDefinition = {
  name: "cmdb.create_ci",
  module: "cmdb",
  label: "Criar Configuration Item (CMDB)",
  description: "Prepara criação de novo CI na CMDB (servidor, equipamento de rede, workstation, aplicação, banco, etc.).",
  requiredPermission: "cmdb:write",
  allowedParams: ["name", "code", "ciTypeSlug", "environment", "operationalStatus", "criticality", "location", "manufacturer", "model", "description"],
  async prepare(_ctx, args) {
    const name = readStr(args.name, 160);
    if (!name) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o nome do Configuration Item que deseja criar.",
        missingFields: ["name"],
      };
    }

    const types = await listCiTypes();
    const slug = readStr(args.ciTypeSlug, 64)?.toLowerCase() ?? "server";
    const matchedType =
      types.find((t) => t.slug.toLowerCase() === slug) ??
      types.find((t) => t.slug === "hardware") ??
      types[0];

    if (!matchedType) {
      return { ok: false, needsClarification: false, error: "Nenhum tipo de CI cadastrado na plataforma." };
    }

    const code =
      readStr(args.code, 40) ??
      `CI-${name.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8)}-${Date.now().toString(36).toUpperCase().slice(-4)}`;

    const proposedPayload = {
      name,
      code,
      ciTypeId: matchedType.id,
      ciTypeName: matchedType.name,
      environment: normalizeCiEnvironment(readStr(args.environment, 40)),
      operationalStatus: normalizeCiOperationalStatus(readStr(args.operationalStatus, 40)),
      lifecycleStatus: normalizeCiLifecycleStatus(readStr(args.lifecycleStatus, 40)),
      criticality: normalizeCiCriticality(readStr(args.criticality, 40)),
      location: readStr(args.location, 160) ?? undefined,
      manufacturer: readStr(args.manufacturer, 120) ?? undefined,
      model: readStr(args.model, 120) ?? undefined,
      description: readStr(args.description, 500) ?? undefined,
    };

    return {
      ok: true,
      module: "cmdb",
      operationType: "cmdb.create_ci",
      operationLabel: `Criar CI ${code} (${name})`,
      targetRecordId: null,
      targetRecordLabel: `${code} — ${name}`,
      currentValues: null,
      proposedPayload,
      changedFields: Object.keys(proposedPayload),
      warnings: [],
      consequences: [`Novo registro será criado na CMDB como tipo "${matchedType.name}".`],
    };
  },
  async execute(_ctx, _targetId, payload) {
    const res = await createConfigurationItemAction({
      name: String(payload.name),
      code: String(payload.code),
      ciTypeId: String(payload.ciTypeId),
      operationalStatus: payload.operationalStatus as CiOperationalStatus,
      lifecycleStatus: payload.lifecycleStatus as CiLifecycleStatus,
      environment: payload.environment as CiEnvironment,
      criticality: payload.criticality as CiCriticality,
      location: payload.location ? String(payload.location) : undefined,
      manufacturer: payload.manufacturer ? String(payload.manufacturer) : undefined,
      model: payload.model ? String(payload.model) : undefined,
      description: payload.description ? String(payload.description) : undefined,
      externalNetworkExposed: false,
    });
    if (!res.ok) return { ok: false, message: res.error ?? "Erro ao criar CI.", error: res.error ?? "Erro ao criar CI." };
    return {
      ok: true,
      resultRecordId: res.ciId,
      resultHref: `/cmdb/${res.ciId}`,
      message: `CI "${payload.name}" criado com sucesso.`,
    };
  },
};

export const cmdbUpdateCiStatusTool: AiWriteToolDefinition = {
  name: "cmdb.update_ci_status",
  module: "cmdb",
  label: "Atualizar Status de CI (CMDB)",
  description: "Altera o status operacional ou ciclo de vida de um CI existente na CMDB.",
  requiredPermission: "cmdb:write",
  allowedParams: ["ciCodeOrName", "operationalStatus", "lifecycleStatus"],
  async prepare(ctx, args) {
    const query = readStr(args.ciCodeOrName, 120);
    if (!query) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o código ou nome do CI que deseja atualizar.",
        missingFields: ["ciCodeOrName"],
      };
    }

    const cis = await listConfigurationItems(ctx.organizationId);
    const matched = cis.find(
      (c) =>
        c.code.toLowerCase() === query.toLowerCase() ||
        c.name.toLowerCase() === query.toLowerCase() ||
        c.name.toLowerCase().includes(query.toLowerCase())
    );

    if (!matched) {
      return { ok: false, needsClarification: true, error: `CI "${query}" não encontrado nesta organização.` };
    }

    const rawOp = readStr(args.operationalStatus, 40);
    const rawLife = readStr(args.lifecycleStatus, 40);
    const nextOp = rawOp ? normalizeCiOperationalStatus(rawOp) : matched.operationalStatus;
    const nextLife = rawLife ? normalizeCiLifecycleStatus(rawLife) : matched.lifecycleStatus;

    const proposedPayload = {
      operationalStatus: nextOp,
      lifecycleStatus: nextLife,
    };

    return {
      ok: true,
      module: "cmdb",
      operationType: "cmdb.update_ci_status",
      operationLabel: `Atualizar status de ${matched.code}`,
      targetRecordId: matched.id,
      targetRecordLabel: `${matched.code} — ${matched.name}`,
      currentValues: {
        operationalStatus: matched.operationalStatus,
        lifecycleStatus: matched.lifecycleStatus,
      },
      proposedPayload,
      changedFields: ["operationalStatus", "lifecycleStatus"],
      warnings: nextOp === "offline" ? ["Marcar CI como offline pode impactar alertas e serviços dependentes."] : [],
      consequences: [`Status do CI ${matched.code} será atualizado.`],
    };
  },
  async execute(_ctx, targetId, payload) {
    if (!targetId) return { ok: false, message: "CI alvo ausente.", error: "CI alvo ausente." };
    const res = await updateCiStatusAction(targetId, {
      operationalStatus: payload.operationalStatus as CiOperationalStatus,
      lifecycleStatus: payload.lifecycleStatus as CiLifecycleStatus,
    });
    if (!res.ok) return { ok: false, message: res.error, error: res.error };
    return {
      ok: true,
      resultRecordId: targetId,
      resultHref: `/cmdb/${targetId}`,
      message: "Status do CI atualizado com sucesso.",
    };
  },
};

export const cmdbUpdateCiTool: AiWriteToolDefinition = {
  name: "cmdb.update_ci",
  module: "cmdb",
  label: "Atualizar Dados de CI (CMDB)",
  description:
    "Prepara a atualização de nome, ambiente, criticidade, localização, fabricante, modelo ou descrição de um Configuration Item existente.",
  requiredPermission: "cmdb:write",
  allowedParams: [
    "ciCodeOrName",
    "name",
    "environment",
    "criticality",
    "operationalStatus",
    "lifecycleStatus",
    "location",
    "description",
  ],
  async prepare(ctx, args) {
    const query = readStr(args.ciCodeOrName, 120);
    if (!query) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o código ou nome atual do CI que deseja alterar.",
        missingFields: ["ciCodeOrName"],
      };
    }

    const cis = await listConfigurationItems(ctx.organizationId);
    const matched = cis.find(
      (c) =>
        c.code.toLowerCase() === query.toLowerCase() ||
        c.name.toLowerCase() === query.toLowerCase() ||
        c.name.toLowerCase().includes(query.toLowerCase())
    );

    if (!matched) {
      return {
        ok: false,
        needsClarification: true,
        error: `CI "${query}" não encontrado nesta organização.`,
      };
    }

    const nextName = readStr(args.name, 160) ?? matched.name;
    const rawEnv = readStr(args.environment, 40);
    const rawCrit = readStr(args.criticality, 40);
    const rawOp = readStr(args.operationalStatus, 40);
    const rawLife = readStr(args.lifecycleStatus, 40);
    const nextLocation = readStr(args.location, 160) ?? matched.location ?? undefined;
    const nextDescription = readStr(args.description, 500) ?? undefined;

    const proposedPayload = {
      name: nextName,
      code: matched.code,
      ciTypeId: matched.ciTypeId,
      environment: rawEnv ? normalizeCiEnvironment(rawEnv) : matched.environment,
      criticality: rawCrit ? normalizeCiCriticality(rawCrit) : matched.criticality,
      operationalStatus: rawOp
        ? normalizeCiOperationalStatus(rawOp)
        : matched.operationalStatus,
      lifecycleStatus: rawLife
        ? normalizeCiLifecycleStatus(rawLife)
        : matched.lifecycleStatus,
      location: nextLocation,
      description: nextDescription,
    };

    const currentValues = {
      name: matched.name,
      environment: matched.environment,
      criticality: matched.criticality,
      operationalStatus: matched.operationalStatus,
      lifecycleStatus: matched.lifecycleStatus,
      location: matched.location ?? null,
    };

    const changedFields: string[] = (
      Object.keys(currentValues) as Array<keyof typeof currentValues>
    ).filter((k) => String(proposedPayload[k] ?? "") !== String(currentValues[k] ?? ""));
    if (nextDescription) changedFields.push("description");

    return {
      ok: true,
      module: "cmdb",
      operationType: "cmdb.update_ci",
      operationLabel: `Atualizar CI ${matched.code} (${nextName})`,
      targetRecordId: matched.id,
      targetRecordLabel: `${matched.code} — ${matched.name}`,
      currentValues,
      proposedPayload,
      changedFields: changedFields.length > 0 ? changedFields : ["name"],
      warnings: [],
      consequences: [`Dados do CI ${matched.code} serão atualizados na CMDB.`],
    };
  },
  async execute(_ctx, targetId, payload) {
    if (!targetId) {
      return { ok: false, message: "CI alvo ausente.", error: "CI alvo ausente." };
    }
    const res = await updateConfigurationItemAction(targetId, {
      name: String(payload.name),
      code: String(payload.code),
      ciTypeId: String(payload.ciTypeId),
      environment: payload.environment as CiEnvironment,
      criticality: payload.criticality as CiCriticality,
      operationalStatus: payload.operationalStatus as CiOperationalStatus,
      lifecycleStatus: payload.lifecycleStatus as CiLifecycleStatus,
      location: payload.location ? String(payload.location) : undefined,
      description: payload.description ? String(payload.description) : undefined,
      externalNetworkExposed: false,
    });
    if (!res.ok) {
      return {
        ok: false,
        message: res.error ?? "Erro ao atualizar CI.",
        error: res.error ?? "Erro ao atualizar CI.",
      };
    }
    return {
      ok: true,
      resultRecordId: targetId,
      resultHref: `/cmdb/${targetId}`,
      message: `CI "${String(payload.name)}" atualizado com sucesso.`,
    };
  },
};

export const cmdbCreateRelationshipTool: AiWriteToolDefinition = {
  name: "cmdb.create_relationship",
  module: "cmdb",
  label: "Criar Relacionamento entre CIs",
  description: "Cria relacionamento direcionado entre dois CIs da mesma organização.",
  requiredPermission: "cmdb:write",
  allowedParams: ["sourceCi", "targetCi", "relationshipType", "description"],
  async prepare(ctx, args) {
    const srcQ = readStr(args.sourceCi, 120);
    const tgtQ = readStr(args.targetCi, 120);
    if (!srcQ || !tgtQ) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o CI de origem e o CI de destino para criar o relacionamento.",
        missingFields: ["sourceCi", "targetCi"],
      };
    }

    const cis = await listConfigurationItems(ctx.organizationId);
    const src = cis.find((c) => c.code.toLowerCase() === srcQ.toLowerCase() || c.name.toLowerCase() === srcQ.toLowerCase());
    const tgt = cis.find((c) => c.code.toLowerCase() === tgtQ.toLowerCase() || c.name.toLowerCase() === tgtQ.toLowerCase());

    if (!src || !tgt) {
      return { ok: false, needsClarification: true, error: "Um ou ambos os CIs não foram encontrados nesta organização." };
    }
    if (src.id === tgt.id) {
      return { ok: false, needsClarification: false, error: "Autorrelacionamento não é permitido na CMDB." };
    }

    const relType = (readStr(args.relationshipType, 40) ?? "depends_on") as CiRelationshipType;
    const proposedPayload = {
      sourceCiId: src.id,
      targetCiId: tgt.id,
      relationshipType: relType,
      description: readStr(args.description, 255) ?? undefined,
    };

    return {
      ok: true,
      module: "cmdb",
      operationType: "cmdb.create_relationship",
      operationLabel: `Relacionar ${src.code} -> ${tgt.code}`,
      targetRecordId: src.id,
      targetRecordLabel: `${src.code} (${relType}) ${tgt.code}`,
      currentValues: null,
      proposedPayload,
      changedFields: ["sourceCiId", "targetCiId", "relationshipType"],
      warnings: [],
      consequences: [`Será criado vínculo "${relType}" entre ${src.code} e ${tgt.code}.`],
    };
  },
  async execute(_ctx, _targetId, payload) {
    const res = await createCiRelationshipsBatchAction({
      sourceCiId: String(payload.sourceCiId),
      targetCiIds: [String(payload.targetCiId)],
      relationshipType: payload.relationshipType as CiRelationshipType,
      description: payload.description ? String(payload.description) : undefined,
    });
    if (!res.ok) return { ok: false, message: res.error, error: res.error };
    return {
      ok: true,
      resultRecordId: String(payload.sourceCiId),
      resultHref: `/cmdb/${payload.sourceCiId}`,
      message: "Relacionamento entre CIs criado com sucesso.",
    };
  },
};

export const assetsCreateAssetTool: AiWriteToolDefinition = {
  name: "assets.create_asset",
  module: "assets",
  label: "Cadastrar Ativo (ITAM)",
  description: "Prepara o cadastro de um novo ativo patrimonial no módulo ITAM (sem inventar valores financeiros).",
  requiredPermission: "assets:write",
  allowedParams: ["name", "assetTag", "categorySlug", "manufacturer", "model", "serialNumber", "department", "description"],
  async prepare(_ctx, args) {
    const name = readStr(args.name, 160);
    if (!name) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o nome do ativo patrimonial.",
        missingFields: ["name"],
      };
    }

    const categories = await listAssetCategories();
    const catSlug = readStr(args.categorySlug, 64)?.toLowerCase();
    const cat =
      (catSlug ? categories.find((c) => c.slug.toLowerCase() === catSlug) : undefined) ??
      categories[0];

    if (!cat) {
      return { ok: false, needsClarification: false, error: "Nenhuma categoria de ativo encontrada." };
    }

    const assetTag =
      readStr(args.assetTag, 40) ??
      `AST-${Date.now().toString(36).toUpperCase().slice(-6)}`;

    const proposedPayload = {
      name,
      assetTag,
      categoryId: cat.id,
      categoryName: cat.name,
      manufacturer: readStr(args.manufacturer, 120) ?? undefined,
      model: readStr(args.model, 120) ?? undefined,
      serialNumber: readStr(args.serialNumber, 120) ?? undefined,
      department: readStr(args.department, 120) ?? undefined,
      description: readStr(args.description, 400) ?? undefined,
    };

    return {
      ok: true,
      module: "assets",
      operationType: "assets.create_asset",
      operationLabel: `Cadastrar Ativo ${assetTag} (${name})`,
      targetRecordId: null,
      targetRecordLabel: `${assetTag} — ${name}`,
      currentValues: null,
      proposedPayload,
      changedFields: Object.keys(proposedPayload),
      warnings: ["Campos financeiros e notas fiscais não informados permanecerão em branco."],
      consequences: [`Novo ativo patrimonial será registrado na categoria "${cat.name}".`],
    };
  },
  async execute(_ctx, _targetId, payload) {
    const res = await createAssetAction({
      name: String(payload.name),
      assetTag: String(payload.assetTag),
      categoryId: String(payload.categoryId),
      manufacturer: payload.manufacturer ? String(payload.manufacturer) : undefined,
      model: payload.model ? String(payload.model) : undefined,
      serialNumber: payload.serialNumber ? String(payload.serialNumber) : undefined,
      department: payload.department ? String(payload.department) : undefined,
      description: payload.description ? String(payload.description) : undefined,
      hasWarranty: false,
      patrimonialStatus: "active" as AssetPatrimonialStatus,
      usageStatus: "in_use" as AssetUsageStatus,
      lifecycleStatus: "in_use" as AssetLifecycleStatus,
    });
    if (!res.ok) return { ok: false, message: res.error ?? "Erro ao criar ativo.", error: res.error ?? "Erro ao criar ativo." };
    return {
      ok: true,
      resultRecordId: res.assetId,
      resultHref: `/assets/${res.assetId}`,
      message: `Ativo "${payload.name}" cadastrado com sucesso.`,
    };
  },
};

export const assetsUpdateAssetTool: AiWriteToolDefinition = {
  name: "assets.update_asset",
  module: "assets",
  label: "Atualizar Ativo Patrimonial (ITAM)",
  description:
    "Prepara a alteração de nome, departamento, fabricante, modelo, número de série, status de uso, status patrimonial, ciclo de vida ou descrição de um ativo já cadastrado.",
  requiredPermission: "assets:write",
  allowedParams: [
    "assetTagOrName",
    "name",
    "manufacturer",
    "model",
    "serialNumber",
    "department",
    "patrimonialStatus",
    "usageStatus",
    "lifecycleStatus",
    "description",
  ],
  async prepare(ctx, args) {
    const query = readStr(args.assetTagOrName, 120) ?? readStr(args.name, 160);
    if (!query) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe a tag patrimonial (Asset Tag) ou nome atual do ativo que deseja alterar.",
        missingFields: ["assetTagOrName"],
      };
    }

    const assets = await listAssets(ctx.organizationId);
    const matched = assets.find(
      (a) =>
        a.assetTag.toLowerCase() === query.toLowerCase() ||
        a.name.toLowerCase() === query.toLowerCase() ||
        a.name.toLowerCase().includes(query.toLowerCase())
    );

    if (!matched) {
      return {
        ok: false,
        needsClarification: true,
        error: `Ativo "${query}" não encontrado nesta organização.`,
      };
    }

    const nextName = readStr(args.name, 160) ?? matched.name;
    const nextManufacturer = readStr(args.manufacturer, 120) ?? matched.manufacturer ?? undefined;
    const nextModel = readStr(args.model, 120) ?? matched.model ?? undefined;
    const nextSerial = readStr(args.serialNumber, 120) ?? matched.serialNumber ?? undefined;
    const nextDepartment = readStr(args.department, 120) ?? matched.department ?? undefined;
    const nextDescription = readStr(args.description, 400) ?? matched.description ?? undefined;

    const rawPat = readStr(args.patrimonialStatus, 40);
    const rawUsage = readStr(args.usageStatus, 40);
    const rawLife = readStr(args.lifecycleStatus, 40);

    const nextPat = rawPat
      ? normalizeAssetPatrimonialStatus(rawPat)
      : matched.patrimonialStatus;
    const nextUsage = rawUsage
      ? normalizeAssetUsageStatus(rawUsage)
      : matched.usageStatus;
    const nextLife = rawLife
      ? normalizeAssetLifecycleStatus(rawLife)
      : matched.lifecycleStatus;

    const currentValues = {
      name: matched.name,
      manufacturer: matched.manufacturer ?? null,
      model: matched.model ?? null,
      serialNumber: matched.serialNumber ?? null,
      department: matched.department ?? null,
      patrimonialStatus: matched.patrimonialStatus,
      usageStatus: matched.usageStatus,
      lifecycleStatus: matched.lifecycleStatus,
    };

    const proposedPayload = {
      name: nextName,
      assetTag: matched.assetTag,
      categoryId: matched.categoryId,
      manufacturer: nextManufacturer,
      model: nextModel,
      serialNumber: nextSerial,
      department: nextDepartment,
      description: nextDescription,
      patrimonialStatus: nextPat,
      usageStatus: nextUsage,
      lifecycleStatus: nextLife,
    };

    const changedFields: string[] = (
      Object.keys(currentValues) as Array<keyof typeof currentValues>
    ).filter((k) => String(proposedPayload[k] ?? "") !== String(currentValues[k] ?? ""));
    if (nextDescription !== matched.description) changedFields.push("description");

    return {
      ok: true,
      module: "assets",
      operationType: "assets.update_asset",
      operationLabel: `Atualizar Ativo ${matched.assetTag} (${nextName})`,
      targetRecordId: matched.id,
      targetRecordLabel: `${matched.assetTag} — ${matched.name}`,
      currentValues,
      proposedPayload,
      changedFields: changedFields.length > 0 ? changedFields : ["name"],
      warnings: [],
      consequences: [`Dados do ativo ${matched.assetTag} serão atualizados em IT Asset Management.`],
    };
  },
  async execute(_ctx, targetId, payload) {
    if (!targetId) {
      return { ok: false, message: "Ativo ausente.", error: "Ativo ausente." };
    }
    const res = await updateAssetAction(targetId, {
      name: String(payload.name),
      assetTag: String(payload.assetTag),
      categoryId: String(payload.categoryId),
      manufacturer: payload.manufacturer ? String(payload.manufacturer) : undefined,
      model: payload.model ? String(payload.model) : undefined,
      serialNumber: payload.serialNumber ? String(payload.serialNumber) : undefined,
      department: payload.department ? String(payload.department) : undefined,
      description: payload.description ? String(payload.description) : undefined,
      hasWarranty: false,
      patrimonialStatus: normalizeAssetPatrimonialStatus(String(payload.patrimonialStatus ?? "")),
      usageStatus: normalizeAssetUsageStatus(String(payload.usageStatus ?? "")),
      lifecycleStatus: normalizeAssetLifecycleStatus(String(payload.lifecycleStatus ?? "")),
    });
    if (!res.ok) {
      return {
        ok: false,
        message: res.error ?? "Erro ao atualizar ativo.",
        error: res.error ?? "Erro ao atualizar ativo.",
      };
    }
    return {
      ok: true,
      resultRecordId: targetId,
      resultHref: `/assets/${targetId}`,
      message: `Ativo "${String(payload.name)}" atualizado com sucesso.`,
    };
  },
};

export const assetsLinkCiTool: AiWriteToolDefinition = {
  name: "assets.link_ci",
  module: "assets",
  label: "Vincular Ativo a CI",
  description: "Associa um ativo patrimonial existente a um Configuration Item da CMDB.",
  requiredPermission: "assets:write",
  allowedParams: ["assetTagOrName", "ciCodeOrName"],
  async prepare(ctx, args) {
    const aQ =
      readStr(args.assetTagOrName, 120) ??
      readStr(args.assetTag, 120) ??
      readStr(args.assetName, 120);
    const cQ =
      readStr(args.ciCodeOrName, 120) ??
      readStr(args.ciCode, 120) ??
      readStr(args.ciName, 120);
    if (!aQ || !cQ) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o ativo e o CI que devem ser vinculados.",
        missingFields: ["assetTagOrName", "ciCodeOrName"],
      };
    }

    const [assets, cis] = await Promise.all([
      listAssets(ctx.organizationId),
      listConfigurationItems(ctx.organizationId),
    ]);
    const aLow = aQ.toLowerCase();
    const cLow = cQ.toLowerCase();
    const asset =
      assets.find((a) => a.assetTag.toLowerCase() === aLow || a.name.toLowerCase() === aLow) ??
      assets.find((a) => a.assetTag.toLowerCase().includes(aLow) || a.name.toLowerCase().includes(aLow));
    const ci =
      cis.find((c) => c.code.toLowerCase() === cLow || c.name.toLowerCase() === cLow) ??
      cis.find((c) => c.code.toLowerCase().includes(cLow) || c.name.toLowerCase().includes(cLow));

    if (!asset) {
      return { ok: false, needsClarification: true, error: `Ativo "${aQ}" não encontrado nesta organização.` };
    }
    if (!ci) {
      return { ok: false, needsClarification: true, error: `CI "${cQ}" não encontrado nesta organização.` };
    }

    return {
      ok: true,
      module: "assets",
      operationType: "assets.link_ci",
      operationLabel: `Vincular ${asset.assetTag} -> ${ci.code}`,
      targetRecordId: asset.id,
      targetRecordLabel: `${asset.assetTag} — ${asset.name}`,
      currentValues: { ciId: asset.ciId },
      proposedPayload: { ciId: ci.id, ciCode: ci.code },
      changedFields: ["ciId"],
      warnings: [],
      consequences: [`Ativo ${asset.assetTag} será vinculado ao CI ${ci.code}.`],
    };
  },
  async execute(_ctx, targetId, payload) {
    if (!targetId) return { ok: false, message: "Ativo ausente.", error: "Ativo ausente." };
    const res = await linkAssetToCiAction(targetId, String(payload.ciId));
    if (!res.ok) return { ok: false, message: res.error, error: res.error };
    return {
      ok: true,
      resultRecordId: targetId,
      resultHref: `/assets/${targetId}`,
      message: "Ativo vinculado ao CI com sucesso.",
    };
  },
};

export const samCreateSoftwareTool: AiWriteToolDefinition = {
  name: "sam.create_software_product",
  module: "sam",
  label: "Cadastrar Software no Catálogo (SAM)",
  description: "Prepara o cadastro de um produto de software no catálogo SAM.",
  requiredPermission: "sam:write",
  allowedParams: ["commercialName", "productName", "publisher", "category", "version", "description", "criticality"],
  async prepare(_ctx, args) {
    const commercialName = readStr(args.commercialName, 160) ?? readStr(args.productName, 160);
    const publisher = readStr(args.publisher, 160);
    if (!commercialName || !publisher) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o nome do software e o fabricante (publisher).",
        missingFields: ["commercialName", "publisher"],
      };
    }

    const proposedPayload = {
      commercialName,
      productName: readStr(args.productName, 160) ?? commercialName,
      publisher,
      category: normalizeSoftwareCategory(readStr(args.category, 64)),
      version: readStr(args.version, 64) ?? undefined,
      description: readStr(args.description, 400) ?? undefined,
      criticality: normalizeCiCriticality(readStr(args.criticality, 40)),
    };

    return {
      ok: true,
      module: "sam",
      operationType: "sam.create_software_product",
      operationLabel: `Cadastrar Software ${commercialName}`,
      targetRecordId: null,
      targetRecordLabel: `${commercialName} (${publisher})`,
      currentValues: null,
      proposedPayload,
      changedFields: Object.keys(proposedPayload),
      warnings: [],
      consequences: ["Produto será adicionado ao catálogo SAM."],
    };
  },
  async execute(_ctx, _targetId, payload) {
    const res = await createSoftwareProductAction({
      commercialName: String(payload.commercialName),
      productName: String(payload.productName),
      publisher: String(payload.publisher),
      category: normalizeSoftwareCategory(String(payload.category ?? "")),
      version: payload.version ? String(payload.version) : undefined,
      description: payload.description ? String(payload.description) : undefined,
      criticality: normalizeCiCriticality(String(payload.criticality ?? "")),
    });
    if (!res.ok) return { ok: false, message: res.error ?? "Erro ao cadastrar software.", error: res.error ?? "Erro ao cadastrar software." };
    return {
      ok: true,
      resultRecordId: res.productId,
      resultHref: "/software",
      message: `Software "${payload.commercialName}" cadastrado no catálogo SAM.`,
    };
  },
};

export const samUpdateSoftwareTool: AiWriteToolDefinition = {
  name: "sam.update_software_product",
  module: "sam",
  label: "Atualizar Software no Catálogo (SAM)",
  description:
    "Prepara a alteração de nome comercial, nome do produto, fabricante, categoria, versão, criticidade ou descrição de um software já existente no catálogo SAM.",
  requiredPermission: "sam:write",
  allowedParams: [
    "softwareNameOrQuery",
    "commercialName",
    "productName",
    "publisher",
    "category",
    "version",
    "description",
    "criticality",
  ],
  async prepare(ctx, args) {
    const query =
      readStr(args.softwareNameOrQuery, 160) ??
      readStr(args.commercialName, 160) ??
      readStr(args.productName, 160);
    if (!query) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o nome atual do software no catálogo SAM que deseja alterar.",
        missingFields: ["softwareNameOrQuery"],
      };
    }

    const sam = await listSoftwareData(ctx.organizationId);
    const matched = sam.products.find(
      (p) =>
        p.commercialName.toLowerCase() === query.toLowerCase() ||
        p.productName.toLowerCase() === query.toLowerCase() ||
        p.commercialName.toLowerCase().includes(query.toLowerCase()) ||
        p.productName.toLowerCase().includes(query.toLowerCase())
    );

    if (!matched) {
      return {
        ok: false,
        needsClarification: true,
        error: `Software "${query}" não encontrado no catálogo SAM desta organização.`,
      };
    }

    const nextCommercialName = readStr(args.commercialName, 160) ?? matched.commercialName;
    const nextProductName = readStr(args.productName, 160) ?? nextCommercialName;
    const nextPublisher = readStr(args.publisher, 160) ?? matched.publisher;
    const rawCategory = readStr(args.category, 64);
    const nextCategory = rawCategory
      ? normalizeSoftwareCategory(rawCategory)
      : matched.category;
    const nextVersion = readStr(args.version, 64) ?? matched.version ?? undefined;
    const nextDescription =
      readStr(args.description, 400) ?? matched.description ?? undefined;
    const rawCrit = readStr(args.criticality, 40);
    const nextCriticality = rawCrit
      ? normalizeCiCriticality(rawCrit)
      : matched.criticality;

    const currentValues = {
      commercialName: matched.commercialName,
      productName: matched.productName,
      publisher: matched.publisher,
      category: matched.category,
      version: matched.version ?? null,
      criticality: matched.criticality,
    };

    const proposedPayload = {
      commercialName: nextCommercialName,
      productName: nextProductName,
      publisher: nextPublisher,
      category: nextCategory,
      version: nextVersion,
      description: nextDescription,
      criticality: nextCriticality,
    };

    const changedFields: string[] = (
      Object.keys(currentValues) as Array<keyof typeof currentValues>
    ).filter((k) => String(proposedPayload[k] ?? "") !== String(currentValues[k] ?? ""));
    if (nextDescription !== matched.description) changedFields.push("description");

    return {
      ok: true,
      module: "sam",
      operationType: "sam.update_software_product",
      operationLabel: `Atualizar Software ${matched.commercialName} -> ${nextCommercialName}`,
      targetRecordId: matched.id,
      targetRecordLabel: `${matched.commercialName} (${matched.publisher})`,
      currentValues,
      proposedPayload,
      changedFields: changedFields.length > 0 ? changedFields : ["commercialName"],
      warnings: [],
      consequences: [`O registro do software "${matched.commercialName}" será atualizado no catálogo SAM.`],
    };
  },
  async execute(_ctx, targetId, payload) {
    if (!targetId) {
      return { ok: false, message: "Produto SAM ausente.", error: "Produto SAM ausente." };
    }
    const res = await updateSoftwareProductAction(targetId, {
      commercialName: String(payload.commercialName),
      productName: String(payload.productName),
      publisher: String(payload.publisher),
      category: normalizeSoftwareCategory(String(payload.category ?? "")),
      version: payload.version ? String(payload.version) : undefined,
      description: payload.description ? String(payload.description) : undefined,
      criticality: normalizeCiCriticality(String(payload.criticality ?? "")),
    });
    if (!res.ok) {
      return {
        ok: false,
        message: res.error ?? "Erro ao atualizar software.",
        error: res.error ?? "Erro ao atualizar software.",
      };
    }
    return {
      ok: true,
      resultRecordId: res.productId,
      resultHref: "/software",
      message: `Software "${String(payload.commercialName)}" atualizado com sucesso no catálogo SAM.`,
    };
  },
};

export const samCreateInstallationTool: AiWriteToolDefinition = {
  name: "sam.create_installation",
  module: "sam",
  label: "Registrar Instalação de Software (SAM)",
  description: "Associa um software do catálogo a um CI da organização.",
  requiredPermission: "sam:write",
  allowedParams: ["softwareName", "ciCodeOrName", "installedVersion"],
  async prepare(ctx, args) {
    const swQ =
      readStr(args.softwareName, 120) ??
      readStr(args.software, 120) ??
      readStr(args.productName, 120);
    const ciQ =
      readStr(args.ciCodeOrName, 120) ??
      readStr(args.ciCode, 120) ??
      readStr(args.ciName, 120);
    if (!swQ || !ciQ) {
      return {
        ok: false,
        needsClarification: true,
        error: "Informe o nome do software cadastrado e o CI de destino.",
        missingFields: ["softwareName", "ciCodeOrName"],
      };
    }

    const [sam, cis] = await Promise.all([
      listSoftwareData(ctx.organizationId),
      listConfigurationItems(ctx.organizationId),
    ]);

    const swLow = swQ.toLowerCase();
    const ciLow = ciQ.toLowerCase();
    const prod =
      sam.products.find(
        (p) => p.commercialName.toLowerCase() === swLow || p.productName.toLowerCase() === swLow
      ) ??
      sam.products.find(
        (p) => p.commercialName.toLowerCase().includes(swLow) || p.productName.toLowerCase().includes(swLow)
      );
    const ci =
      cis.find((c) => c.code.toLowerCase() === ciLow || c.name.toLowerCase() === ciLow) ??
      cis.find((c) => c.code.toLowerCase().includes(ciLow) || c.name.toLowerCase().includes(ciLow));

    if (!prod) {
      return { ok: false, needsClarification: true, error: `Software "${swQ}" não encontrado no catálogo SAM desta organização.` };
    }
    if (!ci) {
      return { ok: false, needsClarification: true, error: `CI "${ciQ}" não encontrado nesta organização.` };
    }

    return {
      ok: true,
      module: "sam",
      operationType: "sam.create_installation",
      operationLabel: `Registrar ${prod.commercialName} em ${ci.code}`,
      targetRecordId: prod.id,
      targetRecordLabel: `${prod.commercialName} -> ${ci.code}`,
      currentValues: null,
      proposedPayload: {
        productId: prod.id,
        ciId: ci.id,
        installedVersion: readStr(args.installedVersion, 64) ?? undefined,
        environment: ci.environment,
      },
      changedFields: ["productId", "ciId", "installedVersion"],
      warnings: ["Conformidade de licença deve ser validada posteriormente no módulo SAM."],
      consequences: [`Instalação será vinculada ao CI ${ci.code}.`],
    };
  },
  async execute(_ctx, _targetId, payload) {
    const res = await createInstallationAction({
      productId: String(payload.productId),
      ciId: String(payload.ciId),
      installedVersion: payload.installedVersion ? String(payload.installedVersion) : undefined,
      environment: payload.environment as CiEnvironment,
      source: "manual",
      status: "active",
    });
    if (!res.ok) return { ok: false, message: res.error, error: res.error };
    return {
      ok: true,
      resultHref: "/software",
      message: "Instalação de software registrada no SAM.",
    };
  },
};
