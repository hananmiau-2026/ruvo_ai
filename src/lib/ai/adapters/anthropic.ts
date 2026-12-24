import { mapProviderHttpError } from "../errors";
import type {
  AdapterConfig,
  AIProviderAdapter,
  NormalizedMessage,
  ProviderModel,
  StreamCallbacks,
} from "../types";

const ANTHROPIC_VERSION = "2023-06-01";

function normalizeAnthropicBase(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "").replace(/\/v1$/, "");
}

function buildHeaders(apiKey: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "x-api-key": apiKey,
    "anthropic-version": ANTHROPIC_VERSION,
  };
}

function formatAnthropicMessages(messages: NormalizedMessage[]): {
  system?: string;
  messages: Array<Record<string, unknown>>;
} {
  const systemParts: string[] = [];
  const out: Array<Record<string, unknown>> = [];

  for (const msg of messages) {
    if (msg.role === "system") {
      if (typeof msg.content === "string") {
        systemParts.push(msg.content);
      }
      continue;
    }

    if (typeof msg.content === "string") {
      out.push({ role: msg.role, content: msg.content });
    } else {
      const blocks = msg.content.map((part) => {
        if (part.type === "text") {
          return { type: "text", text: part.text };
        }
        return {
          type: "image",
          source: {
            type: "base64",
            media_type: part.mimeType,
            data: part.base64Data,
          },
        };
      });
      out.push({ role: msg.role, content: blocks });
    }
  }

  return {
    system: systemParts.length > 0 ? systemParts.join("\n\n") : undefined,
    messages: out,
  };
}

export class AnthropicAdapter implements AIProviderAdapter {
  readonly provider = "anthropic" as const;

  async streamChat(
    config: AdapterConfig,
    messages: NormalizedMessage[],
    callbacks: StreamCallbacks
  ): Promise<string> {
    const base = normalizeAnthropicBase(config.baseUrl);
    const endpoint = `${base}/v1/messages`;

    const formatted = formatAnthropicMessages(messages);
    const combinedSystem = [config.systemPrompt?.trim(), formatted.system]
      .filter(Boolean)
      .join("\n\n");

    const payload: Record<string, unknown> = {
      model: config.modelId,
      max_tokens: config.maxTokens,
      temperature: config.temperature,
      top_p: config.topP,
      stream: config.streaming,
      messages: formatted.messages,
    };

    if (combinedSystem) {
      payload.system = combinedSystem;
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: buildHeaders(config.apiKey),
      body: JSON.stringify(payload),
      signal: callbacks.signal,
    });

    if (!res.ok) {
      const text = await res.text();
      throw mapProviderHttpError("Anthropic Claude", res.status, text);
    }

    if (!config.streaming || !res.body) {
      const data = await res.json();
      const blocks = Array.isArray(data?.content) ? data.content : [];
      const text = blocks
        .filter((b: Record<string, unknown>) => b.type === "text")
        .map((b: Record<string, unknown>) => String(b.text ?? ""))
        .join("");
      if (text) callbacks.onToken(text);
      return text;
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
          if (!line.startsWith("data:")) continue;
          const dataStr = line.slice(5).trim();
          if (!dataStr || dataStr === "[DONE]") continue;

          try {
            const event = JSON.parse(dataStr);
            if (
              event?.type === "content_block_delta" &&
              event?.delta?.type === "text_delta" &&
              typeof event.delta.text === "string"
            ) {
              fullText += event.delta.text;
              callbacks.onToken(event.delta.text);
            }
          } catch {
            // Skip malformed SSE line
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    return fullText;
  }

  async listModels(baseUrl: string, apiKey: string): Promise<ProviderModel[]> {
    const base = normalizeAnthropicBase(baseUrl);
    const endpoint = `${base}/v1/models?limit=100`;

    const res = await fetch(endpoint, {
      method: "GET",
      headers: buildHeaders(apiKey),
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      const text = await res.text();
      throw mapProviderHttpError("Anthropic Claude", res.status, text);
    }

    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];

    return list
      .filter((item: Record<string, unknown>) => typeof item?.id === "string")
      .map((item: Record<string, unknown>) => ({
        id: String(item.id),
        name:
          typeof item.display_name === "string"
            ? item.display_name
            : String(item.id),
      }));
  }

  async testConnection(config: AdapterConfig) {
    const start = Date.now();
    await this.streamChat(
      { ...config, streaming: false, maxTokens: 16 },
      [{ role: "user", content: "Balas satu kata: OK" }],
      { onToken: () => {} }
    );
    return {
      ok: true,
      latencyMs: Date.now() - start,
      message: "Koneksi ke Anthropic Claude berhasil!",
      model: config.modelId,
    };
  }
}
