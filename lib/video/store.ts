import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { VideoStore } from "./webhook";

/** The webhook's VideoStore on Supabase (service role; calls the lifecycle functions). */
export function supabaseVideoStore(admin: SupabaseClient): VideoStore {
  const one = async (column: "asset_id" | "upload_id", value: string) => {
    const { data } = await admin.from("videos").select("id").eq(column, value).limit(1).maybeSingle();
    return (data?.id as string | undefined) ?? null;
  };
  const check = (error: { message: string } | null) => {
    if (error) throw new Error(error.message);
  };
  return {
    async assetCreated(uploadId, assetId) {
      const { data, error } = await admin.rpc("video_asset_created", { p_upload_id: uploadId, p_asset_id: assetId });
      check(error);
      return (data as string | null) ?? null;
    },
    findVideoIdByAsset: (assetId) => one("asset_id", assetId),
    findVideoIdByUpload: (uploadId) => one("upload_id", uploadId),
    async ready(v) {
      const { error } = await admin.rpc("video_ready", {
        p_video_id: v.videoId,
        p_asset_id: v.assetId,
        p_playback_id: v.playbackId,
        p_duration_ms: v.durationMs,
        p_width: v.width,
        p_height: v.height,
        p_thumbnail_url: v.thumbnailUrl,
        p_colours: v.colours,
      });
      check(error);
    },
    async failed(videoId, err) {
      const { error } = await admin.rpc("video_failed", { p_video_id: videoId, p_error: err });
      check(error);
    },
  };
}
