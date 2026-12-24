import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function DELETE() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    // Remove user's uploaded storage objects best-effort
    try {
      const { data: files } = await supabase.storage
        .from("ruvo-attachments")
        .list(user.id);
      if (files && files.length > 0) {
        const paths = files.map((f) => `${user.id}/${f.name}`);
        await supabase.storage.from("ruvo-attachments").remove(paths);
      }
    } catch {
      // Ignore storage cleanup errors when bucket is empty
    }

    // Delete auth user using server-side service role key (cascades to all tables)
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.deleteUser(user.id);

    if (error) {
      return NextResponse.json(
        { error: "Gagal menghapus akun dari server autentikasi." },
        { status: 500 }
      );
    }

    await supabase.auth.signOut();
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error && err.message.includes("SUPABASE_SERVICE_ROLE_KEY")
        ? "Fitur hapus akun memerlukan SUPABASE_SERVICE_ROLE_KEY di server."
        : "Terjadi kesalahan saat menghapus akun.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
