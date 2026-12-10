export type AiProviderId = "gemini" | "openai";

export interface AiModelCapabilities {
  id: string;
  label: string;
  provider: AiProviderId;
  maxContextTokens: number;
  maxOutputTokens: number;
  supportsTools: boolean;
  supportsJsonMode: boolean;
  supportsVision: boolean;
}

export interface AiUsageMetadata {
  inputTokens: number;
  outputTokens: number;
  cachedTokens: number;
  totalTokens: number;
  source: "provider_reported" | "internal_estimate";
}

export interface AiGatewayMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AiGatewayRequest {
  model: string;
  messages: AiGatewayMessage[];
  temperature?: number;
  maxOutputTokens?: number;
  responseFormat?: "text" | "json";
}

export type AiErrorCode =
  | "invalid_credentials"
  | "rate_limited"
  | "provider_unavailable"
  | "invalid_request"
  | "timeout"
  | "unknown_error";

export interface AiGatewayResponse {
  ok: true;
  provider: AiProviderId;
  model: string;
  content: string;
  finishReason: string | null;
  usage: AiUsageMetadata;
  latencyMs: number;
}

export interface AiGatewayError {
  ok: false;
  provider: AiProviderId;
  model: string;
  code: AiErrorCode;
  message: string;
  httpStatus: number | null;
  latencyMs: number;
}

export interface AiHealthResult {
  ok: boolean;
  status: "connected" | "unavailable" | "error";
  latencyMs: number;
  error?: string;
}

export interface AiProviderAdapter {
  readonly provider: AiProviderId;
  readonly displayName: string;
  listModels(): AiModelCapabilities[];
  validateConfig(model: string, apiKey: string): { ok: true } | { ok: false; error: string };
  checkHealth(apiKey: string, model: string): Promise<AiHealthResult>;
  generate(apiKey: string, request: AiGatewayRequest): Promise<AiGatewayResponse | AiGatewayError>;
}
