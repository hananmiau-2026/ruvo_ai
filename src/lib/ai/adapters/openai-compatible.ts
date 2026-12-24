import type { AIProvider } from "@/types/database";
import { getProviderMeta } from "../providers";
import { mapProviderHttpError } from "../errors";
import type {
  AdapterConfig,
  AIProviderAdapter,
  NormalizedMessage,
  ProviderModel,
  StreamCallbacks,
} from "../types";

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}

function buildOpenAIHeaders(provider: AIProvider, apiKey: string): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };

  if (provider === "openrouter") {
    headers["HTTP-Referer"] = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    headers["X-Title"] = "Ruvo AI Assistant";
  }

  return headers;
}

function formatOpenAIMessages(
  messages: NormalizedMessage[],
  systemPrompt?: string
): Array<Record<string, unknown>> {
  const formatted: Array<Record<string, unknown>> = [];

  if (systemPrompt && systemPrompt.trim()) {
    formatted.push({ role: "system", content: systemPrompt.trim() });
  }

  for (const msg of messages) {
    if (msg.role === "system" && systemPrompt?.trim()) continue;

    if (typeof msg.content === "string") {
      formatted.push({ role: msg.role, content: msg.content });
    } else {
      const parts = msg.content.map((part) => {
        if (part.type === "text") {
          return { type: "text", text: part.text };
        }
        return {
          type: "image_url",
          image_url: {
            url: `data:${part.mimeType};base64,${part.base64Data}`,
          },
        };
      });
      formatted.push({ role: msg.role, content: parts });
    }
  }

  return formatted;
}

export class OpenAICompatibleAdapter implements AIProviderAdapter {
  readonly provider: AIProvider;

  constructor(provider: AIProvider) {
    this.provider = provider;
  }

  async streamChat(
    config: AdapterConfig,
    messages: NormalizedMessage[],
    callbacks: StreamCallbacks
  ): Promise<string> {
    const meta = getProviderMeta(config.provider);
    const endpoint = `${normalizeBaseUrl(config.baseUrl)}/chat/completions`;

    // Note: Newer OpenAI reasoning models (o1/o3/gpt-5) may use max_completion_tokens
    const isReasoningOpenAI =
      config.provider === "openai" && /^(o1|o3|o4|gpt-5)/i.test(config.modelId);

    const payload: Record<string, unknown> = {
      model: config.modelId,
      messages: formatOpenAIMessages(messages, config.systemPrompt),
      stream: config.streaming,
    };

    if (isReasoningOpenAI) {
      payload.max_completion_tokens = config.maxTokens;
    } else {
      payload.temperature = config.temperature;
      payload.top_p = config.topP;
      payload.max_tokens = config.maxTokens;
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: buildOpenAIHeaders(config.provider, config.apiKey),
      body: JSON.stringify(payload),
      signal: callbacks.signal,
    });

    if (!res.ok) {
      const text = await res.text();
      throw mapProviderHttpError(meta.label, res.status, text);
    }

    if (!config.streaming || !res.body) {
      const data = await res.json();
      const content: string =
        data?.choices?.[0]?.message?.content ??
        data?.choices?.[0]?.text ??
        "";
      if (content) callbacks.onToken(content);
      return content;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let fullText = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line || line.startsWith(":")) continue;
          if (!line.startsWith("data:")) continue;

          const dataStr = line.slice(5).trim();
          if (dataStr === "[DONE]") {
            return fullText;
          }

          try {
            const parsed = JSON.parse(dataStr);
            const delta = parsed?.choices?.[0]?.delta;
            // Support content string or reasoning_content gracefully
            const chunk =
              typeof delta?.content === "string" ? delta.content : "";
            if (chunk) {
              fullText += chunk;
              callbacks.onToken(chunk);
            }
          } catch {
            // Skip malformed SSE JSON line
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    return fullText;
  }

  async listModels(baseUrl: string, apiKey: string): Promise<ProviderModel[]> {
    const meta = getProviderMeta(this.provider);
    const endpoint = `${normalizeBaseUrl(baseUrl)}/models`;

    const res = await fetch(endpoint, {
      method: "GET",
      headers: buildOpenAIHeaders(this.provider, apiKey),
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      const text = await res.text();
      throw mapProviderHttpError(meta.label, res.status, text);
    }

    const json = await res.json();
    const list = Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json?.models)
      ? json.models
      : [];

    const models: ProviderModel[] = list
      .filter((item: Record<string, unknown>) => typeof item?.id === "string")
      .map((item: Record<string, unknown>) => {
        const id = String(item.id);
        const name =
          typeof item.name === "string" && item.name.trim()
            ? item.name.trim()
            : id;
        const contextLength =
          typeof item.context_length === "number"
            ? item.context_length
            : undefined;
        return {
          id,
          name,
          contextLength,
        };
      })
      .sort((a: ProviderModel, b: ProviderModel) => a.id.localeCompare(b.id));

    return models;
  }

  async testConnection(config: AdapterConfig): Promise<{
    ok: boolean;
    latencyMs: number;
    message: string;
    model?: string;
  }> {
    const start = Date.now();
    const testConfig: AdapterConfig = {
      ...config,
      streaming: false,
      maxTokens: Math.min(config.maxTokens || 16, 24),
    };

    await this.streamChat(
      testConfig,
      [{ role: "user", content: "Balas dengan satu kata: OK" }],
      { onToken: () => {} }
    );

    return {
      ok: true,
      latencyMs: Date.now() - start,
      message: `Koneksi ke ${getProviderMeta(config.provider).label} berhasil!`,
      model: config.modelId,
    };
  }
}
