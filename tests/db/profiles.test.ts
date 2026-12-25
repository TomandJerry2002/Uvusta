import { freshDb, signUp, as, errorCode, type Db } from "./harness";
import { handleBase, handleProblem, RESERVED_HANDLES } from "@/lib/profile/handle";

const google = (name: string, picture = "https://lh3.googleusercontent.com/a/photo") => ({
  full_name: name,
  name,
  avatar_url: picture,
  picture,
});
const THREE = "array['transitions','speed-ramps','kinetic-type']";

let db: Db;
beforeEach(async () => {
  db = await freshDb();
});

async function profile(id: string) {
  const r = await db.query<Record<string, unknown>>("select * from public.profiles where id = $1", [id]);
  return r.rows[0];
}
const onboard = (uid: string | null, args: string) =>
  as(db, uid, () => db.query<{ p: Record<string, unknown> }>(`select public.complete_onboarding(${args}) as p`));

describe("profile on sign-up", () => {
  it("prefills name, photo and a handle from the Google account", async () => {
    const id = await signUp(db, google("Kaito Cuts"));
    const p = await profile(id);
    expect(p.display_name).toBe("Kaito Cuts");
    expect(p.avatar_url).toBe("https://lh3.googleusercontent.com/a/photo");
    expect(p.handle).toBe("kaito.cuts");
    expect(p.theme).toBe("dark");
    expect(p.page_transitions).toBe(true);
    expect(p.onboarded_at).toBeNull();
  });

  it("keeps handles unique by adding a number", async () => {
    const a = await signUp(db, google("Noor Frames"), "a@example.com");
    const b = await signUp(db, google("Noor Frames"), "b@example.com");
    expect((await profile(a)).handle).toBe("noor.frames");
    expect((await profile(b)).handle).toMatch(/^noor\.frames\.\d{4}$/);
  });

  it("falls back to the email, then to 'editor', when the name gives no usable handle", async () => {
    const a = await signUp(db, {}, "mira.motion@example.com");
    expect((await profile(a)).handle).toBe("mira.motion");
    expect((await profile(a)).display_name).toBe("mira.motion");
    const b = await signUp(db, google("李"), "x@example.com");
    expect((await profile(b)).handle).toBe("editor"); // "x" is too short
  });
});

describe("handle rules agree between SQL and TypeScript", () => {
  const samples = [
    "ab", "a", "kaito.cuts", "noor_frames", "a..b", ".abc", "abc.", "_abc", "abc_", "Abc", "a-b",
    "x".repeat(30), "x".repeat(31), "admin", "uvusta", "new", "9lives", "a.b.c", "émile",
  ];
  it.each(samples)("is_valid_handle(%s)", async (h) => {
    const r = await db.query<{ ok: boolean }>("select public.is_valid_handle($1) as ok", [h]);
    expect(r.rows[0].ok).toBe(handleProblem(h) === null);
  });

  it.each(["Zoë Müller", "Ćélíne Dïon", "Łukasz Øster", "  --Ana__Paula--  ", "A very long display name for a person", "李", "O'Brien & Sons"])(
    "handle_base(%s)",
    async (name) => {
      const r = await db.query<{ h: string }>("select public.handle_base($1) as h", [name]);
      expect(r.rows[0].h).toBe(handleBase(name));
    },
  );

  it("reserves the same words", async () => {
    for (const w of RESERVED_HANDLES) {
      const r = await db.query<{ r: boolean }>("select public.is_reserved_handle($1) as r", [w]);
      expect(r.rows[0].r).toBe(true);
    }
  });

  it("folds accents in generated handles", async () => {
    const id = await signUp(db, google("Zoë Müller"));
    expect((await profile(id)).handle).toBe("zoe.muller");
  });
});

describe("handle uniqueness", () => {
  it("handle_available() is false for someone else's handle, true for your own and for free ones", async () => {
    await signUp(db, google("Kaito Cuts"), "a@example.com");
    const b = await signUp(db, google("Lio Edits"), "b@example.com");
    await as(db, b, async () => {
      const q = (h: string) => db.query<{ ok: boolean }>("select public.handle_available($1) as ok", [h]).then((r) => r.rows[0].ok);
      expect(await q("kaito.cuts")).toBe(false);
      expect(await q("KAITO.CUTS")).toBe(false);
      expect(await q("lio.edits")).toBe(true);
      expect(await q("someone.new")).toBe(true);
      expect(await q("admin")).toBe(false);
      expect(await q("a..b")).toBe(false);
    });
  });

  it("complete_onboarding() rejects a taken handle with a unique violation", async () => {
    await signUp(db, google("Kaito Cuts"), "a@example.com");
    const b = await signUp(db, google("Lio Edits"), "b@example.com");
    expect(await errorCode(onboard(b, `'Lio', 'kaito.cuts', 'video_editor', '', ${THREE}`))).toBe("23505");
    expect((await profile(b)).handle).toBe("lio.edits"); // nothing was saved
    expect((await profile(b)).onboarded_at).toBeNull();
  });

  it("two users can't end up with the same handle, in any letter case", async () => {
    await signUp(db, google("Kaito Cuts"), "a@example.com");
    const b = await signUp(db, google("Lio Edits"), "b@example.com");
    expect(await errorCode(db.query("update public.profiles set handle = 'kaito.cuts' where id = $1", [b]))).toBe("23505");
    // Upper case never reaches the table (check constraint), and onboarding lower-cases input.
    expect(await errorCode(db.query("update public.profiles set handle = 'Kaito.Cuts' where id = $1", [b]))).toBe("23514");
    expect(await errorCode(onboard(b, `'Lio', 'KAITO.CUTS', 'video_editor', '', ${THREE}`))).toBe("23505");
  });
});

describe("onboarding", () => {
  it("saves name, handle, role, studio and topics, and marks the profile onboarded", async () => {
    const id = await signUp(db, google("Kaito Cuts"));
    const r = await onboard(id, "'Kaito', 'Kaito_Edits', 'motion_designer', 'Studio Halo', array['film-looks','transitions','3d-cgi','transitions']");
    const p = r.rows[0].p;
    expect(p.display_name).toBe("Kaito");
    expect(p.handle).toBe("kaito_edits");
    expect(p.role).toBe("motion_designer");
    expect(p.studio).toBe("Studio Halo");
    expect(p.onboarded_at).toBeTruthy();
    expect(p.topics).toEqual(["transitions", "3d-cgi", "film-looks"]); // de-duplicated, in topic order
  });

  it("replaces topic picks when onboarding is done again (Replay intro), keeping the first completion time", async () => {
    const id = await signUp(db, google("Kaito Cuts"));
    await onboard(id, `'Kaito', 'kaito.cuts', 'colorist', null, ${THREE}`);
    const first = (await profile(id)).onboarded_at;
    await onboard(id, "'Kaito', 'kaito.cuts', 'colorist', '', array['music-videos','short-form','documentary','film-looks']");
    const picks = await db.query<{ topic_slug: string }>("select topic_slug from public.topic_picks where user_id = $1 order by 1", [id]);
    expect(picks.rows.map((r) => r.topic_slug)).toEqual(["documentary", "film-looks", "music-videos", "short-form"]);
    expect((await profile(id)).onboarded_at).toEqual(first);
    expect((await profile(id)).studio).toBeNull();
  });

  it("needs at least 3 known topics, a valid name and handle, and a signed-in user", async () => {
    const id = await signUp(db, google("Kaito Cuts"));
    expect(await errorCode(onboard(id, "'Kaito', 'kaito.cuts', 'colorist', null, array['transitions','speed-ramps']"))).toBe("22023");
    expect(await errorCode(onboard(id, `'  ', 'kaito.cuts', 'colorist', null, ${THREE}`))).toBe("22023");
    expect(await errorCode(onboard(id, `'Kaito', '@kaito', 'colorist', null, ${THREE}`))).toBe("22023");
    expect(await errorCode(onboard(id, "'Kaito', 'kaito.cuts', 'colorist', null, array['transitions','speed-ramps','not-a-topic']"))).toBe("23503");
    expect(await errorCode(onboard(null, `'Kaito', 'kaito.cuts', 'colorist', null, ${THREE}`))).toBe("42501"); // anon can't call it
  });
});

describe("row-level security", () => {
  it("a user cannot modify another user's profile", async () => {
    const a = await signUp(db, google("Kaito Cuts"), "a@example.com");
    const b = await signUp(db, google("Lio Edits"), "b@example.com");
    const r = await as(db, b, () => db.query("update public.profiles set display_name = 'hacked', theme = 'light' where id = $1", [a]));
    expect(r.affectedRows).toBe(0);
    const p = await profile(a);
    expect(p.display_name).toBe("Kaito Cuts");
    expect(p.theme).toBe("dark");
  });

  it("a user can change their own name and settings, but not their handle, photo or onboarded flag directly", async () => {
    const a = await signUp(db, google("Kaito Cuts"));
    const r = await as(db, a, () => db.query("update public.profiles set display_name = 'Kai', theme = 'system', page_transitions = false where id = $1", [a]));
    expect(r.affectedRows).toBe(1);
    expect((await profile(a)).theme).toBe("system");
    for (const col of ["handle = 'other.name'", "avatar_url = 'https://evil.example/x.png'", "avatar_path = 'x'", "onboarded_at = now()", "id = gen_random_uuid()"]) {
      expect(await errorCode(as(db, a, () => db.query(`update public.profiles set ${col} where id = $1`, [a])))).toBe("42501");
    }
  });

  it("nobody can insert or delete profiles through the API", async () => {
    const a = await signUp(db, google("Kaito Cuts"));
    expect(await errorCode(as(db, a, () => db.query("delete from public.profiles where id = $1", [a])))).toBe("42501");
    expect(
      await errorCode(as(db, a, () => db.query("insert into public.profiles (id, handle, display_name) values (gen_random_uuid(), 'fake.one', 'Fake')"))),
    ).toBe("42501");
  });

  it("anyone can read public profile fields; settings and onboarding state stay private", async () => {
    const a = await signUp(db, google("Kaito Cuts"));
    const pub = await as(db, null, () => db.query<{ handle: string }>("select id, handle, display_name, avatar_url, avatar_path, role, studio, created_at from public.profiles"));
    expect(pub.rows[0].handle).toBe("kaito.cuts");
    for (const col of ["theme", "page_transitions", "onboarded_at"]) {
      expect(await errorCode(as(db, null, () => db.query(`select ${col} from public.profiles`)))).toBe("42501");
      expect(await errorCode(as(db, a, () => db.query(`select ${col} from public.profiles`)))).toBe("42501");
    }
    const mine = await as(db, a, () => db.query<{ p: { theme: string; handle: string } }>("select public.get_my_profile() as p"));
    expect(mine.rows[0].p).toMatchObject({ theme: "dark", handle: "kaito.cuts" });
    expect(await errorCode(as(db, null, () => db.query("select public.get_my_profile()")))).toBe("42501");
  });

  it("topic picks are private and only writable by their owner", async () => {
    const a = await signUp(db, google("Kaito Cuts"), "a@example.com");
    const b = await signUp(db, google("Lio Edits"), "b@example.com");
    await as(db, a, () => db.query("insert into public.topic_picks (user_id, topic_slug) values ($1, 'transitions')", [a]));
    expect((await as(db, a, () => db.query("select * from public.topic_picks"))).rows).toHaveLength(1);
    expect((await as(db, b, () => db.query("select * from public.topic_picks"))).rows).toHaveLength(0);
    expect(await errorCode(as(db, b, () => db.query("insert into public.topic_picks (user_id, topic_slug) values ($1, 'speed-ramps')", [a])))).toBe("42501");
    expect((await as(db, b, () => db.query("delete from public.topic_picks where user_id = $1", [a]))).affectedRows).toBe(0);
    expect(await errorCode(as(db, null, () => db.query("select * from public.topic_picks")))).toBe("42501");
  });

  it("topics are readable by everyone and writable by no one", async () => {
    const a = await signUp(db, google("Kaito Cuts"));
    expect((await as(db, null, () => db.query("select * from public.topics"))).rows).toHaveLength(12);
    expect(await errorCode(as(db, a, () => db.query("insert into public.topics values ('x', 'X', 99)")))).toBe("42501");
  });
});

describe("avatar uploads", () => {
  const upload = (uid: string, name: string) =>
    as(db, uid, () => db.query("insert into storage.objects (bucket_id, name, owner) values ('avatars', $1, $2)", [name, uid]));
  const setPath = (uid: string, path: string | null) =>
    as(db, uid, () => db.query<{ old: string | null }>("select public.set_avatar_path($1) as old", [path]));

  it("users upload only into their own folder", async () => {
    const a = await signUp(db, google("Kaito Cuts"), "a@example.com");
    const b = await signUp(db, google("Lio Edits"), "b@example.com");
    await upload(a, `${a}/1.webp`);
    expect(await errorCode(upload(b, `${a}/2.webp`))).toBe("42501");
  });

  it("set_avatar_path() accepts an uploaded file in your folder and returns the previous one", async () => {
    const a = await signUp(db, google("Kaito Cuts"), "a@example.com");
    const b = await signUp(db, google("Lio Edits"), "b@example.com");
    await upload(a, `${a}/1.webp`);
    await upload(a, `${a}/2.webp`);
    await upload(b, `${b}/1.webp`);
    expect((await setPath(a, `${a}/1.webp`)).rows[0].old).toBeNull();
    expect((await setPath(a, `${a}/2.webp`)).rows[0].old).toBe(`${a}/1.webp`);
    expect((await profile(a)).avatar_path).toBe(`${a}/2.webp`);
    expect(await errorCode(setPath(a, `${b}/1.webp`))).toBe("22023"); // someone else's file
    expect(await errorCode(setPath(a, `${a}/missing.webp`))).toBe("22023"); // never uploaded
    expect((await setPath(a, null)).rows[0].old).toBe(`${a}/2.webp`); // back to the Google photo
  });
});
