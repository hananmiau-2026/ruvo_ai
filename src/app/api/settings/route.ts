import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const settingsSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).optional(),
  language: z.enum(["id", "en"]).optional(),
  default_connection_id: z.string().uuid().nullable().optional(),
  nickname: z.string().max(80).optional(),
  custom_instructions: z.string().max(4000).optional(),
  system_prompt: z.string().max(4000).optional(),
  response_style: z
    .enum(["balanced", "concise", "detailed", "professional", "casual", "technical"])
    .optional(),
});

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const { data } = await supabase
      .from("user_settings")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!data) {
      const { data: created } = await supabase
        .from("user_settings")
        .upsert(
          { user_id: user.id, theme: "system", language: "id" },
          { onConflict: "user_id" }
        )
        .select("*")
        .single();
      return NextResponse.json({ settings: created });
    }

    return NextResponse.json({ settings: data });
  } catch {
    return NextResponse.json(
      { error: "Gagal memuat pengaturan." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Pengaturan tidak valid." },
        { status: 400 }
      );
    }

    const updates = parsed.data;

    if (updates.default_connection_id) {
      // Verify connection belongs to user and sync is_default flag
      const { data: conn } = await supabase
        .from("ai_connections")
        .select("id")
        .eq("id", updates.default_connection_id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (!conn) {
        return NextResponse.json(
          { error: "Koneksi AI yang dipilih tidak ditemukan." },
          { status: 404 }
        );
      }

      await supabase
        .from("ai_connections")
        .update({ is_default: false })
        .eq("user_id", user.id)
        .neq("id", updates.default_connection_id);

      await supabase
        .from("ai_connections")
        .update({ is_default: true })
        .eq("id", updates.default_connection_id)
        .eq("user_id", user.id);
    }

    const { data, error } = await supabase
      .from("user_settings")
      .upsert(
        { user_id: user.id, ...updates },
        { onConflict: "user_id" }
      )
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Gagal menyimpan pengaturan." },
        { status: 500 }
      );
    }

    return NextResponse.json({ settings: data });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}
