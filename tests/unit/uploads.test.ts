// Upload limits and link imports (server side), link parsing, colour extraction and
// the marker rules.
vi.mock("server-only", () => ({}));

import { startImport, startUpload } from "@/lib/video/uploads";
import { parseVideoLink, oembedEndpoint } from "@/lib/video/links";
import { dominantColours } from "@/lib/color/dominant";
import { cleanMarkers, markerProblem, upsertMarker } from "@/lib/data/markers";
import { draftPayloadSchema } from "@/lib/data/draft-schema";
import { LIMITS } from "@/lib/limits";

// A tiny stand-in for the Supabase admin client's insert/update/delete chains.
function fakeAdmin(insertResult: { data?: unknown; error?: { code?: string; message: string } | null } = { data: { id: "video-1" }, error: null }) {
  const calls = { insert: [] as unknown[], update: [] as unknown[], delete: 0 };
  const admin = {
    from: () => ({
      insert: (row: unknown) => {
        calls.insert.push(row);
        return { select: () => ({ single: async () => insertResult }) };
      },
      update: (row: unknown) => {
        calls.update.push(row);
        return { eq: async () => ({ error: null }) };
      },
      delete: () => {
        calls.delete++;
        return { eq: async () => ({ error: null }) };
      },
    }),
  };
  return { admin: admin as never, calls };
}
const provider = (fail = false) =>
  ({
    createDirectUpload: vi.fn(async () => {
      if (fail) throw new Error("mux down");
      return { uploadId: "up_1", url: "https://storage.mux.com/up_1" };
    }),
  }) as never;
const file = { filename: "night drive.mp4", size: 12_000_000, type: "video/mp4" };

describe("startUpload (limits)", () => {
  it("creates the video row, then the direct upload", async () => {
    const { admin, calls } = fakeAdmin();
    const res = await startUpload(file, { userId: "u1", origin: "https://uvusta.app", admin, provider: provider() });
    expect(res).toEqual({ ok: true, videoId: "video-1", uploadUrl: "https://storage.mux.com/up_1" });
    expect(calls.insert[0]).toMatchObject({ owner_id: "u1", source: "upload", size_bytes: 12_000_000, status: "waiting" });
    expect(calls.update[0]).toEqual({ upload_id: "up_1" });
  });

  it("refuses files over 500 MB and non-video types before touching anything", async () => {
    const { admin, calls } = fakeAdmin();
    const ctx = { userId: "u1", origin: "x", admin, provider: provider() };
    expect(await startUpload({ ...file, size: LIMITS.maxBytes + 1 }, ctx)).toEqual({ ok: false, error: "too_big" });
    expect(await startUpload({ ...file, type: "image/gif" }, ctx)).toEqual({ ok: false, error: "wrong_type" });
    expect(await startUpload({ filename: "", size: 1, type: "video/mp4" }, ctx)).toEqual({ ok: false, error: "invalid" });
    expect(await startUpload(null, ctx)).toEqual({ ok: false, error: "invalid" });
    expect(calls.insert).toHaveLength(0);
  });

  it("reports the daily limit the database enforces", async () => {
    const { admin } = fakeAdmin({ data: null, error: { code: "UVLIM", message: "daily_upload_limit" } });
    expect(await startUpload(file, { userId: "u1", origin: "x", admin, provider: provider() })).toEqual({ ok: false, error: "daily_upload_limit" });
  });

  it("doesn't count a failed provider call against the limit", async () => {
    const { admin, calls } = fakeAdmin();
    expect(await startUpload(file, { userId: "u1", origin: "x", admin, provider: provider(true) })).toEqual({ ok: false, error: "failed" });
    expect(calls.delete).toBe(1);
  });
});

describe("link imports", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", { source: "youtube", externalId: "dQw4w9WgXcQ", vertical: false }],
    ["https://youtu.be/dQw4w9WgXcQ?t=10", { source: "youtube", externalId: "dQw4w9WgXcQ", vertical: false }],
    ["https://youtube.com/shorts/dQw4w9WgXcQ", { source: "youtube", externalId: "dQw4w9WgXcQ", vertical: true }],
    ["https://m.youtube.com/embed/dQw4w9WgXcQ", { source: "youtube", externalId: "dQw4w9WgXcQ", vertical: false }],
    ["https://vimeo.com/76979871", { source: "vimeo", externalId: "76979871", vertical: false }],
    ["https://vimeo.com/76979871/abc123def0", { source: "vimeo", externalId: "76979871/abc123def0", vertical: false }],
    ["https://player.vimeo.com/video/76979871?h=abc123def0", { source: "vimeo", externalId: "76979871/abc123def0", vertical: false }],
  ])("recognises %s", (url, out) => expect(parseVideoLink(url)).toMatchObject(out));

  it.each(["https://drive.google.com/file/d/abc/view", "https://www.youtube.com/watch?v=short", "ftp://vimeo.com/1", "not a url", "https://vimeo.com/about"])(
    "rejects %s",
    (url) => expect(parseVideoLink(url)).toBeNull(),
  );

  it("uses the providers' oEmbed endpoints", () => {
    expect(oembedEndpoint(parseVideoLink("https://youtu.be/dQw4w9WgXcQ")!)).toBe(
      "https://www.youtube.com/oembed?format=json&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DdQw4w9WgXcQ",
    );
    expect(oembedEndpoint(parseVideoLink("https://vimeo.com/76979871")!)).toBe("https://vimeo.com/api/oembed.json?url=https%3A%2F%2Fvimeo.com%2F76979871");
  });

  it("imports a video: oEmbed details, thumbnail colours, a ready video row", async () => {
    const { admin, calls } = fakeAdmin();
    const fetch = vi.fn(async () => Response.json({ title: "Side B montage", author_name: "Tape Deck", thumbnail_url: "https://i.vimeocdn.com/t.jpg", width: 640, height: 360, duration: 45 }));
    const colours = vi.fn(async () => ["#FF6A2B"]);
    const res = await startImport({ url: "https://vimeo.com/76979871" }, { userId: "u1", admin, fetch: fetch as never, colours });
    expect(res).toMatchObject({ ok: true, videoId: "video-1", source: "vimeo", info: { title: "Side B montage", authorName: "Tape Deck", durationMs: 45000 }, colours: ["#FF6A2B"] });
    expect(calls.insert[0]).toMatchObject({ owner_id: "u1", source: "vimeo", external_id: "76979871", status: "ready", duration_ms: 45000, dominant_colours: ["#FF6A2B"] });
  });

  it("explains unsupported, unavailable and too-long links, and the daily limit", async () => {
    const colours = async () => [];
    expect(await startImport({ url: "https://drive.google.com/x" }, { userId: "u1", admin: fakeAdmin().admin, colours })).toEqual({ ok: false, error: "unsupported_link" });
    const gone = vi.fn(async () => new Response("", { status: 404 }));
    expect(await startImport({ url: "https://youtu.be/dQw4w9WgXcQ" }, { userId: "u1", admin: fakeAdmin().admin, fetch: gone as never, colours })).toEqual({ ok: false, error: "unavailable" });
    const long = vi.fn(async () => Response.json({ title: "Feature film", duration: 7200 }));
    expect(await startImport({ url: "https://vimeo.com/76979871" }, { userId: "u1", admin: fakeAdmin().admin, fetch: long as never, colours })).toEqual({ ok: false, error: "too_big" });
    const ok = vi.fn(async () => Response.json({ title: "Clip" }));
    const limited = fakeAdmin({ data: null, error: { code: "UVLIM", message: "daily_upload_limit" } });
    expect(await startImport({ url: "https://vimeo.com/76979871" }, { userId: "u1", admin: limited.admin, fetch: ok as never, colours })).toEqual({ ok: false, error: "daily_upload_limit" });
  });
});

describe("dominant colours", () => {
  it("finds the main colours, largest first, merging near-duplicates", () => {
    const w = 40, h = 40, data = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        // 75% red (two near shades), 25% blue
        const [r, g, b] = x < 30 ? (y % 2 ? [220, 20, 30] : [210, 25, 35]) : [20, 40, 200];
        data.set([r, g, b, 255], i);
      }
    const c = dominantColours({ data, width: w, height: h });
    expect(c).toHaveLength(2);
    expect(c[0]).toMatch(/^#D[0-9A-F]1[0-9A-F]2[0-9A-F]$/);
    expect(c[1]).toBe("#1428C8");
  });

  it("ignores transparent pixels", () => {
    const data = new Uint8Array(4 * 4 * 4); // all transparent black
    expect(dominantColours({ data, width: 4, height: 4 })).toEqual([]);
  });
});

describe("markers", () => {
  it("explains what's wrong with a marker", () => {
    expect(markerProblem({ t_ms: 1000, name: "  " }, 20000, 0)).toBe("empty_name");
    expect(markerProblem({ t_ms: 1000, name: "x".repeat(61) }, 20000, 0)).toBe("name_too_long");
    expect(markerProblem({ t_ms: 21000, name: "Late" }, 20000, 0)).toBe("out_of_range");
    expect(markerProblem({ t_ms: -5, name: "Early" }, null, 0)).toBe("out_of_range");
    expect(markerProblem({ t_ms: 1000, name: "Busy" }, 20000, LIMITS.maxMarkers)).toBe("too_many");
    expect(markerProblem({ t_ms: 1000, name: "Whip pan" }, 20000, 3)).toBeNull();
  });

  it("rounds to 0.1 s, replaces a marker at the same moment, keeps time order", () => {
    let list = upsertMarker([], { t_ms: 5040, name: "Match cut" }, 20000);
    list = upsertMarker(list, { t_ms: 1000, name: "Speed ramp" }, 20000);
    list = upsertMarker(list, { t_ms: 4980, name: "Whip pan" }, 20000);
    expect(list).toEqual([
      { t_ms: 1000, name: "Speed ramp" },
      { t_ms: 5000, name: "Whip pan" },
    ]);
    expect(upsertMarker(list, { t_ms: 99999, name: "Past the end" }, 20000)).toEqual(list);
  });

  it("cleans markers loaded from a draft", () => {
    expect(cleanMarkers([{ t_ms: 3000, name: " B " }, { t_ms: 1000, name: "A" }, { t_ms: "x", name: "bad" }, { t_ms: 2000, name: "" }, null], 20000)).toEqual([
      { t_ms: 1000, name: "A" },
      { t_ms: 3000, name: "B" },
    ]);
    expect(cleanMarkers("nope", null)).toEqual([]);
  });

  it("draft payloads are bounded", () => {
    expect(draftPayloadSchema.parse({})).toMatchObject({ title: "", markers: [], rights: false });
    expect(draftPayloadSchema.safeParse({ title: "x".repeat(81) }).success).toBe(false);
    expect(draftPayloadSchema.safeParse({ markers: Array.from({ length: 51 }, (_, i) => ({ t_ms: i * 100, name: "m" })) }).success).toBe(false);
    expect(draftPayloadSchema.safeParse({ format: "diagonal" }).success).toBe(false);
  });
});
