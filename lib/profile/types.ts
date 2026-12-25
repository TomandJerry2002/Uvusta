import { avatarPublicUrl } from "@/lib/supabase/env";

export type Theme = "dark" | "light" | "system";

/** The signed-in user's profile, as the client sees it. */
export type MyProfile = {
  id: string;
  handle: string;
  displayName: string;
  /** The photo to show: an uploaded one if set, else the Google one, else null. */
  avatarUrl: string | null;
  /** True when an uploaded photo replaces the Google one. */
  hasUploadedAvatar: boolean;
  /** The Google photo, so "Use Google photo" can go back to it. */
  googleAvatarUrl: string | null;
  role: string | null;
  studio: string | null;
  theme: Theme;
  pageTransitions: boolean;
  onboarded: boolean;
  topics: string[];
};

export type SessionUser = { id: string; email: string | null };
export type Session = { user: SessionUser; profile: MyProfile | null } | null;

/** Maps the jsonb returned by public.get_my_profile() / complete_onboarding(). */
export function toMyProfile(row: Record<string, unknown> | null | undefined): MyProfile | null {
  if (!row || typeof row.id !== "string") return null;
  const path = typeof row.avatar_path === "string" ? row.avatar_path : null;
  const google = typeof row.avatar_url === "string" ? row.avatar_url : null;
  const theme = row.theme === "light" || row.theme === "system" ? row.theme : "dark";
  return {
    id: row.id,
    handle: String(row.handle ?? ""),
    displayName: String(row.display_name ?? ""),
    avatarUrl: (path && avatarPublicUrl(path)) || google,
    hasUploadedAvatar: !!path,
    googleAvatarUrl: google,
    role: typeof row.role === "string" ? row.role : null,
    studio: typeof row.studio === "string" ? row.studio : null,
    theme,
    pageTransitions: row.page_transitions !== false,
    onboarded: !!row.onboarded_at,
    topics: Array.isArray(row.topics) ? row.topics.map(String) : [],
  };
}
