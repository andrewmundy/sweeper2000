import { createBrowserClient } from "@supabase/ssr"
import type { SupabaseClient } from "@supabase/supabase-js"
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigured } from "./env"

let client: SupabaseClient | null = null

/** Browser client, or null when Supabase isn't configured (game still works offline). */
export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigured) return null
  client ??= createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  return client
}
