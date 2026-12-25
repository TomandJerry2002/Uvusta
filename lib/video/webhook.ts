import { LIMITS } from "@/lib/limits";
import type { VideoEvent } from "./provider";

// What a provider webhook does to our data. Dependencies are passed in, so the logic
// is tested without Mux or a database (tests/unit/webhook.test.ts).

export type VideoStore = {
  assetCreated(uploadId: string, assetId: string): Promise<string | null>;
  findVideoIdByAsset(assetId: string): Promise<string | null>;
  findVideoIdByUpload(uploadId: string): Promise<string | null>;
  ready(v: { videoId: string; assetId: string; playbackId: string; durationMs: number; width: number | null; height: number | null; thumbnailUrl: string; colours: string[] }): Promise<void>;
  failed(videoId: string, error: string): Promise<void>;
};

export type WebhookDeps = {
  store: VideoStore;
  deleteAsset(assetId: string): Promise<void>;
  thumbnailUrl(playbackId: string, opts?: { width?: number }): string;
  colours(imageUrl: string): Promise<string[]>;
};

export type WebhookOutcome = "asset_created" | "ready" | "too_long" | "failed" | "ignored" | "unknown_video";

export async function handleVideoEvent(event: VideoEvent, deps: WebhookDeps): Promise<WebhookOutcome> {
  const { store } = deps;
  switch (event.type) {
    case "upload.asset_created": {
      const id = await store.assetCreated(event.uploadId, event.assetId);
      return id ? "asset_created" : "unknown_video";
    }
    case "asset.ready": {
      const videoId = event.videoId ?? (await store.findVideoIdByAsset(event.assetId));
      if (!videoId) return "unknown_video";
      // Length is only known now; anything over the limit is removed.
      if (event.durationMs > LIMITS.maxDurationMs) {
        await deps.deleteAsset(event.assetId).catch(() => {});
        await store.failed(videoId, "too_long");
        return "too_long";
      }
      if (!event.playbackId) {
        await store.failed(videoId, "no_playback_id");
        return "failed";
      }
      const colours = await deps.colours(deps.thumbnailUrl(event.playbackId, { width: 96 })).catch(() => []);
      await store.ready({
        videoId,
        assetId: event.assetId,
        playbackId: event.playbackId,
        durationMs: Math.max(1, event.durationMs),
        width: event.width,
        height: event.height,
        thumbnailUrl: deps.thumbnailUrl(event.playbackId, { width: 1280 }),
        colours,
      });
      return "ready";
    }
    case "asset.errored": {
      const videoId = event.videoId ?? (await store.findVideoIdByAsset(event.assetId));
      if (!videoId) return "unknown_video";
      await store.failed(videoId, event.error);
      return "failed";
    }
    case "upload.failed": {
      const videoId = event.videoId ?? (await store.findVideoIdByUpload(event.uploadId));
      if (!videoId) return "unknown_video";
      await store.failed(videoId, event.error);
      return "failed";
    }
    default:
      return "ignored";
  }
}
