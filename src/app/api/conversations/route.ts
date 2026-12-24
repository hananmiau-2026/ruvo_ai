import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const archived = searchParams.get("archived");
    const search = searchParams.get("q")?.trim().toLowerCase() || "";

    let query = supabase
      .from("conversations")
      .select("id, user_id, title, is_pinned, is_archived, share_token, is_shared, created_at, updated_at")
      .eq("user_id", user.id)
      .order("is_pinned", { ascending: false })
      .order("updated_at", { ascending: false });

    if (archived === "true") {
      query = query.eq("is_archived", true);
    } else if (archived === "false") {
      query = query.eq("is_archived", false);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json(
        { error: "Gagal memuat riwayat percakapan." },
        { status: 500 }
      );
    }

    const filtered = search
      ? (data || []).filter((c) => c.title.toLowerCase().includes(search))
      : data || [];

    return NextResponse.json({ conversations: filtered });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const { error } = await supabase
      .from("conversations")
      .delete()
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json(
        { error: "Gagal menghapus semua percakapan." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}
