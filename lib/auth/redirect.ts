// Where to send people after signing in. Only same-site paths are allowed, so a
// crafted link can't use the sign-in flow to bounce someone to another site.

export const CALLBACK_PATH = "/auth/callback";

/** A safe in-app path from untrusted input, or `fallback`. Keeps query and hash. */
export function safeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next || typeof next !== "string") return fallback;
  const raw = next.trim();
  // Must be a path on this site: one leading slash, not '//' or '/\' (protocol-relative).
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f]/.test(raw)) return fallback;
  try {
    const u = new URL(raw, "http://uvusta.local");
    if (u.origin !== "http://uvusta.local") return fallback;
    // Never loop back into the auth routes.
    if (u.pathname.startsWith("/auth/")) return fallback;
    return u.pathname + u.search + u.hash;
  } catch {
    return fallback;
  }
}

/** The OAuth redirect target: our callback route, carrying where to go afterwards. */
export function callbackUrl(origin: string, next: string): string {
  const u = new URL(CALLBACK_PATH, origin);
  u.searchParams.set("next", safeNextPath(next));
  return u.toString();
}
