import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type {
  AIProvider,
  Conversation,
  Profile,
  PublicAIConnection,
  UserSettings,
} from "@/types/database";

export interface WorkspaceBootstrap {
  profile: Profile;
  settings: UserSettings;
  conversations: Conversation[];
  connections: PublicAIConnection[];
}

export async function loadWorkspaceBootstrap(): Promise<WorkspaceBootstrap> {
  if (!isSupabaseConfigured()) {
    redirect("/login");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const meta = user.user_metadata || {};

  const [{ data: profileRow }, { data: settingsRow }, { data: convRows }, { data: connRows }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("user_settings").select("*").eq("user_id", user.id).maybeSingle(),
      supabase
        .from("conversations")
        .select(
          "id, user_id, title, is_pinned, is_archived, share_token, is_shared, created_at, updated_at"
        )
        .eq("user_id", user.id)
        .order("is_pinned", { ascending: false })
        .order("updated_at", { ascending: false }),
      supabase
        .from("ai_connections")
        .select(
          "id, user_id, connection_name, provider, key_preview, encrypted_api_key, base_url, model_id, temperature, max_tokens, top_p, system_prompt, streaming, is_default, created_at, updated_at"
        )
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: true }),
    ]);

  const profile: Profile = (profileRow as Profile) || {
    id: user.id,
    email: user.email || "",
    full_name:
      meta.full_name ||
      meta.name ||
      (user.email ? user.email.split("@")[0] : "Pengguna"),
    nickname: null,
    avatar_url: meta.avatar_url || meta.picture || null,
    created_at: new Date().toISOString(),
  };

  const settings: UserSettings = (settingsRow as UserSettings) || {
    id: "",
    user_id: user.id,
    theme: "system",
    language: "id",
    default_connection_id: null,
    nickname: "",
    custom_instructions: "",
    system_prompt: "",
    response_style: "balanced",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const connections: PublicAIConnection[] = (connRows || []).map((row) => ({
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
  }));

  return {
    profile,
    settings,
    conversations: (convRows as Conversation[]) || [],
    connections,
  };
}
