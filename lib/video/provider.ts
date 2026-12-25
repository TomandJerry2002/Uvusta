import "server-only";

// The video host behind uploads and playback. Everything provider-specific lives behind
// this interface (Mux today, see ./mux.ts), so Cloudflare Stream or another host can be
// swapped in by adding an implementation and setting VIDEO_PROVIDER.

/** Provider webhooks, normalised. `videoId` is our videos.id when the provider echoes it. */
export type VideoEvent =
  | { type: "upload.asset_created"; uploadId: string; assetId: string; videoId: string | null }
  | {
      type: "asset.ready";
      assetId: string;
      videoId: string | null;
      playbackId: string;
      durationMs: number;
      width: number | null;
      height: number | null;
    }
  | { type: "asset.errored"; assetId: string; videoId: string | null; error: string }
  | { type: "upload.failed"; uploadId: string; videoId: string | null; error: string }
  | { type: "ignored"; providerType: string };

export class WebhookSignatureError extends Error {}

export interface VideoProvider {
  readonly name: string;
  /** A resumable direct-upload URL the browser sends the file to. */
  createDirectUpload(opts: { videoId: string; corsOrigin: string }): Promise<{ uploadId: string; url: string }>;
  /** Removes an asset (e.g. one over the length limit). */
  deleteAsset(assetId: string): Promise<void>;
  /** Adaptive (HLS) stream URL. */
  playbackUrl(playbackId: string): string;
  /** Still image of the video. */
  thumbnailUrl(playbackId: string, opts?: { width?: number; timeSec?: number }): string;
  /** Verifies the signature and normalises the event. Throws WebhookSignatureError. */
  parseWebhook(rawBody: string, headers: Headers): Promise<VideoEvent>;
}

let cached: VideoProvider | null = null;

export async function getVideoProvider(): Promise<VideoProvider> {
  if (cached) return cached;
  const name = process.env.VIDEO_PROVIDER ?? "mux";
  switch (name) {
    case "mux": {
      const { createMuxProvider } = await import("./mux");
      cached = createMuxProvider();
      return cached;
    }
    default:
      throw new Error(`Unknown VIDEO_PROVIDER "${name}"`);
  }
}

export function videoProviderConfigured(): boolean {
  return !!(process.env.MUX_TOKEN_ID && process.env.MUX_TOKEN_SECRET);
}
