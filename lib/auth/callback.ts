import { safeNextPath } from "./redirect";

/**
 * Decides where the OAuth callback sends the browser. Kept free of Next and Supabase
 * so it can be tested directly; app/auth/callback/route.ts wires it up.
 *
 * Success → the `next` path (same-site only). Any failure → home with ?auth_error=…,
 * which the app turns into a short message.
 */
export async function resolveOAuthCallback(
  url: URL,
  exchangeCode: (code: string) => Promise<{ error: { message: string } | null }>,
): Promise<string> {
  const next = safeNextPath(url.searchParams.get("next"));
  const failed = (reason: string) => `/?auth_error=${encodeURIComponent(reason)}`;

  // The provider (or Supabase) reports a problem, e.g. the user cancelled at Google.
  const providerError = url.searchParams.get("error");
  if (providerError) return failed(providerError === "access_denied" ? "cancelled" : "provider");

  const code = url.searchParams.get("code");
  if (!code) return failed("missing_code");

  try {
    const { error } = await exchangeCode(code);
    if (error) return failed("exchange");
  } catch {
    return failed("exchange");
  }
  return next;
}
