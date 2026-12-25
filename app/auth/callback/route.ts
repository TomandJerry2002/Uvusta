import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveOAuthCallback } from "@/lib/auth/callback";

// Google (via Supabase Auth) sends the browser here with ?code=…. Exchanging the code
// sets the session cookies (PKCE: the verifier cookie was set when sign-in started).
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const supabase = await createSupabaseServerClient();
  const target = await resolveOAuthCallback(url, async (code) => {
    if (!supabase) return { error: { message: "Supabase is not configured" } };
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return { error };
  });
  return NextResponse.redirect(new URL(target, url.origin), { status: 303 });
}
