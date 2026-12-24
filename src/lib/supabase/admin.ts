import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only admin client using SUPABASE_SERVICE_ROLE_KEY.
 * Used exclusively for privileged actions such as deleting auth.users on account deletion.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di environment variable server."
    );
  }

  return createSupabaseClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
