// lib/search: colour maths, cursors, URL params, the input schema, the in-memory
// backend, and how the Postgres backend calls the database.
vi.mock("server-only", () => ({}));

import { COLOUR_RADIUS, colourDistance, deltaE, hexToLab, normaliseHex } from "@/lib/search/colour";
import { decodeCursor, encodeCursor } from "@/lib/search/cursor";
import { feedQueryString, parseFeedQuery, sameFeedQuery } from "@/lib/search/url";
import { creatorOf, searchInputSchema } from "@/lib/search/types";
import { MemorySearch } from "@/lib/search/memory";
import { demoEdits } from "@/lib/data/demo";
import { pgSearch, pgSuggest } from "@/lib/search/postgres";
import type { EditCard } from "@/lib/data/types";

describe("colour", () => {
  it("converts sRGB to CIELAB (D65)", () => {
    const close = (a: number[], b: number[]) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 1));
    close(hexToLab("#FFFFFF"), [100, 0, 0]);
    close(hexToLab("#000000"), [0, 0, 0]);
    close(hexToLab("#FF0000"), [53.24, 80.09, 67.2]);
    close(hexToLab("#0000FF"), [32.3, 79.19, -107.86]);
    close(hexToLab("808080"), [53.59, 0, 0]);
  });

  it("measures perceptual distance", () => {
    expect(deltaE(hexToLab("#FF0000"), hexToLab("#FF0000"))).toBe(0);
    // Equal RGB steps aren't equal visual steps: dark greys sit further apart.
    expect(deltaE(hexToLab("#101010"), hexToLab("#202020"))).toBeGreaterThan(deltaE(hexToLab("#E0E0E0"), hexToLab("#F0F0F0")));
  });

  it("scores an edit against wanted colours, preferring dominant ones", () => {
    expect(colourDistance(["#E01010"], ["#E01010"])).toBe(0);
    expect(colourDistance(["#E01010"], ["#000000", "#E01010"])).toBe(2); // rank 1
    expect(colourDistance(["#E01010"], ["#1010E0"])).toBeNull(); // nothing within the radius
    const d = colourDistance(["#E01010", "#1010E0"], ["#E01010"])!; // one of two matches
    expect(d).toBeGreaterThan(COLOUR_RADIUS);
    expect(colourDistance([], ["#E01010"])).toBeNull();
  });

  it("normalises hex input", () => {
    expect(normaliseHex("1a2b3c")).toBe("#1A2B3C");
    expect(normaliseHex("#ABCDEF")).toBe("#ABCDEF");
    expect(normaliseHex("red")).toBeNull();
  });
});

describe("cursors", () => {
  it("round-trip and reject anything else", () => {
    const c = { s: 1.2345678901234567, i: "6f1b2c3d-1111-4222-8333-444455556666", n: "2026-12-27T12:00:00.000Z" };
    expect(decodeCursor(encodeCursor(c))).toEqual(c);
    expect(decodeCursor(null)).toBeNull();
    expect(decodeCursor("not-a-cursor")).toBeNull();
    expect(decodeCursor(Buffer.from(JSON.stringify([1, "x'; drop table", "2026-01-01"])).toString("base64url"))).toBeNull();
    expect(decodeCursor(Buffer.from(JSON.stringify(["1", c.i, c.n])).toString("base64url"))).toBeNull();
    expect(decodeCursor(Buffer.from(JSON.stringify([1, c.i, "never"])).toString("base64url"))).toBeNull();
  });
});

describe("feed query in the URL", () => {
  it("parses one query, facet or colour list", () => {
    expect(parseFeedQuery(new URLSearchParams("q=speed+ramp"))).toEqual({ q: "speed ramp", facet: null, colours: [] });
    expect(parseFeedQuery({ tq: "Speed Ramping" })).toEqual({ q: "", facet: { k: "tq", v: "Speed Ramping" }, colours: [] });
    expect(parseFeedQuery({ color: "1a2b3c,ffeedd,nope", q: "ignored" })).toEqual({ q: "", facet: null, colours: ["#1A2B3C", "#FFEEDD"] });
    expect(parseFeedQuery({ cat: ["Cinematic", "Other"] }).facet).toEqual({ k: "cat", v: "Cinematic" });
    expect(parseFeedQuery({})).toEqual({ q: "", facet: null, colours: [] });
  });

  it("writes it back, and compares by meaning", () => {
    expect(feedQueryString({ q: "speed ramp", facet: null, colours: [] })).toBe("?q=speed+ramp");
    expect(feedQueryString({ q: "", facet: { k: "seq", v: "Intro & Hooks" }, colours: [] })).toBe("?seq=Intro+%26+Hooks");
    expect(feedQueryString({ q: "", facet: null, colours: ["#1A2B3C"] })).toBe("?color=1A2B3C");
    expect(feedQueryString({ q: "", facet: null, colours: [] })).toBe("");
    expect(sameFeedQuery(parseFeedQuery(new URLSearchParams("tq=Speed%20Ramping")), { q: "", facet: { k: "tq", v: "Speed Ramping" }, colours: [] })).toBe(true);
  });
});

describe("search input", () => {
  it("validates what the browser sends", () => {
    expect(searchInputSchema.parse({ q: "  ramp  " }).q).toBe("ramp");
    expect(searchInputSchema.safeParse({ colours: ["#000000", "#111111", "#222222", "#333333", "#444444"] }).success).toBe(false);
    expect(searchInputSchema.safeParse({ colours: ["red"] }).success).toBe(false);
    expect(searchInputSchema.safeParse({ facet: { k: "nope", v: "x" } }).success).toBe(false);
    expect(searchInputSchema.safeParse({ limit: 500 }).success).toBe(false);
    expect(searchInputSchema.safeParse({ q: "x".repeat(121) }).success).toBe(false);
  });

  it("treats a single @word as a creator", () => {
    expect(creatorOf("@noor.frames")).toBe("noor.frames");
    expect(creatorOf("@Noor")).toBe("noor");
    expect(creatorOf("noor")).toBeNull();
    expect(creatorOf("@noor frames")).toBeNull();
  });
});

describe("in-memory backend (demo mode)", () => {
  const edits = demoEdits();
  const mem = new MemorySearch(edits);

  it("pages newest first with cursors", () => {
    const p1 = mem.search({ limit: 6 });
    const p2 = mem.search({ limit: 6, cursor: p1.next });
    const p3 = mem.search({ limit: 6, cursor: p2.next });
    expect(p1.next).toBe("o:6");
    expect(p3.next).toBeNull();
    const all = [...p1.edits, ...p2.edits, ...p3.edits];
    expect(all.map((e) => e.id)).toEqual(edits.map((e) => e.id)); // demo edits are newest first
  });

  it("filters by facet, text and creator", () => {
    const cine = mem.search({ facet: { k: "cat", v: "Cinematic" } }).edits;
    expect(cine.length).toBeGreaterThan(0);
    expect(cine.every((e) => e.tags.cat.includes("Cinematic"))).toBe(true);
    const by = edits[3].by;
    expect(mem.search({ q: by }).edits.every((e) => e.by === by)).toBe(true);
    expect(mem.search({ q: "zzz" }).edits).toEqual([]);
  });

  it("ranks colour matches by Lab distance", () => {
    const tagged: EditCard[] = [
      { ...edits[0], id: "a", colours: ["#40FF40"] },
      { ...edits[1], id: "b", colours: ["#00E000"] },
      { ...edits[2], id: "c", colours: ["#101040"] },
    ];
    expect(new MemorySearch(tagged).search({ colours: ["#00FF00"] }).edits.map((e) => e.id)).toEqual(["a", "b"]);
  });

  it("pins the viewer's unpublished edits above the plain feed only", () => {
    const mine = { ...edits[0], id: "mine", status: "processing" as const, mine: true };
    const m = new MemorySearch([...edits, mine]);
    expect(m.search({}).pinned.map((e) => e.id)).toEqual(["mine"]);
    expect(m.search({ q: "a" }).pinned).toEqual([]);
    expect(m.search({}).edits.some((e) => e.id === "mine")).toBe(false);
  });

  it("suggests techniques, creators and edits", () => {
    const s = mem.suggest("spe");
    expect(s[0]).toMatchObject({ kind: "technique", label: "Speed Ramping", facet: { k: "tq", v: "Speed Ramping" } });
    expect(mem.suggest("s")).toEqual([]);
    const title = edits[0].t.slice(0, 5);
    expect(mem.suggest(title).some((x) => x.kind === "edit" && x.value === edits[0].publicId)).toBe(true);
  });

  it("builds the browse groups like the prototype", () => {
    const b = mem.browse();
    expect(b.groups.map((g) => g.label)).toEqual(["Categories", "Format", "Technique", "Creative Sequences"]);
    expect(b.groups.every((g) => g.values.length === 6)).toBe(true);
    expect(b.groups[0].values[0].thumbs.length).toBeLessThanOrEqual(2);
    expect(b.editors.length).toBeLessThanOrEqual(7);
    expect(new Set(b.editors.map((e) => e.by)).size).toBe(b.editors.length);
  });
});

describe("Postgres backend", () => {
  const row = (id: string, over: Record<string, unknown> = {}) => ({
    id, public_id: "p" + id, title: "T" + id, format: "landscape", status: "published", creator_id: "u1", published_at: "2026-12-27T00:00:00Z",
    creator: { handle: "alice", display_name: "Alice", avatar_url: null, avatar_path: null }, ...over,
  });

  function fakeSupabase(rpcRows: unknown[], cardRows: unknown[]) {
    const rpc = vi.fn(async () => ({ data: rpcRows, error: null }));
    const q: Record<string, unknown> = {};
    for (const k of ["select", "in", "eq", "order"]) q[k] = vi.fn(() => q);
    q.limit = vi.fn(async () => ({ data: [], error: null }));
    q.then = (res: (v: unknown) => void) => res({ data: cardRows, error: null });
    return { rpc, from: vi.fn(() => q), q };
  }

  it("passes the query, facet and cursor through, and hydrates cards in rank order", async () => {
    const sb = fakeSupabase([{ id: "b", score: 0.9 }, { id: "a", score: 0.5 }, { id: "c", score: 0.1 }], [row("a"), row("b")]);
    const page = await pgSearch({ supabase: sb as never, userId: null }, { q: "ramp", facet: { k: "tq", v: "Speed Ramping" }, limit: 2 });
    expect(sb.rpc).toHaveBeenCalledWith("search_edits", expect.objectContaining({ p_q: "ramp", p_technique: "Speed Ramping", p_limit: 3, p_after_id: null }));
    expect(page.edits.map((e) => e.id)).toEqual(["b", "a"]);
    const cur = decodeCursor(page.next)!;
    expect(cur).toMatchObject({ s: 0.5, i: "a" });

    const sb2 = fakeSupabase([], []);
    await pgSearch({ supabase: sb2 as never, userId: null }, { cursor: page.next, limit: 2 });
    expect(sb2.rpc).toHaveBeenCalledWith("search_edits", expect.objectContaining({ p_after_score: 0.5, p_after_id: "a", p_now: cur.n }));
  });

  it("sends @handle as a creator filter and colours as hex", async () => {
    const sb = fakeSupabase([], []);
    await pgSearch({ supabase: sb as never, userId: null }, { q: "@alice" });
    expect(sb.rpc).toHaveBeenCalledWith("search_edits", expect.objectContaining({ p_q: null, p_creator: "alice" }));
    await pgSearch({ supabase: sb as never, userId: null }, { colours: ["#112233"] });
    expect(sb.rpc).toHaveBeenLastCalledWith("search_edits", expect.objectContaining({ p_colours: ["#112233"], p_q: null }));
  });

  it("has no next page when the database returns no extra row", async () => {
    const sb = fakeSupabase([{ id: "a", score: 1 }], [row("a")]);
    expect((await pgSearch({ supabase: sb as never, userId: null }, { limit: 2 })).next).toBeNull();
  });

  it("maps suggestions to facets and edits", async () => {
    const sb = fakeSupabase(
      [
        { kind: "technique", label: "Speed Ramping", value: "Speed ramp", facet: "tq", edit_id: null },
        { kind: "technique", label: "Whip pan", value: "Whip pan", facet: null, edit_id: null },
        { kind: "edit", label: "Ta", value: "Ta", facet: null, edit_id: "a" },
        { kind: "edit", label: "Gone", value: "Gone", facet: null, edit_id: "zz" },
      ],
      [row("a")],
    );
    const s = await pgSuggest({ supabase: sb as never, userId: null }, "sp");
    expect(s.map((x) => [x.kind, x.label, x.value, x.facet])).toEqual([
      ["technique", "Speed Ramping", "Speed ramp", { k: "tq", v: "Speed Ramping" }],
      ["technique", "Whip pan", "Whip pan", null],
      ["edit", "Ta", "pa", null],
    ]);
  });
});
