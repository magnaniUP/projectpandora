import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/agents/rate-limit";
import { recordAuditLog } from "@/lib/audit";
import { transcribeGeminiAudio } from "@/lib/ai/adapters/gemini";
import {
  checkUserAiAuthorization,
  reserveAndFinalizeAiUsage,
  resolveProviderCredential,
} from "@/modules/ai/service";
import { resolveActiveProviderForChat } from "@/modules/ai/chat-queries";

const MAX_AUDIO_BYTES = 4 * 1024 * 1024; // 4 MB
const MAX_DURATION_SECONDS = 60;
const ALLOWED_MIME_PREFIXES = ["audio/webm", "audio/ogg", "audio/mp4", "audio/wav", "audio/mpeg"];

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const orgId = ctx.activeOrganization.id;
  const authCheck = await checkUserAiAuthorization(
    orgId,
    ctx.user.id,
    ctx.activeOrganization.role
  );
  if (!authCheck.authorized) {
    return NextResponse.json({ error: authCheck.reason }, { status: 403 });
  }

  const rl = checkRateLimit(`ai_voice_stt:${ctx.user.id}`, 20, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Muitas solicitações de voz em sequência. Aguarde alguns segundos." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Payload de áudio inválido." }, { status: 400 });
  }

  const audioFile = formData.get("audio");
  const languageRaw = formData.get("language");
  const durationRaw = formData.get("durationSeconds");
  const conversationIdRaw = formData.get("conversationId");

  if (!(audioFile instanceof Blob) || audioFile.size === 0) {
    return NextResponse.json({ error: "Nenhum áudio capturado." }, { status: 400 });
  }
  if (audioFile.size > MAX_AUDIO_BYTES) {
    return NextResponse.json(
      { error: "O áudio excede o limite máximo de 4 MB." },
      { status: 400 }
    );
  }

  const durationSeconds = Number(durationRaw ?? 0);
  if (Number.isFinite(durationSeconds) && durationSeconds > MAX_DURATION_SECONDS) {
    return NextResponse.json(
      { error: `A gravação excede o limite de ${MAX_DURATION_SECONDS} segundos.` },
      { status: 400 }
    );
  }

  const mimeBase = (audioFile.type || "audio/webm").split(";")[0].trim().toLowerCase();
  if (!ALLOWED_MIME_PREFIXES.includes(mimeBase)) {
    return NextResponse.json(
      { error: `Formato de áudio não suportado: ${mimeBase}.` },
      { status: 400 }
    );
  }

  const language =
    typeof languageRaw === "string" && languageRaw.trim()
      ? languageRaw.trim().slice(0, 16)
      : "pt-BR";

  // Usa o modelo Gemini ativo ou credencial Gemini configurada para a organização
  const activeProv = await resolveActiveProviderForChat(orgId);
  const geminiCred = await resolveProviderCredential(orgId, "gemini");
  if (!geminiCred.apiKey) {
    return NextResponse.json(
      {
        error:
          "Nenhuma credencial Gemini configurada para transcrição de áudio no backend.",
      },
      { status: 503 }
    );
  }

  const geminiModel =
    activeProv?.provider === "gemini" ? activeProv.model : "gemini-3.5-flash-lite";

  const arrayBuffer = await audioFile.arrayBuffer();
  const audioBase64 = Buffer.from(arrayBuffer).toString("base64");
  const estimatedTokens = Math.max(250, Math.ceil((durationSeconds || 5) * 35));
  const requestId = `voice_stt_${crypto.randomUUID()}`;

  const execution = await reserveAndFinalizeAiUsage({
    organizationId: orgId,
    userId: ctx.user.id,
    requestId,
    provider: "gemini",
    model: geminiModel,
    operationType: "voice_transcribe",
    estimatedTokens,
    run: async () =>
      transcribeGeminiAudio({
        apiKey: geminiCred.apiKey!,
        model: geminiModel,
        audioBase64,
        mimeType: mimeBase,
        language,
      }),
  });

  if (!execution.ok) {
    if (execution.blocked) {
      return NextResponse.json({ error: execution.error }, { status: 429 });
    }
    const errRes = execution.result as { message?: string; httpStatus?: number | null };
    return NextResponse.json(
      { error: errRes.message || "Falha ao transcrever o áudio." },
      { status: errRes.httpStatus === 429 ? 429 : 502 }
    );
  }

  const transcript = (execution.result as { content: string }).content.trim();

  await recordAuditLog({
    organizationId: orgId,
    userId: ctx.user.id,
    action: "AI_VOICE_TRANSCRIBED",
    entityType: "ai_conversation",
    entityId:
      typeof conversationIdRaw === "string" && conversationIdRaw ? conversationIdRaw : null,
    description: `Áudio transcrito em memória (${language}, ~${Math.round(durationSeconds || 0)}s, sem armazenamento permanente).`,
    metadata: {
      language,
      mimeType: mimeBase,
      durationSeconds: Math.round(durationSeconds || 0),
      model: geminiModel,
    },
  });

  return NextResponse.json({
    ok: true,
    transcript,
    language,
    provider: "gemini",
    model: geminiModel,
    accountingSource: "provider_reported",
  });
}
