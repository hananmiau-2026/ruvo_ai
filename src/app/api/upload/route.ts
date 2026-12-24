import { NextResponse } from "next/server";
import crypto from "crypto";
import { createClient } from "@/lib/supabase/server";
import {
  isTextReadableMime,
  sanitizeFilename,
  validateUploadFile,
} from "@/lib/security/upload";
import { checkRateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const rl = checkRateLimit(`upload:${user.id}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak unggahan. Coba lagi sebentar." },
        { status: 429 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Tidak ada file yang diunggah." },
        { status: 400 }
      );
    }

    const validation = validateUploadFile({
      name: file.name,
      size: file.size,
      type: file.type,
    });

    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const safeName = sanitizeFilename(file.name);
    const id = crypto.randomUUID();
    const storagePath = `${user.id}/${id}-${safeName}`;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { error: uploadError } = await supabase.storage
      .from("ruvo-attachments")
      .upload(storagePath, buffer, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        {
          error:
            "Gagal mengunggah file ke penyimpanan. Pastikan bucket private 'ruvo-attachments' sudah dibuat melalui migration SQL.",
        },
        { status: 500 }
      );
    }

    let extractedText: string | undefined;
    if (isTextReadableMime(file.type)) {
      extractedText = buffer.toString("utf-8").slice(0, 30_000);
    }

    const { data: signedData } = await supabase.storage
      .from("ruvo-attachments")
      .createSignedUrl(storagePath, 3600);

    return NextResponse.json({
      attachment: {
        id,
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        size: file.size,
        storagePath,
        signedUrl: signedData?.signedUrl,
        extractedText,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengunggah file." },
      { status: 500 }
    );
  }
}
