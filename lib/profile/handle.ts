// Handle rules, shared by the onboarding UI and the server action. They mirror
// public.is_valid_handle() / public.handle_base() in the profiles migration, and
// tests/db/profiles.test.ts checks the two agree.

export const HANDLE_MIN = 2;
export const HANDLE_MAX = 30;

export const RESERVED_HANDLES = new Set([
  "admin", "administrator", "api", "app", "auth", "e", "edit", "edits", "explore", "galaxy",
  "help", "login", "logout", "me", "mod", "moderator", "new", "null", "profile", "root",
  "saved", "settings", "signin", "signout", "signup", "support", "undefined", "uvusta",
]);

export type HandleProblem = "too_short" | "too_long" | "characters" | "edges" | "double_dot" | "reserved";

/** What the user typed → the stored form: no '@', no surrounding spaces, lower-case. */
export function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

/** null when the (normalized) handle is valid. */
export function handleProblem(h: string): HandleProblem | null {
  if (h.length < HANDLE_MIN) return "too_short";
  if (h.length > HANDLE_MAX) return "too_long";
  if (!/^[a-z0-9._]+$/.test(h)) return "characters";
  if (!/^[a-z0-9]/.test(h) || !/[a-z0-9]$/.test(h)) return "edges";
  if (h.includes("..")) return "double_dot";
  if (RESERVED_HANDLES.has(h)) return "reserved";
  return null;
}

export const HANDLE_MESSAGES: Record<HandleProblem | "taken", string> = {
  too_short: "At least 2 characters",
  too_long: "30 characters at most",
  characters: "Letters, numbers, dots and underscores only",
  edges: "Start and end with a letter or number",
  double_dot: "No two dots in a row",
  reserved: "That handle is reserved",
  taken: "That handle is taken",
};

const SPECIAL: Record<string, string> = { đ: "d", ı: "i", ł: "l", ø: "o", œ: "o", ß: "s" };

/** The handle-shaped base of a display name: 'Zoë Müller' → 'zoe.muller'. May be short or ''. */
export function handleBase(name: string): string {
  const folded = [...name.toLowerCase()]
    .map((c) => SPECIAL[c] ?? c.normalize("NFKD").replace(/[̀-ͯ]/g, ""))
    .join("");
  return folded
    .replace(/[^a-z0-9._]+/g, ".")
    .replace(/[._]{2,}/g, ".")
    .replace(/^[._]+|[._]+$/g, "")
    .slice(0, 24)
    .replace(/^[._]+|[._]+$/g, "");
}

/** A usable handle suggestion from a display name, or '' when there isn't one. */
export function suggestHandle(name: string): string {
  const base = handleBase(name);
  return handleProblem(base) === null ? base : "";
}
