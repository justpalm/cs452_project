// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { createClient } from "@supabase/supabase-js";

export function createServiceDatabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || !/^https:\/\/ccvxbezixnmbphxnvhur\.supabase\.co$/.test(url)) {
    throw new Error("Configure the documented development Supabase service transport");
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
