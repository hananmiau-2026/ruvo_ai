import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { decryptApiKey } from "@/lib/security/crypto";
import { validateSafeEndpoint } from "@/lib/security/ssrf";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getAIAdapter } from "@/lib/ai/factory";
import { getProviderMeta } from "@/lib/ai/providers";
import type { AIProvider } from "@/types/database";

const modelsSchema = z.object({
  connection_id: z.string().uuid().optional(),
  provider: z.enum([
    "openai",
    "gemini",
    "anthropic",
    "openrouter",
    "deepseek",
    "groq",
    "mistral",
    "custom",
  ]),
  api_key: z.string().optional(),
  base_url: z.string().optional(),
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

    const rl = checkRateLimit(`conn-models:${user.id}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan daftar model. Coba lagi sebentar." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = modelsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Parameter tidak valid." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const provider = input.provider as AIProvider;
    const meta = getProviderMeta(provider);
    let apiKey = (input.api_key || "").trim();
    let baseUrl = (input.base_url || meta.defaultBaseUrl).trim();

    if (input.connection_id && !apiKey) {
      const { data: conn } = await supabase
        .from("ai_connections")
        .select("encrypted_api_key, encryption_nonce, authentication_tag, base_url")
        .eq("id", input.connection_id)
        .eq("user_id", user.id)
        .single();

      if (conn) {
        apiKey = decryptApiKey(
          conn.encrypted_api_key,
          conn.encryption_nonce,
          conn.authentication_tag
        );
        if (!baseUrl) baseUrl = conn.base_url;
      }
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: "Masukkan API Key terlebih dahulu untuk memuat daftar model." },
        { status: 400 }
      );
    }

    const check = await validateSafeEndpoint(baseUrl);
    if (!check.valid || !check.normalizedUrl) {
      return NextResponse.json(
        { error: check.error || "Base URL tidak valid atau diblokir." },
        { status: 400 }
      );
    }

    const adapter = getAIAdapter(provider);
    const models = await adapter.listModels(check.normalizedUrl, apiKey);

    return NextResponse.json({ models });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Gagal mengambil daftar model dari provider. Kamu tetap dapat mengisi Model ID secara manual.";
    return NextResponse.json({ error: message, models: [] }, { status: 400 });
  }
}
