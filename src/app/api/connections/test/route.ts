import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { decryptApiKey } from "@/lib/security/crypto";
import { validateSafeEndpoint } from "@/lib/security/ssrf";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getAIAdapter } from "@/lib/ai/factory";
import { getProviderMeta } from "@/lib/ai/providers";
import type { AIProvider } from "@/types/database";

const testSchema = z.object({
  connection_id: z.string().uuid().optional(),
  provider: z
    .enum([
      "openai",
      "gemini",
      "anthropic",
      "openrouter",
      "deepseek",
      "groq",
      "mistral",
      "custom",
    ])
    .optional(),
  api_key: z.string().optional(),
  base_url: z.string().optional(),
  model_id: z.string().optional(),
  temperature: z.number().min(0).max(2).optional().default(0.2),
  max_tokens: z.number().int().min(1).max(131072).optional().default(24),
  top_p: z.number().min(0).max(1).optional().default(1),
});

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const rl = checkRateLimit(`conn-test:${user.id}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Terlalu sering menguji koneksi. Tunggu sebentar." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = testSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Parameter pengujian tidak valid." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    let provider: AIProvider = input.provider || "openai";
    let apiKey = (input.api_key || "").trim();
    let baseUrl = (input.base_url || "").trim();
    let modelId = (input.model_id || "").trim();

    if (input.connection_id) {
      const { data: conn } = await supabase
        .from("ai_connections")
        .select("*")
        .eq("id", input.connection_id)
        .eq("user_id", user.id)
        .single();

      if (!conn) {
        return NextResponse.json(
          { error: "Koneksi tidak ditemukan." },
          { status: 404 }
        );
      }

      provider = (input.provider || conn.provider) as AIProvider;
      baseUrl = baseUrl || conn.base_url;
      modelId = modelId || conn.model_id;
      if (!apiKey) {
        apiKey = decryptApiKey(
          conn.encrypted_api_key,
          conn.encryption_nonce,
          conn.authentication_tag
        );
      }
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: "API Key wajib diisi untuk menguji koneksi." },
        { status: 400 }
      );
    }

    if (!modelId) {
      return NextResponse.json(
        { error: "Model ID wajib diisi untuk menguji koneksi." },
        { status: 400 }
      );
    }

    const meta = getProviderMeta(provider);
    const check = await validateSafeEndpoint(baseUrl || meta.defaultBaseUrl);
    if (!check.valid || !check.normalizedUrl) {
      return NextResponse.json(
        { error: check.error || "Base URL tidak valid atau diblokir." },
        { status: 400 }
      );
    }

    const adapter = getAIAdapter(provider);
    const result = await adapter.testConnection({
      provider,
      apiKey,
      baseUrl: check.normalizedUrl,
      modelId,
      temperature: input.temperature,
      maxTokens: Math.min(input.max_tokens, 24),
      topP: input.top_p,
      streaming: false,
    });

    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menguji koneksi ke provider AI.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
