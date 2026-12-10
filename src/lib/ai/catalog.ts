import type { AiModelCapabilities, AiProviderId } from "./types";

export const AI_MODEL_CATALOG: Record<AiProviderId, AiModelCapabilities[]> = {
  gemini: [
    {
      id: "gemini-3.5-flash-lite",
      label: "Gemini 3.5 Flash-Lite",
      provider: "gemini",
      maxContextTokens: 1048576,
      maxOutputTokens: 65536,
      supportsTools: true,
      supportsJsonMode: true,
      supportsVision: true,
    },
    {
      id: "gemini-3.5-flash",
      label: "Gemini 3.5 Flash",
      provider: "gemini",
      maxContextTokens: 1048576,
      maxOutputTokens: 65536,
      supportsTools: true,
      supportsJsonMode: true,
      supportsVision: true,
    },
    {
      id: "gemini-3.8-flash",
      label: "Gemini 3.8 Flash",
      provider: "gemini",
      maxContextTokens: 1048576,
      maxOutputTokens: 65536,
      supportsTools: true,
      supportsJsonMode: true,
      supportsVision: true,
    },
    {
      id: "gemini-flash-latest",
      label: "Gemini Flash (Latest)",
      provider: "gemini",
      maxContextTokens: 1048576,
      maxOutputTokens: 65536,
      supportsTools: true,
      supportsJsonMode: true,
      supportsVision: true,
    },
  ],
  openai: [
    {
      id: "gpt-4o-mini",
      label: "GPT-4o Mini",
      provider: "openai",
      maxContextTokens: 128000,
      maxOutputTokens: 16384,
      supportsTools: true,
      supportsJsonMode: true,
      supportsVision: true,
    },
    {
      id: "gpt-4o",
      label: "GPT-4o",
      provider: "openai",
      maxContextTokens: 128000,
      maxOutputTokens: 16384,
      supportsTools: true,
      supportsJsonMode: true,
      supportsVision: true,
    },
    {
      id: "gpt-4.1-mini",
      label: "GPT-4.1 Mini",
      provider: "openai",
      maxContextTokens: 1047576,
      maxOutputTokens: 32768,
      supportsTools: true,
      supportsJsonMode: true,
      supportsVision: true,
    },
  ],
};

export function getModelCapabilities(
  provider: AiProviderId,
  modelId: string
): AiModelCapabilities | null {
  return AI_MODEL_CATALOG[provider].find((m) => m.id === modelId) ?? null;
}
