// Public Supabase settings. Both are safe to expose: access is enforced by RLS.
// When they're missing (fresh checkout, no Supabase yet) the app runs signed-out.
export function supabaseEnv(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

/** Public URL of a file in the avatars bucket. */
export function avatarPublicUrl(path: string): string | null {
  const env = supabaseEnv();
  if (!env) return null;
  return `${env.url}/storage/v1/object/public/avatars/${path.split("/").map(encodeURIComponent).join("/")}`;
}
