import type { AIProvider } from "@/types/database";
import type { AIProviderAdapter } from "./types";
import { OpenAICompatibleAdapter } from "./adapters/openai-compatible";
import { AnthropicAdapter } from "./adapters/anthropic";
import { GeminiAdapter } from "./adapters/gemini";

export function getAIAdapter(provider: AIProvider): AIProviderAdapter {
  switch (provider) {
    case "anthropic":
      return new AnthropicAdapter();
    case "gemini":
      return new GeminiAdapter();
    case "openai":
    case "openrouter":
    case "deepseek":
    case "groq":
    case "mistral":
    case "custom":
    default:
      return new OpenAICompatibleAdapter(provider);
  }
}
