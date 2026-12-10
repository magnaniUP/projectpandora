import { AI_MODEL_CATALOG } from "../catalog";
import type {
  AiErrorCode,
  AiGatewayError,
  AiGatewayRequest,
  AiGatewayResponse,
  AiHealthResult,
  AiProviderAdapter,
} from "../types";

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

function mapGeminiErrorCode(status: number): AiErrorCode {
  if (status === 401 || status === 403 || status === 400) return "invalid_credentials";
  if (status === 429) return "rate_limited";
  if (status >= 500) return "provider_unavailable";
  return "unknown_error";
}

export const geminiAdapter: AiProviderAdapter = {
  provider: "gemini",
  displayName: "Google Gemini",

  listModels() {
    return AI_MODEL_CATALOG.gemini;
  },

  validateConfig(model: string, apiKey: string) {
    if (!model.trim()) return { ok: false, error: "Modelo Gemini não informado." };
    if (!apiKey.trim() || apiKey.trim().length < 16) {
      return { ok: false, error: "Chave de API Gemini inválida." };
    }
    return { ok: true };
  },

  async checkHealth(apiKey: string, model: string): Promise<AiHealthResult> {
    const start = Date.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const resp = await fetch(
        `${GEMINI_BASE_URL}/models/${encodeURIComponent(model)}`,
        {
          method: "GET",
          headers: {
            "x-goog-api-key": apiKey.trim(),
          },
          signal: controller.signal,
        }
      );
      clearTimeout(timer);
      const latencyMs = Date.now() - start;

      if (resp.ok) {
        return { ok: true, status: "connected", latencyMs };
      }

      const errBody = await resp.json().catch(() => null);
      const msg =
        (errBody && typeof errBody === "object" && "error" in errBody
          ? String((errBody as { error?: { message?: string } }).error?.message ?? "")
          : "") || `HTTP ${resp.status}`;

      return {
        ok: false,
        status: resp.status >= 500 ? "unavailable" : "error",
        latencyMs,
        error: msg,
      };
    } catch (err) {
      return {
        ok: false,
        status: "unavailable",
        latencyMs: Date.now() - start,
        error: err instanceof Error ? err.message : "Falha de rede ao contatar Gemini.",
      };
    }
  },

  async generate(
    apiKey: string,
    request: AiGatewayRequest
  ): Promise<AiGatewayResponse | AiGatewayError> {
    const start = Date.now();
    const systemText = request.messages
      .filter((m) => m.role === "system")
      .map((m) => m.content)
      .join("\n\n");

    const contents = request.messages
      .filter((m) => m.role !== "system")
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 25000);
        const resp = await fetch(
          `${GEMINI_BASE_URL}/models/${encodeURIComponent(request.model)}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey.trim(),
            },
            body: JSON.stringify({
              ...(systemText ? { systemInstruction: { parts: [{ text: systemText }] } } : {}),
              contents,
              generationConfig: {
                temperature: request.temperature ?? 0.2,
                maxOutputTokens: request.maxOutputTokens ?? 2048,
                ...(request.responseFormat === "json"
                  ? { responseMimeType: "application/json" }
                  : {}),
              },
            }),
            signal: controller.signal,
          }
        );
        clearTimeout(timer);
        const latencyMs = Date.now() - start;

        const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
        if (!resp.ok) {
          const errObj = data.error as { message?: string } | undefined;
          const rawMsg = errObj?.message || `Gemini retornou HTTP ${resp.status}.`;

          if (resp.status === 503 && attempt === 0) {
            await new Promise((r) => setTimeout(r, 1200));
            continue;
          }

          const friendlyMsg =
            resp.status === 503 || rawMsg.toLowerCase().includes("high demand")
              ? "O modelo de IA está passando por pico temporário de demanda no provedor. Aguarde alguns segundos e tente novamente."
              : rawMsg;

          return {
            ok: false,
            provider: "gemini",
            model: request.model,
            code: mapGeminiErrorCode(resp.status),
            message: friendlyMsg,
            httpStatus: resp.status,
            latencyMs,
          };
        }

        const candidates = Array.isArray(data.candidates)
          ? (data.candidates as Array<{
              finishReason?: string;
              content?: { parts?: Array<{ text?: string }> };
            }>)
          : [];
        const first = candidates[0];
        const text = (first?.content?.parts ?? [])
          .map((p) => p.text ?? "")
          .join("")
          .trim();

        const usageMeta = (data.usageMetadata ?? {}) as {
          promptTokenCount?: number;
          candidatesTokenCount?: number;
          cachedContentTokenCount?: number;
          totalTokenCount?: number;
        };

        const inputTokens = Number(usageMeta.promptTokenCount ?? 0);
        const outputTokens = Number(usageMeta.candidatesTokenCount ?? 0);
        const cachedTokens = Number(usageMeta.cachedContentTokenCount ?? 0);
        const totalTokens = Number(
          usageMeta.totalTokenCount ?? inputTokens + outputTokens
        );

        return {
          ok: true,
          provider: "gemini",
          model: request.model,
          content: text,
          finishReason: first?.finishReason ?? null,
          usage: {
            inputTokens,
            outputTokens,
            cachedTokens,
            totalTokens,
            source: "provider_reported",
          },
          latencyMs,
        };
      } catch (err) {
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 1000));
          continue;
        }
        const isAbort = err instanceof Error && err.name === "AbortError";
        return {
          ok: false,
          provider: "gemini",
          model: request.model,
          code: isAbort ? "timeout" : "provider_unavailable",
          message: err instanceof Error ? err.message : "Erro ao chamar Google Gemini.",
          httpStatus: null,
          latencyMs: Date.now() - start,
        };
      }
    }

    return {
      ok: false,
      provider: "gemini",
      model: request.model,
      code: "provider_unavailable",
      message: "O provedor de IA está temporariamente indisponível.",
      httpStatus: 503,
      latencyMs: Date.now() - start,
    };
  },
};

export async function transcribeGeminiAudio(params: {
  apiKey: string;
  model: string;
  audioBase64: string;
  mimeType: string;
  language: string;
}): Promise<AiGatewayResponse | AiGatewayError> {
  const start = Date.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    const resp = await fetch(
      `${GEMINI_BASE_URL}/models/${encodeURIComponent(params.model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": params.apiKey.trim(),
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `Transcreva fielmente o áudio falado no idioma ${params.language}. Retorne APENAS o texto transcrito, sem comentários, sem aspas e sem formatação extra. Se não houver fala inteligível ou houver apenas silêncio, retorne string vazia.`,
                },
                {
                  inlineData: {
                    mimeType: params.mimeType,
                    data: params.audioBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 1024,
          },
        }),
        signal: controller.signal,
      }
    );
    clearTimeout(timer);
    const latencyMs = Date.now() - start;

    const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
    if (!resp.ok) {
      const errObj = data.error as { message?: string } | undefined;
      return {
        ok: false,
        provider: "gemini",
        model: params.model,
        code: mapGeminiErrorCode(resp.status),
        message: errObj?.message || `Gemini retornou HTTP ${resp.status}.`,
        httpStatus: resp.status,
        latencyMs,
      };
    }

    const candidates = Array.isArray(data.candidates)
      ? (data.candidates as Array<{
          finishReason?: string;
          content?: { parts?: Array<{ text?: string }> };
        }>)
      : [];
    const first = candidates[0];
    const text = (first?.content?.parts ?? [])
      .map((p) => p.text ?? "")
      .join("")
      .trim();

    const usageMeta = (data.usageMetadata ?? {}) as {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
      cachedContentTokenCount?: number;
      totalTokenCount?: number;
    };

    const inputTokens = Number(usageMeta.promptTokenCount ?? 0);
    const outputTokens = Number(usageMeta.candidatesTokenCount ?? 0);
    const cachedTokens = Number(usageMeta.cachedContentTokenCount ?? 0);
    const totalTokens = Number(usageMeta.totalTokenCount ?? inputTokens + outputTokens);

    return {
      ok: true,
      provider: "gemini",
      model: params.model,
      content: text,
      finishReason: first?.finishReason ?? null,
      usage: {
        inputTokens,
        outputTokens,
        cachedTokens,
        totalTokens,
        source: "provider_reported",
      },
      latencyMs,
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      provider: "gemini",
      model: params.model,
      code: isAbort ? "timeout" : "provider_unavailable",
      message: err instanceof Error ? err.message : "Erro ao transcrever áudio no Gemini.",
      httpStatus: null,
      latencyMs: Date.now() - start,
    };
  }
}
