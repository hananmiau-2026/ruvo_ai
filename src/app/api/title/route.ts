import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { decryptApiKey } from "@/lib/security/crypto";
import { validateSafeEndpoint } from "@/lib/security/ssrf";
import { getAIAdapter } from "@/lib/ai/factory";
import type { AIProvider } from "@/types/database";

const titleSchema = z.object({
  conversationId: z.string().uuid(),
  connectionId: z.string().uuid().optional().nullable(),
  firstMessage: z.string().min(1).max(2000),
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

    const body = await req.json();
    const parsed = titleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
    }

    const { conversationId, connectionId, firstMessage } = parsed.data;

    // Fetch connection
    let connQuery = supabase
      .from("ai_connections")
      .select("*")
      .eq("user_id", user.id);

    if (connectionId) {
      connQuery = connQuery.eq("id", connectionId);
    } else {
      connQuery = connQuery.order("is_default", { ascending: false }).limit(1);
    }

    const { data: connection } = await connQuery.maybeSingle();
    let title = firstMessage.trim().replace(/\s+/g, " ").slice(0, 48);

    if (connection) {
      const check = await validateSafeEndpoint(connection.base_url);
      if (check.valid && check.normalizedUrl) {
        try {
          const apiKey = decryptApiKey(
            connection.encrypted_api_key,
            connection.encryption_nonce,
            connection.authentication_tag
          );
          const adapter = getAIAdapter(connection.provider as AIProvider);
          const generated = await adapter.streamChat(
            {
              provider: connection.provider as AIProvider,
              apiKey,
              baseUrl: check.normalizedUrl,
              modelId: connection.model_id,
              temperature: 0.3,
              maxTokens: 32,
              topP: 1,
              streaming: false,
              systemPrompt:
                "Buat judul singkat maksimal 5 kata dalam bahasa yang sama dengan pesan pengguna. Tanpa tanda kutip, tanpa titik di akhir.",
            },
            [{ role: "user", content: firstMessage.slice(0, 600) }],
            { onToken: () => {} }
          );

          const cleaned = generated
            .replace(/["'`]/g, "")
            .replace(/\.$/, "")
            .trim()
            .slice(0, 72);
          if (cleaned) title = cleaned;
        } catch {
          // Gracefully keep truncated message fallback title
        }
      }
    }

    await supabase
      .from("conversations")
      .update({ title })
      .eq("id", conversationId)
      .eq("user_id", user.id);

    return NextResponse.json({ title });
  } catch {
    return NextResponse.json({ error: "Gagal membuat judul." }, { status: 500 });
  }
}
