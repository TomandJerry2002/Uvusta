import "server-only";
import Mux from "@mux/mux-node";
import { WebhookSignatureError, type VideoEvent, type VideoProvider } from "./provider";
import { hlsUrl, thumbnailUrl } from "./playback";

type MuxEvent = { type: string; data: Record<string, unknown> };

/** Maps a verified Mux webhook payload to our normalised event. Exported for tests. */
export function normaliseMuxEvent(event: MuxEvent): VideoEvent {
  const d = event.data ?? {};
  const str = (v: unknown) => (typeof v === "string" ? v : null);
  switch (event.type) {
    case "video.upload.asset_created": {
      const settings = (d.new_asset_settings ?? {}) as Record<string, unknown>;
      return { type: "upload.asset_created", uploadId: String(d.id), assetId: String(d.asset_id), videoId: str(settings.passthrough) };
    }
    case "video.asset.ready": {
      const ids = (d.playback_ids ?? []) as { id: string; policy: string }[];
      const pub = ids.find((p) => p.policy === "public") ?? ids[0];
      const tracks = (d.tracks ?? []) as { type: string; max_width?: number; max_height?: number }[];
      const video = tracks.find((t) => t.type === "video");
      let width = video?.max_width ?? null;
      let height = video?.max_height ?? null;
      // Fall back to the aspect ratio ("16:9") when track sizes are missing.
      if ((!width || !height) && typeof d.aspect_ratio === "string") {
        const [w, h] = d.aspect_ratio.split(":").map(Number);
        if (w > 0 && h > 0) [width, height] = [w, h];
      }
      return {
        type: "asset.ready",
        assetId: String(d.id),
        videoId: str(d.passthrough),
        playbackId: pub ? pub.id : "",
        durationMs: Math.round(Number(d.duration ?? 0) * 1000),
        width,
        height,
      };
    }
    case "video.asset.errored": {
      const errors = (d.errors ?? {}) as { messages?: string[] };
      return { type: "asset.errored", assetId: String(d.id), videoId: str(d.passthrough), error: errors.messages?.join("; ") || "processing failed" };
    }
    case "video.upload.errored":
    case "video.upload.cancelled": {
      const settings = (d.new_asset_settings ?? {}) as Record<string, unknown>;
      return { type: "upload.failed", uploadId: String(d.id), videoId: str(settings.passthrough), error: event.type.endsWith("cancelled") ? "upload cancelled" : "upload failed" };
    }
    default:
      return { type: "ignored", providerType: event.type };
  }
}

export function createMuxProvider(): VideoProvider {
  const mux = new Mux({
    tokenId: process.env.MUX_TOKEN_ID,
    tokenSecret: process.env.MUX_TOKEN_SECRET,
    webhookSecret: process.env.MUX_WEBHOOK_SECRET,
  });

  return {
    name: "mux",
    async createDirectUpload({ videoId, corsOrigin }) {
      const upload = await mux.video.uploads.create({
        cors_origin: corsOrigin,
        // Our videos.id rides along so the webhooks can find the row.
        new_asset_settings: { playback_policies: ["public"], passthrough: videoId, video_quality: "basic" },
        timeout: 3600,
      });
      if (!upload.url) throw new Error("Mux returned no upload URL");
      return { uploadId: upload.id, url: upload.url };
    },
    async deleteAsset(assetId) {
      await mux.video.assets.delete(assetId);
    },
    playbackUrl: hlsUrl,
    thumbnailUrl: (playbackId, opts) => thumbnailUrl(playbackId, opts),
    async parseWebhook(rawBody, headers) {
      if (!process.env.MUX_WEBHOOK_SECRET) throw new WebhookSignatureError("MUX_WEBHOOK_SECRET is not set");
      let event: MuxEvent;
      try {
        event = (await mux.webhooks.unwrap(rawBody, headers)) as unknown as MuxEvent;
      } catch (e) {
        throw new WebhookSignatureError(e instanceof Error ? e.message : "invalid signature");
      }
      return normaliseMuxEvent(event);
    },
  };
}
