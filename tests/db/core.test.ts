// The core-loop migration against real Postgres (PGlite): limits, publishing, the
// video lifecycle the webhook drives, marker rules and row-level security.
import { freshDb, signUp, as, asService, errorCode, type Db } from "./harness";
import { LIMITS } from "@/lib/limits";

let db: Db;
let alice: string;
let bob: string;
beforeEach(async () => {
  db = await freshDb();
  alice = await signUp(db, { full_name: "Alice Cuts" }, "alice@example.com");
  bob = await signUp(db, { full_name: "Bob Frames" }, "bob@example.com");
});

/** A video row as the upload route creates it (service role). */
async function video(owner: string, over: Record<string, unknown> = {}) {
  const cols = { owner_id: owner, source: "upload", filename: "edit.mp4", size_bytes: 1000, status: "waiting", ...over };
  const keys = Object.keys(cols);
  const r = await asService(db, () =>
    db.query<{ id: string }>(`insert into public.videos (${keys.join(", ")}) values (${keys.map((_, i) => "$" + (i + 1)).join(", ")}) returning id`, Object.values(cols)),
  );
  return r.rows[0].id;
}
async function ready(videoId: string, durationMs = 20000) {
  await asService(db, () =>
    db.query("select public.video_ready($1, 'asset1', 'play1', $2, 1920, 1080, 'https://image.mux.com/play1/thumbnail.jpg', array['#112233','#445566'])", [videoId, durationMs]),
  );
}
async function draft(owner: string, videoId: string | null, payload: Record<string, unknown>) {
  const r = await as(db, owner, () => db.query<{ id: string }>("insert into public.drafts (video_id, payload) values ($1, $2) returning id", [videoId, JSON.stringify(payload)]));
  return r.rows[0].id;
}
const publish = (owner: string, draftId: string, rights = true, credit: string | null = null) =>
  as(db, owner, () => db.query<{ p: { public_id: string; status: string; id: string } }>("select public.publish_draft($1, $2, $3) as p", [draftId, rights, credit]));
const edit = async (id: string) => (await db.query<Record<string, unknown>>("select * from public.edits where id = $1", [id])).rows[0];

const markers = [
  { t_ms: 2000, name: "Speed ramping" },
  { t_ms: 9000, name: "Whip pan" },
  { t_ms: 12000, name: "Something new" },
];

describe("limits", () => {
  it("the database and lib/limits.ts agree", async () => {
    const r = await db.query<{ l: Record<string, number> }>("select public.upload_limits() as l");
    expect(r.rows[0].l).toEqual({ max_bytes: LIMITS.maxBytes, max_duration_ms: LIMITS.maxDurationMs, uploads_per_day: LIMITS.uploadsPerDay, max_markers: LIMITS.maxMarkers });
  });

  it("caps new videos per user per day, counted in the database", async () => {
    for (let i = 0; i < LIMITS.uploadsPerDay; i++) await video(alice);
    expect(await errorCode(video(alice))).toBe("UVLIM");
    await video(bob); // others are unaffected
    // Older uploads fall out of the 24-hour window.
    await db.query("update public.videos set created_at = now() - interval '25 hours' where owner_id = $1", [alice]);
    await video(alice);
  });

  it("rejects files over 500 MB and uploads without a size", async () => {
    expect(await errorCode(video(alice, { size_bytes: LIMITS.maxBytes + 1 }))).toBe("23514");
    expect(await errorCode(video(alice, { size_bytes: null }))).toBe("23514");
  });

  it("won't publish a video over 10 minutes", async () => {
    const v = await video(alice);
    await ready(v, LIMITS.maxDurationMs + 1000);
    const d = await draft(alice, v, { title: "Too long" });
    expect(await errorCode(publish(alice, d))).toBe("22023");
  });
});

describe("publishing", () => {
  it("turns a draft into a published edit with markers and techniques", async () => {
    const v = await video(alice);
    await ready(v);
    const d = await draft(alice, v, { title: "  Night drive  ", description: "Ramps on the beat", original_link: "https://vimeo.com/1", format: "landscape", markers, rights: true });
    const r = (await publish(alice, d, true, "Kaito")).rows[0].p;
    expect(r.status).toBe("published");
    expect(r.public_id).toMatch(/^[A-Za-z0-9]{10}$/);
    const e = await edit(r.id);
    expect(e).toMatchObject({ title: "Night drive", slug: "night-drive", format: "landscape", aspect_ratio: "1920 / 1080", duration_ms: 20000, playback_id: "play1", credit_name: "Kaito", marker_count: 3, technique_count: 2 });
    expect(e.rights_declared_at).toBeTruthy();
    expect(e.dominant_colours).toEqual(["#112233", "#445566"]);
    const t = await db.query<{ label: string }>("select t.label from public.markers m join public.techniques t on t.id = m.technique_id where m.edit_id = $1 order by m.t_ms", [r.id]);
    expect(t.rows.map((x) => x.label)).toEqual(["Speed ramp", "Whip pan"]); // "Something new" matches nothing
    expect((await db.query("select 1 from public.drafts where id = $1", [d])).rows).toHaveLength(0);
  });

  it("publishes before processing finishes, then goes live when the video is ready", async () => {
    const v = await video(alice);
    const d = await draft(alice, v, { title: "Still processing" });
    const r = (await publish(alice, d)).rows[0].p;
    expect(r.status).toBe("processing");
    expect((await edit(r.id)).published_at).toBeNull();
    await ready(v);
    const e = await edit(r.id);
    expect(e.status).toBe("published");
    expect(e.published_at).toBeTruthy();
    expect(e.playback_id).toBe("play1");
  });

  it("marks the edit failed when processing fails", async () => {
    const v = await video(alice);
    const d = await draft(alice, v, { title: "Broken" });
    const r = (await publish(alice, d)).rows[0].p;
    await asService(db, () => db.query("select public.video_failed($1, 'too_long')", [v]));
    expect((await edit(r.id)).status).toBe("failed");
  });

  it("requires the rights declaration, a title, a video and the caller's own draft", async () => {
    const v = await video(alice);
    await ready(v);
    const d = await draft(alice, v, { title: "Mine" });
    expect(await errorCode(publish(alice, d, false))).toBe("22023");
    expect(await errorCode(publish(bob, d))).toBe("P0002"); // someone else's draft
    expect(await errorCode(publish(alice, await draft(alice, v, { title: "" })))).toBe("22023");
    expect(await errorCode(publish(alice, await draft(alice, null, { title: "No video" })))).toBe("22023");
    expect(await errorCode(publish(alice, await draft(alice, v, { title: "Bad link", original_link: "javascript:alert(1)" })))).toBe("22023");
    expect(await errorCode(as(db, null, () => db.query("select public.publish_draft($1, true, null)", [d])))).toBe("42501");
  });

  it("a video can be published only once", async () => {
    const v = await video(alice);
    await ready(v);
    await publish(alice, await draft(alice, v, { title: "First" }));
    expect(await errorCode(publish(alice, await draft(alice, v, { title: "Again" })))).toBe("23505");
  });
});

describe("markers", () => {
  async function liveEdit(owner = alice, durationMs = 20000) {
    const v = await video(owner);
    await ready(v, durationMs);
    return (await publish(owner, await draft(owner, v, { title: "Edit" }))).rows[0].p.id;
  }
  const add = (owner: string, editId: string, t: number, name: string) =>
    as(db, owner, () => db.query("insert into public.markers (edit_id, t_ms, name) values ($1, $2, $3)", [editId, t, name]));

  it("must sit inside the video and have a name", async () => {
    const e = await liveEdit();
    expect(await errorCode(add(alice, e, 20001, "Past the end"))).toBe("22023");
    expect(await errorCode(add(alice, e, -1, "Negative"))).toBe("23514");
    expect(await errorCode(add(alice, e, 1000, "   "))).toBe("23514");
    expect(await errorCode(add(alice, e, 1000, "x".repeat(61)))).toBe("23514");
    await add(alice, e, 1000, "  Match cut  ");
    const m = await db.query<{ name: string; technique_id: number | null }>("select name, technique_id from public.markers where edit_id = $1", [e]);
    expect(m.rows[0].name).toBe("Match cut");
    expect(m.rows[0].technique_id).not.toBeNull();
  });

  it("one marker per moment, and at most 50 per edit", async () => {
    const e = await liveEdit(alice, LIMITS.maxDurationMs);
    await add(alice, e, 1000, "One");
    expect(await errorCode(add(alice, e, 1000, "Same moment"))).toBe("23505");
    for (let i = 1; i < LIMITS.maxMarkers; i++) await add(alice, e, 1000 + i * 100, "M" + i);
    expect(await errorCode(add(alice, e, 99999, "Fifty-first"))).toBe("22023");
  });

  it("only the edit's creator can add, change or remove markers", async () => {
    const e = await liveEdit();
    expect(await errorCode(add(bob, e, 1000, "Not mine"))).toBe("42501");
    await add(alice, e, 1000, "Mine");
    const upd = await as(db, bob, () => db.query("update public.markers set name = 'hijacked' where edit_id = $1", [e]));
    expect(upd.affectedRows).toBe(0);
    const del = await as(db, bob, () => db.query("delete from public.markers where edit_id = $1", [e]));
    expect(del.affectedRows).toBe(0);
  });
});

describe("row-level security", () => {
  async function published(owner: string) {
    const v = await video(owner);
    await ready(v);
    return (await publish(owner, await draft(owner, v, { title: "Public", markers }))).rows[0].p.id;
  }
  async function processing(owner: string) {
    const v = await video(owner);
    return (await publish(owner, await draft(owner, v, { title: "Not yet" }))).rows[0].p.id;
  }

  it("a user cannot edit or delete another user's edit", async () => {
    const e = await published(alice);
    const upd = await as(db, bob, () => db.query("update public.edits set title = 'Stolen' where id = $1", [e]));
    expect(upd.affectedRows).toBe(0);
    const del = await as(db, bob, () => db.query("delete from public.edits where id = $1", [e]));
    expect(del.affectedRows).toBe(0);
    expect((await edit(e)).title).toBe("Public");
  });

  it("creators can fix their text but not status, video or counts, and can delete", async () => {
    const e = await published(alice);
    const r = await as(db, alice, () => db.query("update public.edits set title = 'Renamed', credit_name = 'Someone' where id = $1", [e]));
    expect(r.affectedRows).toBe(1);
    for (const col of ["status = 'published'", "playback_id = 'other'", "like_count = 999", "creator_id = '" + bob + "'", "published_at = now()"]) {
      expect(await errorCode(as(db, alice, () => db.query(`update public.edits set ${col} where id = $1`, [e])))).toBe("42501");
    }
    expect((await as(db, alice, () => db.query("delete from public.edits where id = $1", [e]))).affectedRows).toBe(1);
  });

  it("nobody inserts edits directly: only publish_draft creates them", async () => {
    expect(
      await errorCode(
        as(db, alice, () => db.query("insert into public.edits (slug, creator_id, title, rights_declared_at, format, status, published_at) values ('x', $1, 'Fake', now(), 'portrait', 'published', now())", [alice])),
      ),
    ).toBe("42501");
  });

  it("published edits and their markers are public; unpublished ones only for their creator", async () => {
    const pub = await published(alice);
    const wip = await processing(alice);
    const seen = (uid: string | null) => as(db, uid, () => db.query<{ id: string }>("select id from public.edits")).then((r) => r.rows.map((x) => x.id));
    expect(await seen(null)).toEqual([pub]);
    expect(await seen(bob)).toEqual([pub]);
    expect((await seen(alice)).sort()).toEqual([pub, wip].sort());
    const m = await as(db, null, () => db.query("select * from public.markers where edit_id = $1", [pub]));
    expect(m.rows).toHaveLength(3);
    const t = await as(db, null, () => db.query("select * from public.edit_techniques where edit_id = $1", [pub]));
    expect(t.rows.length).toBe(2);
  });

  it("drafts and videos are private to their owner", async () => {
    const v = await video(alice);
    await draft(alice, v, { title: "Secret" });
    expect((await as(db, bob, () => db.query("select * from public.drafts"))).rows).toHaveLength(0);
    expect((await as(db, bob, () => db.query("select * from public.videos"))).rows).toHaveLength(0);
    expect((await as(db, alice, () => db.query("select * from public.drafts"))).rows).toHaveLength(1);
    expect(await errorCode(as(db, null, () => db.query("select * from public.drafts")))).toBe("42501");
    // A draft can't point at someone else's video…
    expect(await errorCode(draft(bob, v, { title: "Borrowed" }))).toBe("42501");
    // …or be changed by anyone else.
    expect((await as(db, bob, () => db.query("update public.drafts set payload = '{}'"))).affectedRows).toBe(0);
  });

  it("only the server creates videos and drives their lifecycle", async () => {
    expect(await errorCode(as(db, alice, () => db.query("insert into public.videos (owner_id, filename, size_bytes) values ($1, 'x.mp4', 10)", [alice])))).toBe("42501");
    const v = await video(alice);
    expect(await errorCode(as(db, alice, () => db.query("update public.videos set status = 'ready' where id = $1", [v])))).toBe("42501");
    expect(await errorCode(as(db, alice, () => db.query("select public.video_ready($1, 'a', 'p', 1000, 1, 1, null, null)", [v])))).toBe("42501");
    expect(await errorCode(as(db, alice, () => db.query("select public.video_failed($1, 'x')", [v])))).toBe("42501");
  });

  it("techniques and categories are public and read-only", async () => {
    expect((await as(db, null, () => db.query("select * from public.techniques"))).rows.length).toBe(33);
    expect((await as(db, null, () => db.query("select * from public.categories"))).rows.length).toBe(6);
    expect(await errorCode(as(db, alice, () => db.query("insert into public.categories (slug, label, sort) values ('x', 'X', 9)")))).toBe("42501");
  });
});

describe("video lifecycle", () => {
  it("asset_created links the provider asset to the upload", async () => {
    const v = await video(alice, { upload_id: "up_1" });
    const r = await asService(db, () => db.query<{ id: string }>("select public.video_asset_created('up_1', 'asset_9') as id"));
    expect(r.rows[0].id).toBe(v);
    const row = (await db.query<{ asset_id: string; status: string }>("select asset_id, status from public.videos where id = $1", [v])).rows[0];
    expect(row).toEqual({ asset_id: "asset_9", status: "processing" });
  });
});
