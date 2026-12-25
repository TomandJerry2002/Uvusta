// The feed-search migration against real Postgres (PGlite): feed ranking, text
// relevance (full text + trigram), colour matching in Lab, keyset pagination, facets
// and suggestions.
import { freshDb, signUp, as, type Db } from "./harness";
import { hexToLab, deltaE } from "@/lib/search/colour";

let db: Db;
let alice: string;
let bob: string;
let cara: string;
beforeEach(async () => {
  db = await freshDb();
  alice = await signUp(db, { full_name: "Alice Cuts" }, "alice@example.com");
  bob = await signUp(db, { full_name: "Bob Frames" }, "bob@example.com");
  cara = await signUp(db, { full_name: "Cara Viewer" }, "cara@example.com");
});

const NOW = "2026-12-27T12:00:00Z";
const hoursAgo = (h: number) => new Date(Date.parse(NOW) - h * 3600_000).toISOString();

type Mk = {
  title: string;
  creator?: string;
  hours?: number;
  format?: "landscape" | "portrait" | "square";
  description?: string;
  colours?: string[];
  techniques?: string[]; // slugs
  categories?: string[]; // slugs
  sequences?: string[]; // slugs
  status?: string;
};
/** A published edit, inserted directly (as the table owner) with its tags. */
async function mk(o: Mk) {
  const status = o.status ?? "published";
  const r = await db.query<{ id: string }>(
    `insert into public.edits (slug, creator_id, title, description, rights_declared_at, format, dominant_colours, status, published_at)
     values ('x', $1, $2, $3, now(), $4, $5, $6, $7) returning id`,
    [o.creator ?? alice, o.title, o.description ?? null, o.format ?? "landscape", o.colours ?? [], status, status === "published" ? hoursAgo(o.hours ?? 1) : null],
  );
  const id = r.rows[0].id;
  for (const s of o.techniques ?? []) await db.query("insert into public.edit_techniques select $1, id from public.techniques where slug = $2", [id, s]);
  for (const s of o.categories ?? []) await db.query("insert into public.edit_categories select $1, id from public.categories where slug = $2", [id, s]);
  for (const s of o.sequences ?? []) await db.query("insert into public.edit_creative_sequences select $1, id from public.creative_sequences where slug = $2", [id, s]);
  return id;
}

type Args = { q?: string; category?: string; format?: string; technique?: string; sequence?: string; creator?: string; colours?: string[]; afterScore?: number; afterId?: string; limit?: number };
async function search(viewer: string | null, a: Args = {}) {
  return as(db, viewer, async () =>
    (
      await db.query<{ id: string; score: number }>(
        "select * from public.search_edits($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
        [a.q ?? null, a.category ?? null, a.format ?? null, a.technique ?? null, a.sequence ?? null, a.creator ?? null, a.colours ?? null, a.afterScore ?? null, a.afterId ?? null, NOW, a.limit ?? 16],
      )
    ).rows,
  );
}
const ids = (rows: { id: string }[]) => rows.map((r) => r.id);

describe("feed_score", () => {
  const score = async (hours: number, topicHits: number, followed: boolean) =>
    (await db.query<{ s: number }>("select public.feed_score($1, $2, $3, $4) as s", [hoursAgo(hours), NOW, topicHits, followed])).rows[0].s;

  it("halves recency every 3 days and adds topic and follow boosts", async () => {
    expect(await score(0, 0, false)).toBeCloseTo(1, 6);
    expect(await score(72, 0, false)).toBeCloseTo(0.5, 6);
    expect(await score(144, 0, false)).toBeCloseTo(0.25, 6);
    expect(await score(0, 1, false)).toBeCloseTo(1.25, 6);
    expect(await score(0, 2, false)).toBeCloseTo(1.5, 6);
    expect(await score(0, 5, false)).toBeCloseTo(1.5, 6); // capped at a full match
    expect(await score(0, 0, true)).toBeCloseTo(1.75, 6);
    // A followed creator's edit from 6 days ago ties with a brand-new one.
    expect((await score(144, 0, true)) - (await score(0, 0, false))).toBeCloseTo(0, 6);
    // Edits from the future (published after the page's clock) count as brand new.
    expect(await score(-5, 0, false)).toBeCloseTo(1, 6);
  });
});

describe("feed ranking", () => {
  it("signed out: newest first, published only", async () => {
    const old = await mk({ title: "Old", hours: 100 });
    const mid = await mk({ title: "Mid", hours: 10 });
    const fresh = await mk({ title: "Fresh", hours: 1 });
    await mk({ title: "Processing", status: "processing" });
    expect(ids(await search(null))).toEqual([fresh, mid, old]);
  });

  it("lifts edits that match the viewer's onboarding topics", async () => {
    const fresh = await mk({ title: "Fresh, off-topic", hours: 1 });
    const ramp = await mk({ title: "Ramps", hours: 20, techniques: ["speed-ramp"] });
    // One matching topic (+0.25) beats up to ~30 hours of age. A child technique counts for its parent's topic (Whip pan → Transitions).
    const whip = await mk({ title: "Whips", hours: 24, techniques: ["whip-pan"] });
    const music = await mk({ title: "Music", hours: 30, categories: ["music-videos"] });
    await db.query("insert into public.topic_picks (user_id, topic_slug) values ($1, 'speed-ramps'), ($1, 'transitions'), ($1, 'music-videos')", [cara]);
    expect(ids(await search(cara))).toEqual([ramp, whip, music, fresh]);
    // Others still see plain recency.
    expect(ids(await search(bob))).toEqual([fresh, ramp, whip, music]);
  });

  it("lifts edits from people the viewer follows", async () => {
    const mine = await mk({ title: "Alice, new", hours: 2 });
    const followed = await mk({ title: "Bob, last week", creator: bob, hours: 100 });
    await db.query("insert into public.follows (follower_id, followee_id) values ($1, $2)", [cara, bob]);
    expect(ids(await search(cara))).toEqual([followed, mine]);
    expect(ids(await search(null))).toEqual([mine, followed]);
  });

  it("follows are public to read and written only as yourself", async () => {
    await as(db, cara, () => db.query("insert into public.follows (follower_id, followee_id) values ($1, $2)", [cara, bob]));
    await expect(as(db, cara, () => db.query("insert into public.follows (follower_id, followee_id) values ($1, $2)", [alice, bob]))).rejects.toThrow();
    await expect(as(db, cara, () => db.query("insert into public.follows (follower_id, followee_id) values ($1, $1)", [cara]))).rejects.toThrow();
    expect((await as(db, null, () => db.query("select * from public.follows"))).rows).toHaveLength(1);
  });
});

describe("pagination", () => {
  it("walks every edit exactly once, in order, with keyset cursors", async () => {
    for (let i = 0; i < 37; i++) await mk({ title: "Edit " + i, hours: i % 5 }); // many ties on score
    const seen: string[] = [];
    let after: { score: number; id: string } | null = null;
    for (let page = 0; page < 10; page++) {
      const rows = await search(null, { limit: 16, afterScore: after?.score, afterId: after?.id });
      if (!rows.length) break;
      seen.push(...ids(rows));
      after = rows[rows.length - 1];
      // An edit published mid-scroll (after the page's clock) waits for the next
      // refresh instead of shifting later pages.
      if (page === 0) await mk({ title: "Published while scrolling", hours: -1 });
    }
    expect(seen).toHaveLength(37);
    expect(new Set(seen).size).toBe(37);
    // The same order as one big page.
    expect(ids(await search(null, { limit: 120 }))).toEqual(seen);
  });

  it("pages search and colour results the same way", async () => {
    for (let i = 0; i < 20; i++) await mk({ title: "Speed ramp study " + i, colours: ["#1030C0"], hours: i });
    for (const a of [{ q: "speed ramp" }, { colours: ["#1030C0"] }]) {
      const p1 = await search(null, { ...a, limit: 12 });
      const last = p1[p1.length - 1];
      const p2 = await search(null, { ...a, limit: 12, afterScore: last.score, afterId: last.id });
      expect(p1).toHaveLength(12);
      expect(p2).toHaveLength(8);
      expect(new Set([...ids(p1), ...ids(p2)]).size).toBe(20);
    }
  });
});

describe("text search", () => {
  it("ranks title matches above description matches", async () => {
    const inDesc = await mk({ title: "Night drive", description: "Lots of kinetic type here", hours: 1 });
    const inTitle = await mk({ title: "Kinetic type poster", hours: 50 });
    expect(ids(await search(null, { q: "kinetic type" }))).toEqual([inTitle, inDesc]);
  });

  it("matches techniques, their aliases and facet names, stemmed", async () => {
    const ramp = await mk({ title: "Untitled 1", techniques: ["speed-ramp"] });
    const whip = await mk({ title: "Untitled 2", techniques: ["whip-pan"] });
    await mk({ title: "Untitled 3" });
    expect(ids(await search(null, { q: "speed ramping" }))).toEqual([ramp]);
    expect(ids(await search(null, { q: "time remap" }))).toEqual([ramp]); // alias
    expect(ids(await search(null, { q: "transitions" }))).toEqual([whip]); // parent facet
  });

  it("matches word prefixes while typing, and folds accents", async () => {
    const k = await mk({ title: "Kinetic type for a café" });
    expect(ids(await search(null, { q: "kinet ty" }))).toEqual([k]);
    expect(ids(await search(null, { q: "cafe" }))).toEqual([k]);
  });

  it("forgives typos with trigram similarity", async () => {
    const d = await mk({ title: "Datamosh dreams", techniques: ["datamosh"] });
    await mk({ title: "Calm landscapes" });
    expect(ids(await search(null, { q: "datamsoh" }))).toEqual([d]);
    expect(ids(await search(null, { q: "kinetik" }))).toEqual([]);
  });

  it("finds creators by name or handle, and re-indexes when they rename", async () => {
    const a = await mk({ title: "One", creator: alice });
    await mk({ title: "Two", creator: bob });
    const handle = (await db.query<{ handle: string }>("select handle from public.profiles where id = $1", [alice])).rows[0].handle;
    expect(ids(await search(null, { q: "alice" }))).toEqual([a]);
    expect(ids(await search(null, { q: "@" + handle }))).toEqual([a]);
    await db.query("update public.profiles set display_name = 'Zelda Grades' where id = $1", [alice]);
    expect(ids(await search(null, { q: "zelda" }))).toEqual([a]);
  });

  it("re-indexes when markers and tags change", async () => {
    const e = await mk({ title: "Plain" });
    expect(await search(null, { q: "split screen" })).toEqual([]);
    await db.query("insert into public.markers (edit_id, t_ms, name) values ($1, 1000, 'Split screen')", [e]);
    expect(ids(await search(null, { q: "split screen" }))).toEqual([e]);
    await db.query("insert into public.edit_categories select $1, id from public.categories where slug = 'documentaries'", [e]);
    expect(ids(await search(null, { q: "documentaries" }))).toEqual([e]);
  });

  it("combines a query with facets and never shows unpublished edits", async () => {
    const wide = await mk({ title: "Ramp wide", techniques: ["speed-ramp"], format: "landscape" });
    const tall = await mk({ title: "Ramp tall", techniques: ["speed-ramp"], format: "portrait" });
    await mk({ title: "Ramp draft", techniques: ["speed-ramp"], status: "processing" });
    expect(ids(await search(null, { q: "ramp", format: "Reels" }))).toEqual([tall]);
    expect(ids(await search(null, { q: "ramp", format: "Horizontal Videos" }))).toEqual([wide]);
    expect(new Set(ids(await search(alice, { q: "ramp" })))).toEqual(new Set([wide, tall]));
  });
});

describe("facets", () => {
  it("filter the feed by category, format, technique (with children), sequence and creator", async () => {
    const a = await mk({ title: "A", categories: ["cinematic"], techniques: ["match-cut"], sequences: ["intro-hooks"], format: "portrait" });
    const b = await mk({ title: "B", creator: bob, categories: ["motion-design"], techniques: ["masking"], format: "landscape" });
    expect(ids(await search(null, { category: "Cinematic" }))).toEqual([a]);
    expect(ids(await search(null, { format: "TikTok" }))).toEqual([a]);
    expect(ids(await search(null, { technique: "Transitions" }))).toEqual([a]); // Match cut is a transition
    expect(ids(await search(null, { technique: "Masking" }))).toEqual([b]);
    expect(ids(await search(null, { sequence: "Intro & Hooks" }))).toEqual([a]);
    const bh = (await db.query<{ handle: string }>("select handle from public.profiles where id = $1", [bob])).rows[0].handle;
    expect(ids(await search(null, { creator: "@" + bh }))).toEqual([b]);
  });

  it("browse_facets lists every value with counts and the newest edits", async () => {
    const older = await mk({ title: "Older", categories: ["cinematic"], techniques: ["whip-pan"], hours: 10 });
    const newer = await mk({ title: "Newer", categories: ["cinematic"], format: "portrait", hours: 1 });
    await mk({ title: "Hidden", categories: ["cinematic"], status: "processing" });
    const rows = (await as(db, null, () => db.query<{ kind: string; label: string; n: number; edit_ids: string[] }>("select * from public.browse_facets(2)"))).rows;
    const get = (k: string, l: string) => rows.find((r) => r.kind === k && r.label === l)!;
    expect(rows.filter((r) => r.kind === "cat").map((r) => r.label)).toEqual(["Cinematic", "Short-form Content", "Music Videos", "Commercials & Ads", "Motion Design", "Documentaries"]);
    expect(rows.filter((r) => r.kind === "tq").map((r) => r.label).slice(0, 6)).toEqual(["Speed Ramping", "Match Cuts", "Masking", "Motion Tracking", "Transitions", "Motion Blur"]);
    expect(get("cat", "Cinematic")).toMatchObject({ n: 2, edit_ids: [newer, older] });
    expect(get("cat", "Documentaries")).toMatchObject({ n: 0, edit_ids: [] });
    expect(get("tq", "Transitions")).toMatchObject({ n: 1, edit_ids: [older] });
    expect(get("fmt", "Reels")).toMatchObject({ n: 1, edit_ids: [newer] });
    expect(get("fmt", "YouTube Videos")).toMatchObject({ n: 1, edit_ids: [older] });
  });

  it("trending_editors ranks creators by recent edits", async () => {
    await mk({ title: "a1" });
    await mk({ title: "b1", creator: bob });
    await mk({ title: "b2", creator: bob });
    const rows = (await as(db, null, () => db.query<{ creator_id: string; n: number }>("select * from public.trending_editors(7)"))).rows;
    expect(rows.map((r) => [r.creator_id, r.n])).toEqual([[bob, 2], [alice, 1]]);
  });
});

describe("colour search", () => {
  it("hex_to_lab matches the TypeScript conversion and reference values", async () => {
    for (const hex of ["#FF0000", "#00FF00", "#0000FF", "#FFFFFF", "#000000", "#808080", "#1A2B3C", "#F5DEB3"]) {
      const r = await db.query<{ l: string }>("select public.hex_to_lab($1)::text as l", [hex]);
      const sql = r.rows[0].l.replace(/[()\s]/g, "").split(",").map(Number);
      const ts = hexToLab(hex);
      sql.forEach((v, i) => expect(v).toBeCloseTo(ts[i], 4));
    }
    const red = hexToLab("#FF0000");
    expect(red[0]).toBeCloseTo(53.24, 1);
    expect(red[1]).toBeCloseTo(80.09, 1);
    expect(red[2]).toBeCloseTo(67.2, 1);
  });

  it("stores each edit's colours in Lab and keeps them in step", async () => {
    const e = await mk({ title: "c", colours: ["#112233", "#abcdef", "nope"] });
    const rows = async () => (await db.query<{ rank: number; hex: string }>("select rank, hex from public.edit_colours where edit_id = $1 order by rank", [e])).rows;
    expect(await rows()).toEqual([{ rank: 0, hex: "#112233" }, { rank: 1, hex: "#ABCDEF" }]);
    await db.query("update public.edits set dominant_colours = array['#FF0000'] where id = $1", [e]);
    expect(await rows()).toEqual([{ rank: 0, hex: "#FF0000" }]);
  });

  it("ranks by perceptual distance, where RGB would get it wrong", async () => {
    // For bright green, #40FF40 looks closer than #00E000, though it is further in RGB.
    const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const rgbDist = (x: string, y: string) => Math.hypot(...rgb(x).map((v, i) => v - rgb(y)[i]));
    expect(rgbDist("#00FF00", "#00E000")).toBeLessThan(rgbDist("#00FF00", "#40FF40"));
    expect(deltaE(hexToLab("#00FF00"), hexToLab("#40FF40"))).toBeLessThan(deltaE(hexToLab("#00FF00"), hexToLab("#00E000")));

    const light = await mk({ title: "Light green", colours: ["#40FF40"] });
    const dark = await mk({ title: "Dark green", colours: ["#00E000"] });
    await mk({ title: "Navy", colours: ["#101040"] });
    expect(ids(await search(null, { colours: ["#00FF00"] }))).toEqual([light, dark]);
  });

  it("weights dominant colours and averages over a palette", async () => {
    const mainRed = await mk({ title: "Red first", colours: ["#E01010", "#1010E0"] });
    const minorRed = await mk({ title: "Red third", colours: ["#202020", "#F0F0F0", "#E01010"] });
    expect(ids(await search(null, { colours: ["#E01010"] }))).toEqual([mainRed, minorRed]);
    const both = await mk({ title: "Red and blue", colours: ["#1010E0", "#E01010"] });
    const r = await search(null, { colours: ["#E01010", "#1010E0"] });
    expect(ids(r).slice(0, 2).sort()).toEqual([mainRed, both].sort());
    expect(ids(r)[2]).toBe(minorRed);
  });

  it("ignores invalid colours and respects facets", async () => {
    const tall = await mk({ title: "Tall red", colours: ["#E01010"], format: "portrait" });
    await mk({ title: "Wide red", colours: ["#E01010"], format: "landscape" });
    expect(ids(await search(null, { colours: ["#E01010", "red"], format: "Vertical Videos" }))).toEqual([tall]);
  });
});

describe("suggestions", () => {
  const suggest = async (q: string) =>
    (await as(db, null, () => db.query<{ kind: string; label: string; value: string }>("select * from public.search_suggestions($1, 6)", [q]))).rows;

  it("suggests techniques by prefix, alias or close spelling", async () => {
    expect((await suggest("spee"))[0]).toMatchObject({ kind: "technique", label: "Speed Ramping", value: "Speed ramp", facet: "tq" });
    expect((await suggest("kintic type"))[0]).toMatchObject({ kind: "technique", value: "Kinetic type", facet: null });
    expect((await suggest("roto"))[0]).toMatchObject({ kind: "technique", value: "Masking" });
    expect(await suggest("s")).toEqual([]);
  });

  it("suggests creators with published edits, and published titles", async () => {
    await mk({ title: "Neon city nights", creator: bob });
    await mk({ title: "Neon draft", status: "processing" });
    const bh = (await db.query<{ handle: string }>("select handle from public.profiles where id = $1", [bob])).rows[0].handle;
    expect((await suggest(bh.slice(0, 4))).some((s) => s.kind === "creator" && s.value === "@" + bh)).toBe(true);
    const cara_h = (await db.query<{ handle: string }>("select handle from public.profiles where id = $1", [cara])).rows[0].handle;
    expect((await suggest(cara_h)).some((s) => s.kind === "creator")).toBe(false); // no edits yet
    const neon = await suggest("neon");
    expect(neon.filter((s) => s.kind === "edit").map((s) => s.label)).toEqual(["Neon city nights"]);
  });
});
