import type { AIProvider } from "@/types/database";

export interface NormalizedContentPartText {
  type: "text";
  text: string;
}

export interface NormalizedContentPartImage {
  type: "image";
  mimeType: string;
  base64Data: string;
}

export type NormalizedContentPart =
  | NormalizedContentPartText
  | NormalizedContentPartImage;

export interface NormalizedMessage {
  role: "system" | "user" | "assistant";
  content: string | NormalizedContentPart[];
}

export interface AdapterConfig {
  provider: AIProvider;
  apiKey: string;
  baseUrl: string;
  modelId: string;
  temperature: number;
  maxTokens: number;
  topP: number;
  systemPrompt?: string;
  streaming: boolean;
}

export interface StreamCallbacks {
  onToken: (token: string) => void;
  signal?: AbortSignal;
}

export interface ProviderModel {
  id: string;
  name: string;
  contextLength?: number;
  supportsVision?: boolean;
}

export interface ProviderMeta {
  id: AIProvider;
  label: string;
  shortLabel: string;
  defaultBaseUrl: string;
  baseUrlPlaceholder: string;
  apiKeyPlaceholder: string;
  supportsDynamicModels: boolean;
  supportsVision: boolean;
  supportsTopP: boolean;
  supportsStreaming: boolean;
  docsUrl: string;
  descriptionId: string;
  descriptionEn: string;
}

export interface AIProviderAdapter {
  readonly provider: AIProvider;
  streamChat(
    config: AdapterConfig,
    messages: NormalizedMessage[],
    callbacks: StreamCallbacks
  ): Promise<string>;
  listModels(baseUrl: string, apiKey: string): Promise<ProviderModel[]>;
  testConnection(
    config: AdapterConfig
  ): Promise<{ ok: boolean; latencyMs: number; message: string; model?: string }>;
}
