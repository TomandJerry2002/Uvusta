"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { handleProblem, normalizeHandle, type HandleProblem } from "./handle";
import { avatarPathSchema, onboardingSchema, settingsSchema, type OnboardingInput, type SettingsInput } from "./schemas";
import { toMyProfile, type MyProfile } from "./types";

// Server Actions for the signed-in user's profile. Each one runs as that user with
// RLS in force; the database re-checks everything validated here.

type Fail<E extends string> = { ok: false; error: E };

async function client() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ? { supabase, userId: String(data.claims.sub) } : null;
}

export type CheckHandleResult = { handle: string; available: boolean; problem: HandleProblem | "taken" | null };

/** Live check for the onboarding handle field. */
export async function checkHandle(raw: string): Promise<CheckHandleResult> {
  const handle = normalizeHandle(String(raw ?? ""));
  const problem = handleProblem(handle);
  if (problem) return { handle, available: false, problem };
  const c = await client();
  if (!c) return { handle, available: true, problem: null }; // checked again on save
  const { data, error } = await c.supabase.rpc("handle_available", { p_handle: handle });
  if (error) return { handle, available: true, problem: null };
  return { handle, available: !!data, problem: data ? null : "taken" };
}

export type SaveOnboardingResult =
  | { ok: true; profile: MyProfile }
  | Fail<"not_signed_in" | "invalid" | "handle_taken" | "failed">;

/** Saves the onboarding answers (name, handle, role, studio, topics). */
export async function saveOnboarding(input: OnboardingInput): Promise<SaveOnboardingResult> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const c = await client();
  if (!c) return { ok: false, error: "not_signed_in" };
  const v = parsed.data;
  const { data, error } = await c.supabase.rpc("complete_onboarding", {
    p_display_name: v.displayName,
    p_handle: v.handle,
    p_role: v.role,
    p_studio: v.studio,
    p_topics: v.topics,
  });
  if (error) {
    if (error.code === "23505") return { ok: false, error: "handle_taken" };
    if (error.code === "28000") return { ok: false, error: "not_signed_in" };
    if (error.code === "22023" || error.code === "23503") return { ok: false, error: "invalid" };
    return { ok: false, error: "failed" };
  }
  const profile = toMyProfile(data as Record<string, unknown>);
  return profile ? { ok: true, profile } : { ok: false, error: "failed" };
}

/** Saves appearance settings (theme, page transitions) to the account. */
export async function saveSettings(input: SettingsInput): Promise<{ ok: true } | Fail<"not_signed_in" | "invalid" | "failed">> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const c = await client();
  if (!c) return { ok: false, error: "not_signed_in" };
  const patch: Record<string, unknown> = {};
  if (parsed.data.theme !== undefined) patch.theme = parsed.data.theme;
  if (parsed.data.pageTransitions !== undefined) patch.page_transitions = parsed.data.pageTransitions;
  const { error } = await c.supabase.from("profiles").update(patch).eq("id", c.userId);
  return error ? { ok: false, error: "failed" } : { ok: true };
}

/**
 * Points the profile at an uploaded photo (already in avatars/{user id}/), or back to
 * the Google photo with null, and removes the photo it replaces.
 */
export async function setAvatar(path: string | null): Promise<{ ok: true; profile: MyProfile } | Fail<"not_signed_in" | "invalid" | "failed">> {
  const parsed = avatarPathSchema.safeParse(path);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const c = await client();
  if (!c) return { ok: false, error: "not_signed_in" };
  if (parsed.data && !parsed.data.startsWith(c.userId + "/")) return { ok: false, error: "invalid" };
  const { data: old, error } = await c.supabase.rpc("set_avatar_path", { p_path: parsed.data });
  if (error) return { ok: false, error: error.code === "22023" ? "invalid" : "failed" };
  if (typeof old === "string" && old !== parsed.data) await c.supabase.storage.from("avatars").remove([old]);
  const { data: row } = await c.supabase.rpc("get_my_profile");
  const profile = toMyProfile(row as Record<string, unknown>);
  return profile ? { ok: true, profile } : { ok: false, error: "failed" };
}
