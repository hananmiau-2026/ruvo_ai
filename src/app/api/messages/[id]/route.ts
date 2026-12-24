import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const patchMessageSchema = z.object({
  feedback: z.enum(["like", "dislike"]).nullable().optional(),
  content: z.string().min(1).max(100_000).optional(),
});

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
    const parsed = patchMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
    }

    // RLS ensures user can only update messages belonging to their conversations
    const { data, error } = await supabase
      .from("messages")
      .update(parsed.data)
      .eq("id", id)
      .select("id, feedback, content")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: "Pesan tidak ditemukan atau gagal diperbarui." },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: data });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}
