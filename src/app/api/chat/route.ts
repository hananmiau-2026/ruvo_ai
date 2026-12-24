import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { decryptApiKey } from "@/lib/security/crypto";
import { validateSafeEndpoint } from "@/lib/security/ssrf";
import { checkRateLimit, getChatRateLimit } from "@/lib/security/rate-limit";
import { isImageMime, isTextReadableMime } from "@/lib/security/upload";
import { getAIAdapter } from "@/lib/ai/factory";
import { getProviderMeta } from "@/lib/ai/providers";
import { buildSystemPrompt } from "@/lib/ai/system-prompt";
import type {
  NormalizedContentPart,
  NormalizedMessage,
} from "@/lib/ai/types";
import type { AIProvider, AttachmentItem } from "@/types/database";

export const runtime = "nodejs";
export const maxDuration = 60;

const attachmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  mimeType: z.string(),
  size: z.number(),
  storagePath: z.string(),
  extractedText: z.string().optional(),
});

const chatRequestSchema = z.object({
  conversationId: z.string().uuid().optional().nullable(),
  connectionId: z.string().uuid().optional().nullable(),
  message: z.string().max(100_000),
  attachments: z.array(attachmentSchema).max(5).optional().default([]),
  regenerate: z.boolean().optional().default(false),
  editMessageId: z.string().uuid().optional().nullable(),
});

async function buildAttachmentParts(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  attachments: AttachmentItem[],
  supportsVision: boolean
): Promise<{
  imageParts: NormalizedContentPart[];
  textAppendix: string;
}> {
  const imageParts: NormalizedContentPart[] = [];
  const textNotes: string[] = [];

  for (const att of attachments) {
    // Enforce storage path belongs to the authenticated user
    if (!att.storagePath.startsWith(`${userId}/`)) continue;

    if (att.extractedText && att.extractedText.trim()) {
      textNotes.push(
        `\n\n[Lampiran: ${att.name}]\n\`\`\`\n${att.extractedText.slice(0, 30_000)}\n\`\`\``
      );
      continue;
    }

    if (isImageMime(att.mimeType)) {
      if (!supportsVision) {
        textNotes.push(
          `\n\n[Lampiran gambar: ${att.name} — model aktif mungkin tidak mendukung pembacaan gambar.]`
        );
        continue;
      }

      const { data: blob, error } = await supabase.storage
        .from("ruvo-attachments")
        .download(att.storagePath);

      if (!error && blob) {
        const buffer = Buffer.from(await blob.arrayBuffer());
        imageParts.push({
          type: "image",
          mimeType: att.mimeType,
          base64Data: buffer.toString("base64"),
        });
      }
      continue;
    }

    if (isTextReadableMime(att.mimeType)) {
      const { data: blob, error } = await supabase.storage
        .from("ruvo-attachments")
        .download(att.storagePath);

      if (!error && blob) {
        const text = (await blob.text()).slice(0, 30_000);
        textNotes.push(`\n\n[Lampiran: ${att.name}]\n\`\`\`\n${text}\n\`\`\``);
      }
      continue;
    }

    if (att.mimeType === "application/pdf") {
      textNotes.push(
        `\n\n[Lampiran PDF: ${att.name} (${Math.round(att.size / 1024)} KB) telah tersimpan di ruang kerja pengguna. Mohon beri tahu pengguna jika isi biner PDF perlu disalin sebagai teks atau gunakan model dengan dukungan dokumen.]`
      );
    }
  }

  return {
    imageParts,
    textAppendix: textNotes.join(""),
  };
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return new Response(
      JSON.stringify({ error: "Sesi tidak valid. Silakan login kembali." }),
      { status: 401, headers: { "Content-Type": "application/json" } }
    );
  }

  const rl = checkRateLimit(`chat:${user.id}`, getChatRateLimit(), 60_000);
  if (!rl.allowed) {
    return new Response(
      JSON.stringify({
        error: "Terlalu banyak pesan dikirim dalam satu menit. Silakan tunggu sebentar.",
      }),
      { status: 429, headers: { "Content-Type": "application/json" } }
    );
  }

  let parsedBody: z.infer<typeof chatRequestSchema>;
  try {
    const json = await req.json();
    const parsed = chatRequestSchema.safeParse(json);
    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: "Permintaan chat tidak valid." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }
    parsedBody = parsed.data;
  } catch {
    return new Response(
      JSON.stringify({ error: "Format JSON tidak valid." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  if (!parsedBody.message.trim() && parsedBody.attachments.length === 0 && !parsedBody.regenerate) {
    return new Response(
      JSON.stringify({ error: "Pesan tidak boleh kosong." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  // Load user settings
  const { data: settings } = await supabase
    .from("user_settings")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  // Resolve active AI connection (requested -> default -> first available)
  let connectionQuery = supabase
    .from("ai_connections")
    .select("*")
    .eq("user_id", user.id);

  let connection = null;
  if (parsedBody.connectionId) {
    const { data } = await connectionQuery
      .eq("id", parsedBody.connectionId)
      .maybeSingle();
    connection = data;
  }

  if (!connection && settings?.default_connection_id) {
    const { data } = await supabase
      .from("ai_connections")
      .select("*")
      .eq("id", settings.default_connection_id)
      .eq("user_id", user.id)
      .maybeSingle();
    connection = data;
  }

  if (!connection) {
    const { data } = await supabase
      .from("ai_connections")
      .select("*")
      .eq("user_id", user.id)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    connection = data;
  }

  if (!connection) {
    return new Response(
      JSON.stringify({
        error:
          "Belum ada API Key AI yang terhubung. Silakan tambahkan koneksi di Pengaturan > Koneksi AI.",
        code: "NO_AI_CONNECTION",
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  // Validate SSRF on stored base_url before making outbound call
  const endpointCheck = await validateSafeEndpoint(connection.base_url);
  if (!endpointCheck.valid || !endpointCheck.normalizedUrl) {
    return new Response(
      JSON.stringify({
        error:
          endpointCheck.error ||
          "Endpoint koneksi AI tidak aman atau tidak valid.",
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  // Decrypt API key strictly in server memory
  let apiKey: string;
  try {
    apiKey = decryptApiKey(
      connection.encrypted_api_key,
      connection.encryption_nonce,
      connection.authentication_tag
    );
  } catch {
    return new Response(
      JSON.stringify({
        error:
          "Gagal mendekripsi API Key. Pastikan API_KEY_ENCRYPTION_SECRET pada server cocok dengan saat koneksi disimpan.",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  // Ensure conversation exists
  let conversationId = parsedBody.conversationId || null;
  let isNewConversation = false;

  if (conversationId) {
    const { data: existingConv } = await supabase
      .from("conversations")
      .select("id")
      .eq("id", conversationId)
      .eq("user_id", user.id)
      .single();

    if (!existingConv) {
      return new Response(
        JSON.stringify({ error: "Percakapan tidak ditemukan." }),
        { status: 404, headers: { "Content-Type": "application/json" } }
      );
    }
  } else {
    const fallbackTitle = parsedBody.message.trim().slice(0, 48) || "Chat Baru";
    const { data: createdConv, error: convErr } = await supabase
      .from("conversations")
      .insert({
        user_id: user.id,
        title: fallbackTitle,
      })
      .select("id")
      .single();

    if (convErr || !createdConv) {
      return new Response(
        JSON.stringify({ error: "Gagal membuat percakapan baru." }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
    conversationId = createdConv.id;
    isNewConversation = true;
  }

  // Handle message edit: delete target message & subsequent messages
  if (parsedBody.editMessageId && !isNewConversation) {
    const { data: targetMsg } = await supabase
      .from("messages")
      .select("id, created_at")
      .eq("id", parsedBody.editMessageId)
      .eq("conversation_id", conversationId)
      .single();

    if (targetMsg) {
      await supabase
        .from("messages")
        .delete()
        .eq("conversation_id", conversationId)
        .gte("created_at", targetMsg.created_at);
    }
  }

  // Handle regenerate: remove trailing assistant messages
  if (parsedBody.regenerate && !isNewConversation) {
    const { data: recentMsgs } = await supabase
      .from("messages")
      .select("id, role")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (recentMsgs?.[0]?.role === "assistant") {
      await supabase.from("messages").delete().eq("id", recentMsgs[0].id);
    }
  }

  // Save incoming user message (unless pure regenerate)
  let savedUserMessageId: string | null = null;
  if (!parsedBody.regenerate) {
    const { data: insertedUserMsg, error: msgErr } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        role: "user",
        content: parsedBody.message,
        attachments: parsedBody.attachments,
      })
      .select("id")
      .single();

    if (msgErr || !insertedUserMsg) {
      return new Response(
        JSON.stringify({ error: "Gagal menyimpan pesan ke database." }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
    savedUserMessageId = insertedUserMsg.id;
  }

  // Fetch conversation history for AI context
  const { data: historyRows } = await supabase
    .from("messages")
    .select("id, role, content, attachments")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(40);

  const provider = connection.provider as AIProvider;
  const meta = getProviderMeta(provider);
  const normalizedMessages: NormalizedMessage[] = [];

  for (const row of historyRows || []) {
    if (row.role !== "user" && row.role !== "assistant") continue;
    const rowAttachments = Array.isArray(row.attachments)
      ? (row.attachments as AttachmentItem[])
      : [];

    if (row.role === "user" && rowAttachments.length > 0) {
      const { imageParts, textAppendix } = await buildAttachmentParts(
        supabase,
        user.id,
        rowAttachments,
        meta.supportsVision
      );
      const combinedText = `${row.content || ""}${textAppendix}`.trim();
      if (imageParts.length > 0) {
        normalizedMessages.push({
          role: "user",
          content: [
            { type: "text", text: combinedText || "Tolong analisis gambar ini." },
            ...imageParts,
          ],
        });
      } else {
        normalizedMessages.push({
          role: "user",
          content: combinedText || row.content || "",
        });
      }
    } else {
      normalizedMessages.push({
        role: row.role,
        content: row.content || "",
      });
    }
  }

  const systemPrompt = buildSystemPrompt(connection.system_prompt, settings);
  const adapter = getAIAdapter(provider);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      };

      // Send initial metadata immediately
      sendEvent({
        type: "meta",
        conversationId,
        isNewConversation,
        userMessageId: savedUserMessageId,
        provider: connection.provider,
        model: connection.model_id,
      });

      let fullAssistantText = "";

      try {
        fullAssistantText = await adapter.streamChat(
          {
            provider,
            apiKey,
            baseUrl: endpointCheck.normalizedUrl!,
            modelId: connection.model_id,
            temperature: Number(connection.temperature ?? 0.7),
            maxTokens: Number(connection.max_tokens ?? 4096),
            topP: Number(connection.top_p ?? 1),
            systemPrompt,
            streaming: Boolean(connection.streaming ?? true),
          },
          normalizedMessages,
          {
            signal: req.signal,
            onToken: (token) => {
              sendEvent({ type: "token", content: token });
            },
          }
        );
      } catch (err) {
        const isAbort =
          err instanceof Error &&
          (err.name === "AbortError" || req.signal.aborted);

        if (!isAbort) {
          const message =
            err instanceof Error
              ? err.message
              : "Terjadi gangguan saat menghubungi model AI.";
          sendEvent({ type: "error", error: message });
        }
      }

      // Persist assistant response if any content was generated
      let assistantMessageId: string | null = null;
      if (fullAssistantText.trim().length > 0) {
        const { data: savedAi } = await supabase
          .from("messages")
          .insert({
            conversation_id: conversationId,
            role: "assistant",
            content: fullAssistantText,
            provider: connection.provider,
            model: connection.model_id,
          })
          .select("id")
          .single();

        assistantMessageId = savedAi?.id || null;

        await supabase
          .from("conversations")
          .update({ updated_at: new Date().toISOString() })
          .eq("id", conversationId)
          .eq("user_id", user.id);
      }

      sendEvent({
        type: "done",
        conversationId,
        assistantMessageId,
        provider: connection.provider,
        model: connection.model_id,
      });
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
