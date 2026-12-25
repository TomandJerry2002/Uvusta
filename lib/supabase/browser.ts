"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./env";

let client: SupabaseClient | null = null;

/** Supabase client for the browser (one per tab). Null when Supabase isn't configured. */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (client) return client;
  const env = supabaseEnv();
  if (!env) return null;
  client = createBrowserClient(env.url, env.key);
  return client;
}
