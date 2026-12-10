import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { generateOpaqueToken, sha256Hex } from "@/lib/agents/auth";
import { checkRateLimit, getClientIp } from "@/lib/agents/rate-limit";

function readNonEmptyString(
  obj: Record<string, unknown>,
  key: string,
  maxLen = 255
): string | null {
  const val = obj[key];
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLen) : null;
}

export async function POST(request: Request) {
  const rl = checkRateLimit(`activate:${getClientIp(request)}`, 20, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas de ativação. Aguarde antes de tentar novamente." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON inválido." }, { status: 400 });
  }

  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return NextResponse.json({ error: "Payload JSON inválido." }, { status: 400 });
  }

  const body = rawBody as Record<string, unknown>;
  const activationToken = readNonEmptyString(body, "activation_token", 256);
  const agentIdentifier = readNonEmptyString(body, "agent_identifier", 120);
  const hostname = readNonEmptyString(body, "hostname", 255);

  if (!activationToken || activationToken.length < 12) {
    return NextResponse.json({ error: "Token de ativação inválido." }, { status: 400 });
  }
  if (!agentIdentifier || agentIdentifier.length < 4) {
    return NextResponse.json({ error: "Identificador do agente inválido." }, { status: 400 });
  }
  if (!hostname) {
    return NextResponse.json({ error: "Hostname obrigatório." }, { status: 400 });
  }

  const osName = readNonEmptyString(body, "os_name", 120) ?? "Unknown";
  const osVersion = readNonEmptyString(body, "os_version", 120);
  const architecture = readNonEmptyString(body, "architecture", 64);
  const agentVersion = readNonEmptyString(body, "agent_version", 64) ?? "1.0.0";

  const admin = createSupabaseAdminClient();
  const tokenHash = sha256Hex(activationToken);
  const nowIso = new Date().toISOString();

  const { data: tokenRow, error: tokenErr } = await admin
    .from("agent_activation_tokens")
    .select("*")
    .eq("token_hash", tokenHash)
    .is("revoked_at", null)
    .gt("expires_at", nowIso)
    .maybeSingle();

  if (tokenErr || !tokenRow) {
    return NextResponse.json(
      { error: "Token de ativação inválido, revogado ou expirado." },
      { status: 401 }
    );
  }

  if (tokenRow.uses_count >= tokenRow.max_uses) {
    return NextResponse.json(
      { error: "Limite de usos deste token de ativação foi atingido." },
      { status: 401 }
    );
  }

  const { data: updatedToken, error: incErr } = await admin
    .from("agent_activation_tokens")
    .update({ uses_count: tokenRow.uses_count + 1 })
    .eq("id", tokenRow.id)
    .eq("uses_count", tokenRow.uses_count)
    .select("id")
    .maybeSingle();

  if (incErr || !updatedToken) {
    return NextResponse.json(
      { error: "Conflito ao consumir token de ativação. Tente novamente." },
      { status: 409 }
    );
  }

  const rawAgentToken = generateOpaqueToken("ecmdb_ag_", 32);
  const agentTokenHash = sha256Hex(rawAgentToken);

  const { data: existingAgent } = await admin
    .from("endpoint_agents")
    .select("id, collection_interval_minutes, collect_hardware, collect_network, collect_software")
    .eq("organization_id", tokenRow.organization_id)
    .eq("agent_identifier", agentIdentifier)
    .maybeSingle();

  let agentId: string;
  let policy = {
    collection_interval_minutes: 60,
    collect_hardware: true,
    collect_network: true,
    collect_software: true,
  };

  if (existingAgent) {
    const { data: updatedAgent, error: updErr } = await admin
      .from("endpoint_agents")
      .update({
        credential_hash: agentTokenHash,
        hostname,
        os_name: osName,
        os_version: osVersion,
        architecture,
        agent_version: agentVersion,
        status: "connected",
        last_seen_at: nowIso,
        last_error: null,
      })
      .eq("id", existingAgent.id)
      .select("id, collection_interval_minutes, collect_hardware, collect_network, collect_software")
      .single();

    if (updErr || !updatedAgent) {
      return NextResponse.json(
        { error: updErr?.message ?? "Falha ao reativar agente." },
        { status: 500 }
      );
    }

    agentId = updatedAgent.id;
    policy = {
      collection_interval_minutes: updatedAgent.collection_interval_minutes,
      collect_hardware: updatedAgent.collect_hardware,
      collect_network: updatedAgent.collect_network,
      collect_software: updatedAgent.collect_software,
    };
  } else {
    const { data: createdAgent, error: insErr } = await admin
      .from("endpoint_agents")
      .insert({
        organization_id: tokenRow.organization_id,
        activation_token_id: tokenRow.id,
        agent_identifier: agentIdentifier,
        credential_hash: agentTokenHash,
        hostname,
        os_name: osName,
        os_version: osVersion,
        architecture,
        agent_version: agentVersion,
        status: "connected",
        activated_at: nowIso,
        last_seen_at: nowIso,
      })
      .select("id, collection_interval_minutes, collect_hardware, collect_network, collect_software")
      .single();

    if (insErr || !createdAgent) {
      return NextResponse.json(
        { error: insErr?.message ?? "Falha ao registrar agente." },
        { status: 500 }
      );
    }

    agentId = createdAgent.id;
    policy = {
      collection_interval_minutes: createdAgent.collection_interval_minutes,
      collect_hardware: createdAgent.collect_hardware,
      collect_network: createdAgent.collect_network,
      collect_software: createdAgent.collect_software,
    };
  }

  await admin.from("audit_logs").insert({
    organization_id: tokenRow.organization_id,
    user_id: tokenRow.created_by,
    action: "agent.activated",
    entity_type: "endpoint_agent",
    entity_id: agentId,
    description: `Agente ${agentIdentifier} (${hostname}) ativado com sucesso.`,
    metadata: {
      hostname,
      os_name: osName,
      architecture,
      token_prefix: tokenRow.token_prefix,
    },
  });

  return NextResponse.json({
    ok: true,
    agent_id: agentId,
    agent_identifier: agentIdentifier,
    agent_token: rawAgentToken,
    organization_id: tokenRow.organization_id,
    policy,
  });
}
