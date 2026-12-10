import { geminiAdapter } from "./adapters/gemini";
import { openAiAdapter } from "./adapters/openai";
import type { AiProviderAdapter, AiProviderId } from "./types";

const ADAPTER_REGISTRY: Record<AiProviderId, AiProviderAdapter> = {
  gemini: geminiAdapter,
  openai: openAiAdapter,
};

export function getAiAdapter(provider: AiProviderId): AiProviderAdapter {
  const adapter = ADAPTER_REGISTRY[provider];
  if (!adapter) {
    throw new Error(`Provedor de IA não suportado: ${provider}`);
  }
  return adapter;
}

export function listRegisteredAdapters(): AiProviderAdapter[] {
  return Object.values(ADAPTER_REGISTRY);
}
