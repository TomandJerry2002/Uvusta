import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import { protectedRedirect } from "@/lib/auth/guard";

// Runs before every page request: keeps the Supabase session fresh and sends
// signed-out visitors on account-only screens to sign in.
export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);
  const to = protectedRedirect(request.nextUrl, userId);
  if (!to) return response;
  const redirect = NextResponse.redirect(new URL(to, request.url));
  for (const c of response.cookies.getAll()) redirect.cookies.set(c);
  return redirect;
}

export const config = {
  matcher: [
    // Everything except Next internals, static files and the auth routes themselves.
    "/((?!_next/static|_next/image|auth/|api/webhooks/|assets/|fonts/|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|woff2?)$).*)",
  ],
};
