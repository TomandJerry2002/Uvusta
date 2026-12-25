"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { setAvatar } from "./actions";
import type { MyProfile } from "./types";

export const AVATAR_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024; // matches the bucket limit

export type AvatarUploadResult = { ok: true; profile: MyProfile } | { ok: false; error: string };

export function avatarFileProblem(file: File): string | null {
  if (!AVATAR_TYPES[file.type]) return "Use a JPG, PNG or WebP image.";
  if (file.size > AVATAR_MAX_BYTES) return "That image is over 5 MB.";
  return null;
}

/** Uploads straight to Storage (avatars/{user id}/…), then points the profile at it. */
export async function uploadAvatar(file: File, userId: string): Promise<AvatarUploadResult> {
  const problem = avatarFileProblem(file);
  if (problem) return { ok: false, error: problem };
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { ok: false, error: "Uploads aren't available right now." };
  const path = `${userId}/${Date.now()}.${AVATAR_TYPES[file.type]}`;
  const { error } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type, upsert: false, cacheControl: "31536000" });
  if (error) return { ok: false, error: "Couldn’t upload that photo. Try again." };
  const res = await setAvatar(path);
  if (!res.ok) {
    await supabase.storage.from("avatars").remove([path]);
    return { ok: false, error: "Couldn’t save that photo. Try again." };
  }
  return res;
}

/** Goes back to the Google photo. */
export async function revertToGoogleAvatar(): Promise<AvatarUploadResult> {
  const res = await setAvatar(null);
  return res.ok ? res : { ok: false, error: "Couldn’t change your photo. Try again." };
}
