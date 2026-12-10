"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";

export async function createActivationTokenAction(input: {
  label: string;
  expiresHours: number;
  maxUses: number;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão ou organização ativa inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "discovery:manage")) {
    return { ok: false as const, error: "Sem permissão para gerar tokens." };
  }

  const label = input.label.trim();
  if (!label) return { ok: false as const, error: "Informe um rótulo." };

  const rawToken = `ecmdb_act_${crypto.randomBytes(20).toString("hex")}`;
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const tokenPrefix = rawToken.slice(0, 16);
  const expiresAt = new Date(
    Date.now() + Math.max(1, Math.min(720, input.expiresHours)) * 3600000
  ).toISOString();

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("agent_activation_tokens").insert({
    organization_id: orgId,
    token_hash: tokenHash,
    token_prefix: tokenPrefix,
    label,
    expires_at: expiresAt,
    max_uses: Math.max(1, Math.min(100, input.maxUses)),
    created_by: ctx.user.id,
  });

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "AGENT_TOKEN_CREATED",
    entityType: "agent_activation_token",
    description: `Token de ativação "${label}" (${tokenPrefix}...) gerado.`,
  });

  revalidatePath("/discovery");
  revalidatePath("/agents");
  return { ok: true as const, rawToken, expiresAt };
}

export async function revokeAgentAction(agentId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "discovery:manage")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("endpoint_agents")
    .update({ status: "revoked" })
    .eq("id", agentId)
    .eq("organization_id", orgId);

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "AGENT_REVOKED",
    entityType: "endpoint_agent",
    entityId: agentId,
    description: "Agente revogado administrativamente.",
  });

  revalidatePath("/discovery");
  revalidatePath("/agents");
  return { ok: true as const };
}

export async function revokeActivationTokenAction(tokenId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "discovery:manage")) {
    return { ok: false as const, error: "Sem permissão para revogar tokens." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from("agent_activation_tokens")
    .update({ revoked_at: nowIso })
    .eq("id", tokenId)
    .eq("organization_id", orgId)
    .is("revoked_at", null);

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "AGENT_TOKEN_REVOKED",
    entityType: "agent_activation_token",
    entityId: tokenId,
    description: "Token de ativação revogado administrativamente.",
  });

  revalidatePath("/discovery");
  revalidatePath("/agents");
  return { ok: true as const };
}

export async function updateAgentPolicyAction(input: {
  agentId: string;
  collectionIntervalMinutes: number;
  collectHardware: boolean;
  collectNetwork: boolean;
  collectSoftware: boolean;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida." };
  }
  if (!hasPermission(ctx.activeOrganization.role, "discovery:manage")) {
    return { ok: false as const, error: "Sem permissão." };
  }

  const orgId = ctx.activeOrganization.id;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("endpoint_agents")
    .update({
      collection_interval_minutes: Math.max(5, input.collectionIntervalMinutes),
      collect_hardware: input.collectHardware,
      collect_network: input.collectNetwork,
      collect_software: input.collectSoftware,
    })
    .eq("id", input.agentId)
    .eq("organization_id", orgId);

  if (error) return { ok: false as const, error: error.message };

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "AGENT_POLICY_UPDATED",
    entityType: "endpoint_agent",
    entityId: input.agentId,
    description: `Política de coleta atualizada (intervalo: ${input.collectionIntervalMinutes}m).`,
  });

  revalidatePath("/discovery");
  revalidatePath("/agents");
  return { ok: true as const };
}
