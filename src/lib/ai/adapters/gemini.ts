import { mapProviderHttpError } from "../errors";
import type {
  AdapterConfig,
  AIProviderAdapter,
  NormalizedMessage,
  ProviderModel,
  StreamCallbacks,
} from "../types";

function normalizeGeminiBase(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}

function formatGeminiModelPath(modelId: string): string {
  const clean = modelId.trim();
  return clean.startsWith("models/") ? clean : `models/${clean}`;
}

function formatGeminiContents(
  messages: NormalizedMessage[],
  systemPrompt?: string
): {
  systemInstruction?: { parts: Array<{ text: string }> };
  contents: Array<{ role: "user" | "model"; parts: Array<Record<string, unknown>> }>;
} {
  const systemTexts: string[] = [];
  if (systemPrompt?.trim()) systemTexts.push(systemPrompt.trim());

  const contents: Array<{
    role: "user" | "model";
    parts: Array<Record<string, unknown>>;
  }> = [];

  for (const msg of messages) {
    if (msg.role === "system") {
      if (typeof msg.content === "string" && msg.content.trim()) {
        systemTexts.push(msg.content.trim());
      }
      continue;
    }

    const role: "user" | "model" = msg.role === "assistant" ? "model" : "user";
    if (typeof msg.content === "string") {
      contents.push({ role, parts: [{ text: msg.content }] });
    } else {
      const parts = msg.content.map((part) => {
        if (part.type === "text") {
          return { text: part.text };
        }
        return {
          inlineData: {
            mimeType: part.mimeType,
            data: part.base64Data,
          },
        };
      });
      contents.push({ role, parts });
    }
  }

  return {
    systemInstruction:
      systemTexts.length > 0
        ? { parts: [{ text: systemTexts.join("\n\n") }] }
        : undefined,
    contents,
  };
}

export class GeminiAdapter implements AIProviderAdapter {
  readonly provider = "gemini" as const;

  async streamChat(
    config: AdapterConfig,
    messages: NormalizedMessage[],
    callbacks: StreamCallbacks
  ): Promise<string> {
    const base = normalizeGeminiBase(config.baseUrl);
    const modelPath = formatGeminiModelPath(config.modelId);
    const action = config.streaming
      ? "streamGenerateContent?alt=sse"
      : "generateContent";
    const endpoint = `${base}/${modelPath}:${action}`;

    const formatted = formatGeminiContents(messages, config.systemPrompt);

    const payload: Record<string, unknown> = {
      contents: formatted.contents,
      generationConfig: {
        temperature: config.temperature,
        topP: config.topP,
        maxOutputTokens: config.maxTokens,
      },
    };

    if (formatted.systemInstruction) {
      payload.systemInstruction = formatted.systemInstruction;
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": config.apiKey,
      },
      body: JSON.stringify(payload),
      signal: callbacks.signal,
    });

    if (!res.ok) {
      const text = await res.text();
      throw mapProviderHttpError("Google Gemini", res.status, text);
    }

    const extractText = (data: Record<string, unknown>): string => {
      const candidates = data?.candidates as Array<Record<string, unknown>> | undefined;
      const content = candidates?.[0]?.content as Record<string, unknown> | undefined;
      const parts = content?.parts as Array<Record<string, unknown>> | undefined;
      if (!Array.isArray(parts)) return "";
      return parts
        .filter((p) => typeof p.text === "string" && !p.thought)
        .map((p) => String(p.text))
        .join("");
    };

    if (!config.streaming || !res.body) {
      const data = await res.json();
      const text = extractText(data);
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
            const parsed = JSON.parse(dataStr);
            const chunk = extractText(parsed);
            if (chunk) {
              fullText += chunk;
              callbacks.onToken(chunk);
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
    const base = normalizeGeminiBase(baseUrl);
    const endpoint = `${base}/models?pageSize=100`;

    const res = await fetch(endpoint, {
      method: "GET",
      headers: {
        "x-goog-api-key": apiKey,
      },
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      const text = await res.text();
      throw mapProviderHttpError("Google Gemini", res.status, text);
    }

    const json = await res.json();
    const list = Array.isArray(json?.models) ? json.models : [];

    return list
      .filter((item: Record<string, unknown>) => {
        const methods = Array.isArray(item?.supportedGenerationMethods)
          ? item.supportedGenerationMethods
          : [];
        return (
          typeof item?.name === "string" &&
          (methods.length === 0 || methods.includes("generateContent"))
        );
      })
      .map((item: Record<string, unknown>) => {
        const rawName = String(item.name);
        const id = rawName.replace(/^models\//, "");
        return {
          id,
          name:
            typeof item.displayName === "string" ? item.displayName : id,
          contextLength:
            typeof item.inputTokenLimit === "number"
              ? item.inputTokenLimit
              : undefined,
        };
      })
      .sort((a: ProviderModel, b: ProviderModel) => a.id.localeCompare(b.id));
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
      message: "Koneksi ke Google Gemini berhasil!",
      model: config.modelId,
    };
  }
}
