import "server-only";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ACCEPTED_VIDEO_TYPES, LIMITS } from "@/lib/limits";
import type { VideoProvider } from "./provider";
import { fetchOEmbed, parseVideoLink, type OEmbedInfo } from "./links";

// Starting an upload or a link import. Shared by the API routes; dependencies are
// passed in so the limit and error handling are tested (tests/unit/uploads.test.ts).

export const uploadRequestSchema = z.object({
  filename: z.string().trim().min(1).max(255),
  size: z.number().int().positive(),
  type: z.string(),
});

export type StartError = "invalid" | "too_big" | "wrong_type" | "daily_upload_limit" | "unavailable" | "unsupported_link" | "failed";
export type StartUploadResult = { ok: true; videoId: string; uploadUrl: string } | { ok: false; error: StartError };

const isLimit = (e: { code?: string; message?: string } | null) => !!e && (e.code === "UVLIM" || /daily_upload_limit/.test(e.message ?? ""));

export async function startUpload(
  input: unknown,
  ctx: { userId: string; origin: string; admin: SupabaseClient; provider: VideoProvider },
): Promise<StartUploadResult> {
  const parsed = uploadRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { filename, size, type } = parsed.data;
  if (size > LIMITS.maxBytes) return { ok: false, error: "too_big" };
  if (!(ACCEPTED_VIDEO_TYPES as readonly string[]).includes(type)) return { ok: false, error: "wrong_type" };

  // The row comes first: the database applies the per-day limit on insert.
  const { data: row, error } = await ctx.admin
    .from("videos")
    .insert({ owner_id: ctx.userId, source: "upload", filename, size_bytes: size, status: "waiting" })
    .select("id")
    .single();
  if (error) return { ok: false, error: isLimit(error) ? "daily_upload_limit" : "failed" };
  const videoId = row.id as string;

  try {
    const up = await ctx.provider.createDirectUpload({ videoId, corsOrigin: ctx.origin });
    await ctx.admin.from("videos").update({ upload_id: up.uploadId }).eq("id", videoId);
    return { ok: true, videoId, uploadUrl: up.url };
  } catch {
    // Don't let a provider hiccup count against the daily limit.
    await ctx.admin.from("videos").delete().eq("id", videoId);
    return { ok: false, error: "failed" };
  }
}

export type ImportResult =
  | { ok: true; videoId: string; source: "youtube" | "vimeo"; externalId: string; url: string; vertical: boolean; info: OEmbedInfo; colours: string[] }
  | { ok: false; error: StartError };

export async function startImport(
  input: unknown,
  ctx: { userId: string; admin: SupabaseClient; fetch?: typeof fetch; colours: (url: string) => Promise<string[]> },
): Promise<ImportResult> {
  const url = z.object({ url: z.string().max(500) }).safeParse(input);
  if (!url.success) return { ok: false, error: "invalid" };
  const link = parseVideoLink(url.data.url);
  if (!link) return { ok: false, error: "unsupported_link" };
  let info: OEmbedInfo;
  try {
    info = await fetchOEmbed(link, ctx.fetch);
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.message === "unavailable" ? "unavailable" : "failed" };
  }
  if (info.durationMs && info.durationMs > LIMITS.maxDurationMs) return { ok: false, error: "too_big" };
  const colours = info.thumbnailUrl ? await ctx.colours(info.thumbnailUrl) : [];
  const vertical = link.vertical || (!!info.width && !!info.height && info.height > info.width);
  const { data: row, error } = await ctx.admin
    .from("videos")
    .insert({
      owner_id: ctx.userId,
      source: link.source,
      provider: link.source,
      external_id: link.externalId,
      external_url: link.url,
      status: "ready",
      duration_ms: info.durationMs,
      width: vertical ? 9 : info.width,
      height: vertical ? 16 : info.height,
      thumbnail_url: info.thumbnailUrl,
      dominant_colours: colours,
      ready_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error) return { ok: false, error: isLimit(error) ? "daily_upload_limit" : "failed" };
  return { ok: true, videoId: row.id as string, source: link.source, externalId: link.externalId, url: link.url, vertical, info, colours };
}
