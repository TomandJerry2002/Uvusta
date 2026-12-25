// The sign-in providers the app offers. The UI renders one button per entry, and
// signInWith() passes the id to Supabase Auth, so adding Apple (or anything else
// Supabase supports) means: enable it in Supabase, add an entry here, add its icon
// in components/uv/auth/ProviderIcon.tsx.
import type { Provider } from "@supabase/supabase-js";

export type AuthProvider = {
  id: Provider;
  label: string;
  /** Extra query params for the provider's consent screen. */
  queryParams?: Record<string, string>;
};

export const AUTH_PROVIDERS = [
  {
    id: "google",
    label: "Continue with Google",
    // Always show the account chooser, so people with several Google accounts pick one.
    queryParams: { prompt: "select_account" },
  },
] as const satisfies readonly AuthProvider[];

export type AuthProviderId = (typeof AUTH_PROVIDERS)[number]["id"];

export function getProvider(id: string): AuthProvider | undefined {
  return AUTH_PROVIDERS.find((p) => p.id === id);
}
