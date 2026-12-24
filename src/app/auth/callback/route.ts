import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/chat";

  // Ensure redirect target stays internal to prevent open-redirect attacks
  const safeNext =
    next.startsWith("/") && !next.startsWith("//") ? next : "/chat";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      // Ensure profile & user_settings exist (backup in case trigger ran earlier)
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const meta = user.user_metadata || {};
        await supabase.from("profiles").upsert(
          {
            id: user.id,
            email: user.email || "",
            full_name:
              meta.full_name ||
              meta.name ||
              (user.email ? user.email.split("@")[0] : "Pengguna"),
            avatar_url: meta.avatar_url || meta.picture || null,
          },
          { onConflict: "id" }
        );

        await supabase
          .from("user_settings")
          .upsert({ user_id: user.id }, { onConflict: "user_id" });
      }

      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
