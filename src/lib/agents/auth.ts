import crypto from "crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

type EndpointAgentRow = Database["public"]["Tables"]["endpoint_agents"]["Row"];

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

export function generateOpaqueToken(prefix: string, bytes = 32): string {
  return `${prefix}${crypto.randomBytes(bytes).toString("hex")}`;
}

export type AgentAuthResult =
  | {
      ok: true;
      admin: ReturnType<typeof createSupabaseAdminClient>;
      agent: EndpointAgentRow;
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

const MAX_CLOCK_SKEW_SECONDS = 300;

export async function authenticateAgentRequest(
  request: Request
): Promise<AgentAuthResult> {
  const authHeader = request.headers.get("authorization") ?? "";
  const agentIdentifier = (request.headers.get("x-agent-id") ?? "").trim();
  const timestampHeader = (request.headers.get("x-timestamp") ?? "").trim();
  const nonceHeader = (request.headers.get("x-nonce") ?? "").trim();

  if (!authHeader.toLowerCase().startsWith("bearer ")) {
    return { ok: false, status: 401, error: "Token Bearer do agente ausente." };
  }

  const rawToken = authHeader.slice(7).trim();
  if (!rawToken || !agentIdentifier) {
    return {
      ok: false,
      status: 401,
      error: "Credenciais do agente incompletas (Bearer token ou X-Agent-Id).",
    };
  }

  if (!timestampHeader || !nonceHeader || nonceHeader.length < 12) {
    return {
      ok: false,
      status: 401,
      error: "Cabeçalhos anti-replay obrigatórios ausentes (X-Timestamp / X-Nonce).",
    };
  }

  const parsedTs = Number(timestampHeader);
  const tsMs = Number.isFinite(parsedTs)
    ? parsedTs > 1e12
      ? parsedTs
      : parsedTs * 1000
    : Date.parse(timestampHeader);

  if (!Number.isFinite(tsMs)) {
    return { ok: false, status: 401, error: "X-Timestamp inválido." };
  }

  const skewSeconds = Math.abs(Date.now() - tsMs) / 1000;
  if (skewSeconds > MAX_CLOCK_SKEW_SECONDS) {
    return {
      ok: false,
      status: 401,
      error: "Requisição expirada (janela máxima de 5 minutos).",
    };
  }

  const admin = createSupabaseAdminClient();
  const tokenHash = sha256Hex(rawToken);

  const { data: agent, error: agentErr } = await admin
    .from("endpoint_agents")
    .select("*")
    .eq("agent_identifier", agentIdentifier)
    .eq("credential_hash", tokenHash)
    .maybeSingle();

  if (agentErr || !agent) {
    return { ok: false, status: 401, error: "Agente não autenticado." };
  }

  if (agent.status === "revoked" || agent.status === "disabled") {
    return {
      ok: false,
      status: 403,
      error: `Agente com acesso ${agent.status === "revoked" ? "revogado" : "desabilitado"}.`,
    };
  }

  const { error: nonceErr } = await admin.from("agent_nonces").insert({
    agent_id: agent.id,
    nonce_hash: sha256Hex(nonceHeader.slice(0, 128)),
  });

  if (nonceErr) {
    return {
      ok: false,
      status: 401,
      error: "Nonce já utilizado ou inválido (proteção anti-replay).",
    };
  }

  return { ok: true, admin, agent };
}
