import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { encryptApiKey } from "@/lib/security/crypto";
import { validateSafeEndpoint } from "@/lib/security/ssrf";
import { getProviderMeta } from "@/lib/ai/providers";
import type { AIProvider, PublicAIConnection } from "@/types/database";

const updateSchema = z.object({
  connection_name: z.string().min(1).max(80).optional(),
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
  api_key: z.string().max(500).optional(),
  base_url: z.string().optional(),
  model_id: z.string().min(1).max(200).optional(),
  temperature: z.number().min(0).max(2).optional(),
  max_tokens: z.number().int().min(1).max(131072).optional(),
  top_p: z.number().min(0).max(1).optional(),
  system_prompt: z.string().max(4000).optional(),
  streaming: z.boolean().optional(),
  is_default: z.boolean().optional(),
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

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data tidak valid." },
        { status: 400 }
      );
    }

    const { data: existing } = await supabase
      .from("ai_connections")
      .select("id, provider, base_url")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (!existing) {
      return NextResponse.json(
        { error: "Koneksi tidak ditemukan." },
        { status: 404 }
      );
    }

    const input = parsed.data;
    const updates: Record<string, unknown> = {};

    if (input.connection_name !== undefined)
      updates.connection_name = input.connection_name.trim();
    if (input.provider !== undefined) updates.provider = input.provider;
    if (input.model_id !== undefined) updates.model_id = input.model_id.trim();
    if (input.temperature !== undefined) updates.temperature = input.temperature;
    if (input.max_tokens !== undefined) updates.max_tokens = input.max_tokens;
    if (input.top_p !== undefined) updates.top_p = input.top_p;
    if (input.system_prompt !== undefined) updates.system_prompt = input.system_prompt;
    if (input.streaming !== undefined) updates.streaming = input.streaming;

    if (input.base_url !== undefined) {
      const targetProvider = (input.provider || existing.provider) as AIProvider;
      const meta = getProviderMeta(targetProvider);
      const rawUrl = (input.base_url || meta.defaultBaseUrl).trim();
      const check = await validateSafeEndpoint(rawUrl);
      if (!check.valid || !check.normalizedUrl) {
        return NextResponse.json(
          { error: check.error || "Base URL tidak valid atau diblokir." },
          { status: 400 }
        );
      }
      updates.base_url = check.normalizedUrl;
    }

    // Only re-encrypt if a new non-empty API key was submitted
    if (input.api_key && input.api_key.trim().length > 0) {
      const encrypted = encryptApiKey(input.api_key.trim());
      updates.encrypted_api_key = encrypted.encryptedApiKey;
      updates.encryption_nonce = encrypted.encryptionNonce;
      updates.authentication_tag = encrypted.authenticationTag;
      updates.key_preview = encrypted.keyPreview;
    }

    if (input.is_default === true) {
      await supabase
        .from("ai_connections")
        .update({ is_default: false })
        .eq("user_id", user.id)
        .neq("id", id);
      updates.is_default = true;
    } else if (input.is_default === false) {
      updates.is_default = false;
    }

    const { data, error } = await supabase
      .from("ai_connections")
      .update(updates)
      .eq("id", id)
      .eq("user_id", user.id)
      .select(
        "id, user_id, connection_name, provider, key_preview, encrypted_api_key, base_url, model_id, temperature, max_tokens, top_p, system_prompt, streaming, is_default, created_at, updated_at"
      )
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: "Gagal memperbarui koneksi AI." },
        { status: 500 }
      );
    }

    if (input.is_default === true) {
      await supabase
        .from("user_settings")
        .upsert(
          { user_id: user.id, default_connection_id: id },
          { onConflict: "user_id" }
        );
    }

    return NextResponse.json({
      connection: toPublicConnection(data as Record<string, unknown>),
    });
  } catch (err) {
    console.error("[PATCH /api/connections/:id]", err instanceof Error ? err.message : "Error");
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memperbarui koneksi." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const { data: deleted, error } = await supabase
      .from("ai_connections")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id, is_default")
      .single();

    if (error || !deleted) {
      return NextResponse.json(
        { error: "Koneksi tidak ditemukan atau gagal dihapus." },
        { status: 404 }
      );
    }

    // Promote next remaining connection as default if deleted one was default
    if (deleted.is_default) {
      const { data: nextConn } = await supabase
        .from("ai_connections")
        .select("id")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (nextConn) {
        await supabase
          .from("ai_connections")
          .update({ is_default: true })
          .eq("id", nextConn.id);
        await supabase
          .from("user_settings")
          .upsert(
            { user_id: user.id, default_connection_id: nextConn.id },
            { onConflict: "user_id" }
          );
      } else {
        await supabase
          .from("user_settings")
          .upsert(
            { user_id: user.id, default_connection_id: null },
            { onConflict: "user_id" }
          );
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/connections/:id]", err instanceof Error ? err.message : "Error");
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menghapus koneksi." },
      { status: 500 }
    );
  }
}
