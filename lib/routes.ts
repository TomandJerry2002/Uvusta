// The app is one screen state machine (ported from the prototype). These are the URLs
// each screen lives at, so links can be shared and the browser back button works.
export type AppView = "grid" | "detail" | "new" | "saved" | "galaxy";
export type AppRoute = { view: AppView; id?: string };

// Screens that need an account. Signed-out visitors are sent to sign in first.
export const PROTECTED_VIEWS: readonly AppView[] = ["new", "saved"];
export const PROTECTED_PATHS = ["/new", "/saved"] as const;

/** An edit's public id: /e/aZ3k9QmP2x */
export const PUBLIC_ID_RE = /^[A-Za-z0-9]{4,20}$/;

export function parseAppPath(pathname: string): AppRoute | null {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return { view: "grid" };
  if (parts.length === 1) {
    if (parts[0] === "new") return { view: "new" };
    if (parts[0] === "saved") return { view: "saved" };
    if (parts[0] === "galaxy") return { view: "galaxy" };
  }
  if (parts.length === 2 && parts[0] === "e" && PUBLIC_ID_RE.test(parts[1])) return { view: "detail", id: parts[1] };
  return null;
}

export function pathForRoute(route: AppRoute): string {
  switch (route.view) {
    case "detail":
      return route.id ? "/e/" + route.id : "/";
    case "new":
      return "/new";
    case "saved":
      return "/saved";
    case "galaxy":
      return "/galaxy";
    default:
      return "/";
  }
}

export function isProtectedPath(pathname: string) {
  return PROTECTED_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
}
