// Provider webhooks: Mux payload mapping, what each event does, and the route's
// signature check.
vi.mock("server-only", () => ({}));

import { normaliseMuxEvent } from "@/lib/video/mux";
import { handleVideoEvent, type VideoStore, type WebhookDeps } from "@/lib/video/webhook";
import { LIMITS } from "@/lib/limits";

function fakeStore(over: Partial<VideoStore> = {}) {
  return {
    assetCreated: vi.fn(async () => "video-1"),
    findVideoIdByAsset: vi.fn(async () => "video-1"),
    findVideoIdByUpload: vi.fn(async () => "video-1"),
    ready: vi.fn(async () => {}),
    failed: vi.fn(async () => {}),
    ...over,
  };
}
function deps(store = fakeStore()): WebhookDeps & { store: ReturnType<typeof fakeStore>; deleteAsset: ReturnType<typeof vi.fn>; colours: ReturnType<typeof vi.fn> } {
  return {
    store,
    deleteAsset: vi.fn(async () => {}),
    thumbnailUrl: (pid: string, o?: { width?: number }) => `https://image.mux.com/${pid}/thumbnail.jpg?width=${o?.width}`,
    colours: vi.fn(async () => ["#AA0000", "#00AA00"]),
  } as never;
}

describe("Mux events", () => {
  it("maps asset.ready: playback id, length, size, our video id", () => {
    const e = normaliseMuxEvent({
      type: "video.asset.ready",
      data: {
        id: "asset_1",
        passthrough: "video-1",
        duration: 14.567,
        playback_ids: [{ id: "signed_x", policy: "signed" }, { id: "pub_1", policy: "public" }],
        tracks: [{ type: "audio" }, { type: "video", max_width: 1080, max_height: 1920 }],
      },
    });
    expect(e).toEqual({ type: "asset.ready", assetId: "asset_1", videoId: "video-1", playbackId: "pub_1", durationMs: 14567, width: 1080, height: 1920 });
  });

  it("falls back to the aspect ratio when track sizes are missing", () => {
    const e = normaliseMuxEvent({ type: "video.asset.ready", data: { id: "a", duration: 3, aspect_ratio: "16:9", playback_ids: [{ id: "p", policy: "public" }] } });
    expect(e).toMatchObject({ width: 16, height: 9, videoId: null });
  });

  it("maps upload, error and unknown events", () => {
    expect(normaliseMuxEvent({ type: "video.upload.asset_created", data: { id: "up_1", asset_id: "asset_1", new_asset_settings: { passthrough: "video-1" } } })).toEqual({
      type: "upload.asset_created",
      uploadId: "up_1",
      assetId: "asset_1",
      videoId: "video-1",
    });
    expect(normaliseMuxEvent({ type: "video.asset.errored", data: { id: "a", errors: { messages: ["bad codec"] } } })).toMatchObject({ type: "asset.errored", error: "bad codec" });
    expect(normaliseMuxEvent({ type: "video.upload.cancelled", data: { id: "up_1" } })).toMatchObject({ type: "upload.failed", error: "upload cancelled" });
    expect(normaliseMuxEvent({ type: "video.asset.static_renditions.ready", data: {} })).toEqual({ type: "ignored", providerType: "video.asset.static_renditions.ready" });
  });
});

describe("handleVideoEvent", () => {
  const readyEvent = { type: "asset.ready" as const, assetId: "asset_1", videoId: "video-1", playbackId: "pub_1", durationMs: 20000, width: 1920, height: 1080 };

  it("stores playback id, length, size, thumbnail and dominant colours", async () => {
    const d = deps();
    expect(await handleVideoEvent(readyEvent, d)).toBe("ready");
    expect(d.colours).toHaveBeenCalledWith("https://image.mux.com/pub_1/thumbnail.jpg?width=96");
    expect(d.store.ready).toHaveBeenCalledWith({
      videoId: "video-1",
      assetId: "asset_1",
      playbackId: "pub_1",
      durationMs: 20000,
      width: 1920,
      height: 1080,
      thumbnailUrl: "https://image.mux.com/pub_1/thumbnail.jpg?width=1280",
      colours: ["#AA0000", "#00AA00"],
    });
  });

  it("removes videos over the length limit and marks them failed", async () => {
    const d = deps();
    expect(await handleVideoEvent({ ...readyEvent, durationMs: LIMITS.maxDurationMs + 1 }, d)).toBe("too_long");
    expect(d.deleteAsset).toHaveBeenCalledWith("asset_1");
    expect(d.store.failed).toHaveBeenCalledWith("video-1", "too_long");
    expect(d.store.ready).not.toHaveBeenCalled();
  });

  it("still publishes when colour extraction fails", async () => {
    const d = deps();
    d.colours.mockRejectedValueOnce(new Error("decode"));
    expect(await handleVideoEvent(readyEvent, d)).toBe("ready");
    expect(vi.mocked(d.store.ready).mock.calls[0][0].colours).toEqual([]);
  });

  it("finds the video by asset when the provider didn't echo our id", async () => {
    const d = deps();
    await handleVideoEvent({ ...readyEvent, videoId: null }, d);
    expect(d.store.findVideoIdByAsset).toHaveBeenCalledWith("asset_1");
    expect(d.store.ready).toHaveBeenCalled();
  });

  it("links assets to uploads, records failures, ignores what it doesn't know", async () => {
    const d = deps();
    expect(await handleVideoEvent({ type: "upload.asset_created", uploadId: "up_1", assetId: "asset_1", videoId: "video-1" }, d)).toBe("asset_created");
    expect(d.store.assetCreated).toHaveBeenCalledWith("up_1", "asset_1");
    expect(await handleVideoEvent({ type: "asset.errored", assetId: "asset_1", videoId: null, error: "bad codec" }, d)).toBe("failed");
    expect(d.store.failed).toHaveBeenCalledWith("video-1", "bad codec");
    expect(await handleVideoEvent({ type: "upload.failed", uploadId: "up_1", videoId: null, error: "upload cancelled" }, d)).toBe("failed");
    expect(await handleVideoEvent({ type: "ignored", providerType: "x" }, d)).toBe("ignored");
  });

  it("reports events for videos it doesn't have", async () => {
    const d = deps(fakeStore({ findVideoIdByAsset: vi.fn(async () => null), assetCreated: vi.fn(async () => null) }));
    expect(await handleVideoEvent({ ...readyEvent, videoId: null }, d)).toBe("unknown_video");
    expect(await handleVideoEvent({ type: "upload.asset_created", uploadId: "u", assetId: "a", videoId: null }, d)).toBe("unknown_video");
  });
});

describe("/api/webhooks/mux", () => {
  it("rejects bad signatures with 400 and handles verified events", async () => {
    vi.resetModules();
    const { WebhookSignatureError } = await import("@/lib/video/provider");
    const parse = vi.fn();
    vi.doMock("@/lib/video/provider", async (orig) => ({
      ...(await orig<typeof import("@/lib/video/provider")>()),
      getVideoProvider: async () => ({ parseWebhook: parse, deleteAsset: vi.fn(), thumbnailUrl: () => "https://x/t.jpg" }),
    }));
    const rpc = vi.fn(async () => ({ data: "video-1", error: null }));
    vi.doMock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => ({ rpc }) }));
    vi.doMock("@/lib/color/extract", () => ({ coloursFromImageUrl: async () => [] }));
    const { POST } = await import("@/app/api/webhooks/mux/route");

    parse.mockRejectedValueOnce(new WebhookSignatureError("bad"));
    const bad = await POST(new Request("http://x/api/webhooks/mux", { method: "POST", body: "{}" }));
    expect(bad.status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();

    parse.mockResolvedValueOnce({ type: "upload.asset_created", uploadId: "up_1", assetId: "asset_1", videoId: "video-1" });
    const ok = await POST(new Request("http://x/api/webhooks/mux", { method: "POST", body: "{}" }));
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ ok: true, outcome: "asset_created" });
    expect(rpc).toHaveBeenCalledWith("video_asset_created", { p_upload_id: "up_1", p_asset_id: "asset_1" });

    // A database failure returns 500 so Mux retries.
    rpc.mockResolvedValueOnce({ data: null, error: { message: "down" } } as never);
    parse.mockResolvedValueOnce({ type: "upload.asset_created", uploadId: "up_2", assetId: "asset_2", videoId: null });
    const retry = await POST(new Request("http://x/api/webhooks/mux", { method: "POST", body: "{}" }));
    expect(retry.status).toBe(500);
  });
});
