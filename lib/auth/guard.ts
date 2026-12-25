import { isProtectedPath } from "@/lib/routes";

/**
 * Where a signed-out request for an account-only screen goes instead: home, with the
 * sign-in prompt open and the original path to return to. Null when the request may
 * proceed.
 */
export function protectedRedirect(url: URL, userId: string | null): string | null {
  if (userId || !isProtectedPath(url.pathname)) return null;
  return "/?signin=" + encodeURIComponent(url.pathname + url.search);
}
