"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

/**
 * Whether the page was opened from a password-reset link. Read when this
 * module loads, before the Supabase client consumes and clears the link,
 * because its PASSWORD_RECOVERY event can fire before the app listens.
 */
export const openedForRecovery =
  typeof window !== "undefined" && /(^|[#&])type=recovery(&|$)/.test(window.location.hash);

/**
 * The browser client, or null when the app has no Supabase project
 * configured (then everything keeps working on this device only).
 * The URL and the publishable (anon) key are public by design; the data is
 * protected by the Row Level Security policies in supabase/migrations.
 */
export function supabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // Supabase now calls this the publishable key; older projects call it the anon key.
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client = url && key ? createClient(url, key) : null;
  return client;
}
