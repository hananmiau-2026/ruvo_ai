import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { encryptApiKey } from "@/lib/security/crypto";
import { validateSafeEndpoint } from "@/lib/security/ssrf";
import { checkRateLimit, getApiRateLimit } from "@/lib/security/rate-limit";
import { getProviderMeta } from "@/lib/ai/providers";
import type { AIProvider, PublicAIConnection } from "@/types/database";

const createConnectionSchema = z.object({
  connection_name: z.string().min(1, "Nama koneksi wajib diisi.").max(80),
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
  api_key: z.string().min(1, "API Key wajib diisi.").max(500),
  base_url: z.string().optional().default(""),
  model_id: z.string().min(1, "Model ID wajib diisi.").max(200),
  temperature: z.number().min(0).max(2).default(0.7),
  max_tokens: z.number().int().min(1).max(131072).default(4096),
  top_p: z.number().min(0).max(1).default(1),
  system_prompt: z.string().max(4000).optional().default(""),
  streaming: z.boolean().default(true),
  is_default: z.boolean().default(false),
});

function toPublicConnection(row: Record<string, unknown>): PublicAIConnection {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    connection_name: String(row.connection_name),
    provider: row.provider as AIProvider,
    masked_api_key: String(row.key_preview || "••••••••••••"),
    has_api_key: Boolean(row.encrypted_api_key),
    base_url: String(row.base_url),
    model_id: String(row.model_id),
    temperature: Number(row.temperature ?? 0.7),
    max_tokens: Number(row.max_tokens ?? 4096),
    top_p: Number(row.top_p ?? 1),
    system_prompt: String(row.system_prompt ?? ""),
    streaming: Boolean(row.streaming ?? true),
    is_default: Boolean(row.is_default ?? false),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Sesi tidak valid. Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const { data, error } = await supabase
      .from("ai_connections")
      .select(
        "id, user_id, connection_name, provider, key_preview, encrypted_api_key, base_url, model_id, temperature, max_tokens, top_p, system_prompt, streaming, is_default, created_at, updated_at"
      )
      .eq("user_id", user.id)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json(
        { error: "Gagal memuat daftar koneksi AI." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      connections: (data || []).map((row) =>
        toPublicConnection(row as Record<string, unknown>)
      ),
    });
  } catch (err) {
    console.error("[GET /api/connections]", err instanceof Error ? err.message : "Error");
    return NextResponse.json(
      { error: "Terjadi kesalahan server saat memuat koneksi AI." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Sesi tidak valid. Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const limit = checkRateLimit(`conn-create:${user.id}`, getApiRateLimit());
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan. Coba lagi sebentar." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = createConnectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data koneksi tidak valid." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const meta = getProviderMeta(input.provider);
    const rawBaseUrl = (input.base_url || meta.defaultBaseUrl).trim();

    // SSRF Protection: validate endpoint URL strictly
    const endpointCheck = await validateSafeEndpoint(rawBaseUrl);
    if (!endpointCheck.valid || !endpointCheck.normalizedUrl) {
      return NextResponse.json(
        { error: endpointCheck.error || "Base URL tidak aman atau tidak valid." },
        { status: 400 }
      );
    }

    // Encrypt API key with AES-256-GCM + unique nonce
    const encrypted = encryptApiKey(input.api_key.trim());

    // Check if user has any existing connection; if not, force is_default = true
    const { count } = await supabase
      .from("ai_connections")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    const shouldBeDefault = input.is_default || (count ?? 0) === 0;

    if (shouldBeDefault) {
      await supabase
        .from("ai_connections")
        .update({ is_default: false })
        .eq("user_id", user.id)
        .eq("is_default", true);
    }

    const { data, error } = await supabase
      .from("ai_connections")
      .insert({
        user_id: user.id,
        connection_name: input.connection_name.trim(),
        provider: input.provider,
        encrypted_api_key: encrypted.encryptedApiKey,
        encryption_nonce: encrypted.encryptionNonce,
        authentication_tag: encrypted.authenticationTag,
        key_preview: encrypted.keyPreview,
        base_url: endpointCheck.normalizedUrl,
        model_id: input.model_id.trim(),
        temperature: input.temperature,
        max_tokens: input.max_tokens,
        top_p: input.top_p,
        system_prompt: input.system_prompt,
        streaming: input.streaming,
        is_default: shouldBeDefault,
      })
      .select(
        "id, user_id, connection_name, provider, key_preview, encrypted_api_key, base_url, model_id, temperature, max_tokens, top_p, system_prompt, streaming, is_default, created_at, updated_at"
      )
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: "Gagal menyimpan koneksi AI ke database." },
        { status: 500 }
      );
    }

    if (shouldBeDefault) {
      await supabase
        .from("user_settings")
        .upsert(
          { user_id: user.id, default_connection_id: data.id },
          { onConflict: "user_id" }
        );
    }

    return NextResponse.json(
      { connection: toPublicConnection(data as Record<string, unknown>) },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error && err.message.includes("API_KEY_ENCRYPTION_SECRET")
        ? err.message
        : "Terjadi kesalahan saat menyimpan koneksi AI.";
    console.error("[POST /api/connections]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
