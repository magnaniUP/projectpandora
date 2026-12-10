import { AI_MODEL_CATALOG } from "../catalog";
import type {
  AiErrorCode,
  AiGatewayError,
  AiGatewayRequest,
  AiGatewayResponse,
  AiHealthResult,
  AiProviderAdapter,
} from "../types";

const OPENAI_BASE_URL = "https://api.openai.com/v1";

function mapOpenAiErrorCode(status: number): AiErrorCode {
  if (status === 401 || status === 403) return "invalid_credentials";
  if (status === 429) return "rate_limited";
  if (status === 400) return "invalid_request";
  if (status >= 500) return "provider_unavailable";
  return "unknown_error";
}

export const openAiAdapter: AiProviderAdapter = {
  provider: "openai",
  displayName: "OpenAI",

  listModels() {
    return AI_MODEL_CATALOG.openai;
  },

  validateConfig(model: string, apiKey: string) {
    if (!model.trim()) return { ok: false, error: "Modelo OpenAI não informado." };
    if (!apiKey.trim() || !apiKey.trim().startsWith("sk-")) {
      return { ok: false, error: "Chave de API OpenAI deve iniciar com 'sk-'." };
    }
    return { ok: true };
  },

  async checkHealth(apiKey: string, model: string): Promise<AiHealthResult> {
    const start = Date.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const resp = await fetch(
        `${OPENAI_BASE_URL}/models/${encodeURIComponent(model)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${apiKey.trim()}`,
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
        error: err instanceof Error ? err.message : "Falha de rede ao contatar OpenAI.",
      };
    }
  },

  async generate(
    apiKey: string,
    request: AiGatewayRequest
  ): Promise<AiGatewayResponse | AiGatewayError> {
    const start = Date.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25000);
      const resp = await fetch(`${OPENAI_BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: request.model,
          messages: request.messages,
          temperature: request.temperature ?? 0.2,
          max_tokens: request.maxOutputTokens ?? 2048,
          ...(request.responseFormat === "json"
            ? { response_format: { type: "json_object" } }
            : {}),
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      const latencyMs = Date.now() - start;

      const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
      if (!resp.ok) {
        const errObj = data.error as { message?: string } | undefined;
        return {
          ok: false,
          provider: "openai",
          model: request.model,
          code: mapOpenAiErrorCode(resp.status),
          message: errObj?.message || `OpenAI retornou HTTP ${resp.status}.`,
          httpStatus: resp.status,
          latencyMs,
        };
      }

      const choices = Array.isArray(data.choices)
        ? (data.choices as Array<{
            finish_reason?: string;
            message?: { content?: string };
          }>)
        : [];
      const first = choices[0];

      const usage = (data.usage ?? {}) as {
        prompt_tokens?: number;
        completion_tokens?: number;
        total_tokens?: number;
        prompt_tokens_details?: { cached_tokens?: number };
      };

      const inputTokens = Number(usage.prompt_tokens ?? 0);
      const outputTokens = Number(usage.completion_tokens ?? 0);
      const cachedTokens = Number(usage.prompt_tokens_details?.cached_tokens ?? 0);
      const totalTokens = Number(usage.total_tokens ?? inputTokens + outputTokens);

      return {
        ok: true,
        provider: "openai",
        model: request.model,
        content: (first?.message?.content ?? "").trim(),
        finishReason: first?.finish_reason ?? null,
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
        provider: "openai",
        model: request.model,
        code: isAbort ? "timeout" : "provider_unavailable",
        message: err instanceof Error ? err.message : "Erro ao chamar OpenAI.",
        httpStatus: null,
        latencyMs: Date.now() - start,
      };
    }
  },
};
