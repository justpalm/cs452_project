import "server-only";

import { createClient } from "@supabase/supabase-js";

/**
 * Stateless access with the publishable key and the database's anonymous role.
 * This does not authenticate users or bypass row-level security. Introduce a
 * cookie-aware Supabase SSR client when implementing user authentication.
 */
export function createDatabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local before using the database.",
    );
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

