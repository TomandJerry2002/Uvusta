"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { getProvider, type AuthProviderId } from "./providers";
import { callbackUrl } from "./redirect";

export function authAvailable(): boolean {
  return getSupabaseBrowserClient() !== null;
}

/**
 * Starts sign-in with a provider. The browser leaves for the provider's consent screen
 * and comes back through /auth/callback to `next`.
 */
export async function signInWith(providerId: AuthProviderId, next: string): Promise<{ error: string | null }> {
  const supabase = getSupabaseBrowserClient();
  const provider = getProvider(providerId);
  if (!supabase || !provider) return { error: "unavailable" };
  const { error } = await supabase.auth.signInWithOAuth({
    provider: provider.id,
    options: { redirectTo: callbackUrl(window.location.origin, next), queryParams: provider.queryParams },
  });
  return { error: error ? error.message : null };
}

/** Signs out on the server (clears the session cookies), then reloads signed-out. */
export async function signOut(): Promise<void> {
  try {
    await fetch("/auth/signout", { method: "POST" });
  } finally {
    // A full reload on purpose: it drops every bit of signed-in client state.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  }
}
