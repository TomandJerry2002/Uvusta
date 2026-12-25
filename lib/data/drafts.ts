"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { draftPayloadSchema, type DraftPayload } from "./draft-schema";
import { getEditDetail } from "./edits";
import type { EditDetail } from "./types";

// The Add an edit screen's server side: drafts (autosaved), video status, publishing.
// Everything runs as the signed-in user, so RLS keeps drafts private.



export type DraftVideo = {
  id: string;
  status: "waiting" | "processing" | "ready" | "errored";
  source: "upload" | "youtube" | "vimeo";
  playbackId: string | null;
  externalId: string | null;
  externalUrl: string | null;
  thumb: string | null;
  durationMs: number | null;
  width: number | null;
  height: number | null;
  filename: string | null;
  sizeBytes: number | null;
  error: string | null;
};
export type DraftView = { id: string; updatedAt: string; payload: DraftPayload; video: DraftVideo | null };

const VIDEO_COLUMNS = "id, status, source, playback_id, external_id, external_url, thumbnail_url, duration_ms, width, height, filename, size_bytes, error";

function toVideo(v: Record<string, unknown> | null): DraftVideo | null {
  if (!v) return null;
  const n = (x: unknown) => (typeof x === "number" ? x : null);
  const s = (x: unknown) => (typeof x === "string" ? x : null);
  return {
    id: String(v.id),
    status: v.status as DraftVideo["status"],
    source: v.source as DraftVideo["source"],
    playbackId: s(v.playback_id),
    externalId: s(v.external_id),
    externalUrl: s(v.external_url),
    thumb: s(v.thumbnail_url),
    durationMs: n(v.duration_ms),
    width: n(v.width),
    height: n(v.height),
    filename: s(v.filename),
    sizeBytes: n(v.size_bytes),
    error: s(v.error),
  };
}

async function session() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ? supabase : null;
}

export async function listDrafts(): Promise<DraftView[]> {
  const supabase = await session();
  if (!supabase) return [];
  const { data } = await supabase.from("drafts").select(`id, updated_at, payload, video:videos(${VIDEO_COLUMNS})`).order("updated_at", { ascending: false }).limit(50);
  return (data ?? []).map((d) => {
    const parsed = draftPayloadSchema.safeParse(d.payload);
    return {
      id: d.id as string,
      updatedAt: d.updated_at as string,
      payload: parsed.success ? parsed.data : draftPayloadSchema.parse({}),
      video: toVideo(d.video as unknown as Record<string, unknown> | null),
    };
  });
}

export type SaveDraftResult = { ok: true; id: string; updatedAt: string } | { ok: false; error: "not_signed_in" | "invalid" | "failed" };

/** Creates or updates a draft (autosave). */
export async function saveDraft(input: { id?: string | null; videoId?: string | null; payload: unknown }): Promise<SaveDraftResult> {
  const payload = draftPayloadSchema.safeParse(input.payload);
  const id = z.string().uuid().nullish().safeParse(input.id);
  const videoId = z.string().uuid().nullish().safeParse(input.videoId);
  if (!payload.success || !id.success || !videoId.success) return { ok: false, error: "invalid" };
  const supabase = await session();
  if (!supabase) return { ok: false, error: "not_signed_in" };
  const row = { payload: payload.data, video_id: videoId.data ?? null };
  const q = id.data
    ? supabase.from("drafts").update(row).eq("id", id.data).select("id, updated_at").single()
    : supabase.from("drafts").insert(row).select("id, updated_at").single();
  const { data, error } = await q;
  if (error || !data) return { ok: false, error: "failed" };
  return { ok: true, id: data.id as string, updatedAt: data.updated_at as string };
}

export async function deleteDraft(id: string): Promise<{ ok: boolean }> {
  if (!z.string().uuid().safeParse(id).success) return { ok: false };
  const supabase = await session();
  if (!supabase) return { ok: false };
  const { error } = await supabase.from("drafts").delete().eq("id", id);
  return { ok: !error };
}

/** The upload's processing state, polled while Mux transcodes. */
export async function getVideo(videoId: string): Promise<DraftVideo | null> {
  if (!z.string().uuid().safeParse(videoId).success) return null;
  const supabase = await session();
  if (!supabase) return null;
  const { data } = await supabase.from("videos").select(VIDEO_COLUMNS).eq("id", videoId).maybeSingle();
  return toVideo(data);
}

export type PublishError =
  | "not_signed_in" | "invalid" | "rights_required" | "video_required" | "video_failed" | "too_long"
  | "invalid_title" | "invalid_link" | "draft_not_found" | "failed";
export type PublishResult = { ok: true; publicId: string; status: "published" | "processing" } | { ok: false; error: PublishError };

const KNOWN = new Set(["rights_required", "video_required", "video_failed", "too_long", "invalid_title", "invalid_link", "draft_not_found"]);

/** Publishes a saved draft. The rights declaration is required. */
export async function publishDraft(input: { draftId: string; rights: boolean; credit?: string }): Promise<PublishResult> {
  const p = z.object({ draftId: z.string().uuid(), rights: z.boolean(), credit: z.string().max(80).optional() }).safeParse(input);
  if (!p.success) return { ok: false, error: "invalid" };
  if (!p.data.rights) return { ok: false, error: "rights_required" };
  const supabase = await session();
  if (!supabase) return { ok: false, error: "not_signed_in" };
  const { data, error } = await supabase.rpc("publish_draft", { p_draft_id: p.data.draftId, p_rights: true, p_credit: p.data.credit ?? null });
  if (error) {
    if (error.code === "28000") return { ok: false, error: "not_signed_in" };
    if (KNOWN.has(error.message)) return { ok: false, error: error.message as PublishError };
    return { ok: false, error: "failed" };
  }
  const r = data as { public_id: string; status: "published" | "processing" };
  return { ok: true, publicId: r.public_id, status: r.status };
}

/** The edit page's data, for client-side navigation. */
export async function fetchEditDetail(publicId: string): Promise<EditDetail | null> {
  if (!/^[A-Za-z0-9]{4,20}$/.test(publicId)) return null;
  return getEditDetail(publicId);
}
