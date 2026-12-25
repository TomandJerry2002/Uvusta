import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { toMyProfile, type Session } from "@/lib/profile/types";

/**
 * Who is signed in, with their profile. Read once per request (React cache), shared by
 * the layout (theme) and the page (initial app state). Null when signed out or when
 * Supabase isn't configured.
 */
export const getSession = cache(async (): Promise<Session> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims || typeof claims.sub !== "string") return null;
  const { data: row } = await supabase.rpc("get_my_profile");
  return {
    user: { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null },
    profile: toMyProfile(row as Record<string, unknown> | null),
  };
});

/** The signed-in user's id, or null. For Server Actions and Route Handlers. */
export async function requireUserId(): Promise<string | null> {
  const s = await getSession();
  return s?.user.id ?? null;
}
