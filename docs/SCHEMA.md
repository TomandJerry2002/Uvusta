# uvusta: Postgres schema (proposal)

Target: Supabase Postgres 15+ and migrations through the Supabase CLI (`supabase/migrations/*.sql`).
Status: **partly built.** Applied so far: profiles and topics (phase 1), videos, edits, markers, taxonomy and drafts (phase 2), and feed, search, follows and colour (phase 3, §5 describes it as built). Where the migrations differ from this proposal, the migrations win.

The schema has your 16 requested tables plus 9 small supporting tables. I flag each one I added (**＋**), with the reason.

---

## 0. Conventions

- **Primary keys.** `uuid default gen_random_uuid()` for entities. `smallint generated always as identity` for small lookup tables. Composite keys for join tables.
- **Public share IDs.** `edits.public_id` is a 10-character base62 string, so URLs read `/e/aZ3k9QmP2x`. Internal UUIDs never appear in URLs.
- **Timestamps.** Every table has `created_at timestamptz not null default now()`. Mutable tables also get `updated_at`, maintained by one shared trigger, `set_updated_at()`.
- **Text limits match the UI.** Postgres `check` constraints and the Zod schemas use the same limits: name 40, studio 60, title 80, description 500, marker 60, board 40.
- **Times inside a video** are stored as `int` milliseconds (`t_ms`). The UI rounds to 0.1 s.
- **Counters** (likes, saves, followers) are denormalised columns. `security definer` triggers keep them up to date. Users never write them directly.
- **Extensions** (enabled in migration 0001): `pgcrypto`, `citext`, `pg_trgm`, `unaccent`, `cube`.

```sql
create type user_role      as enum ('video_editor','motion_designer','colorist','director','creative_director','producer','other');
create type aspect_bucket  as enum ('wide','vertical','square','portrait');        -- 16:9, 9:16, 1:1, 4:5
create type edit_status    as enum ('processing','published','hidden','removed');  -- removed = moderation only
create type asset_status   as enum ('waiting_upload','processing','ready','errored','deleted');
create type tag_source     as enum ('marker','creator','curator');
create type report_target  as enum ('edit','profile','marker');
create type report_reason  as enum ('spam','copyright','missing_credit','harassment','sexual_content','violence','other');
create type report_status  as enum ('open','reviewing','actioned','dismissed');
create type notification_kind as enum ('follow','like','edit_ready','edit_failed','report_update');
```

---

## 1. People

### `profiles`
There is one row per auth user. A trigger on `auth.users` creates it at sign-up, using the name from OAuth metadata when available and a generated handle. Onboarding then fills in the remaining fields.

```sql
create table profiles (
  id                 uuid primary key references auth.users(id) on delete cascade,
  handle             citext not null unique
                     check (handle ~ '^[a-z0-9](?:[a-z0-9._]{0,28}[a-z0-9])?$'),   -- '@kaito.cuts' style, @ not stored
  display_name       text   not null check (char_length(display_name) between 1 and 40),
  role               user_role,
  studio             text   check (char_length(studio) <= 60),
  avatar_path        text,                          -- storage: avatars/{id}/…
  available_for_work boolean not null default false, -- from the tour's "Portfolio" slide; no UI yet
  theme              text not null default 'dark' check (theme in ('dark','light','system')),
  page_transitions   boolean not null default true,
  onboarded_at       timestamptz,
  follower_count     int not null default 0,
  following_count    int not null default 0,
  edit_count         int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_handle_trgm on profiles using gin (handle gin_trgm_ops);
create index profiles_name_trgm   on profiles using gin (display_name gin_trgm_ops);
```

### `topics` ＋ and `topic_picks`
`topics` is added so that `topic_picks` has a foreign key, and so each topic can map onto real facets for the feed.

```sql
create table topics (
  slug          text primary key,                    -- 'speed-ramps'
  label         text not null,                       -- 'Speed ramps'
  sort          smallint not null,
  category_id   smallint references categories(id),  -- optional mapping used to bias the feed
  technique_id  smallint references techniques(id)
);                                                   -- tiles are styled words (.tp-word.tp-{k}), no artwork needed
-- (created in 0002_taxonomy.sql after categories and techniques)

create table topic_picks (
  user_id    uuid not null references profiles(id) on delete cascade,
  topic_slug text not null references topics(slug) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, topic_slug)
);
```

The UI requires at least 3 picks. Zod enforces that minimum, not the database.

### `follows`
```sql
create table follows (
  follower_id uuid not null references profiles(id) on delete cascade,
  followee_id uuid not null references profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index follows_followee on follows (followee_id, created_at desc);
```

### `admins` ＋
`admins` holds moderators. RLS policies call `is_admin()` instead of reading a mutable column on `profiles`.

```sql
create table admins (user_id uuid primary key references profiles(id) on delete cascade);
create function is_admin() returns boolean language sql stable security definer set search_path = public
  as $$ select exists (select 1 from admins where user_id = auth.uid()) $$;
```

---

## 2. Taxonomy (lookups, seeded from the prototype)

Only the service role and admins write to these tables. Everyone can read them.

```sql
create table categories (           -- Cinematic, Short-form Content, Music Videos, Commercials & Ads, Motion Design, Documentaries
  id smallint generated always as identity primary key,
  slug text not null unique, label text not null, sort smallint not null
);

create table formats (              -- ＋ platform formats: Reels, TikTok, YouTube Shorts, YouTube Videos, Vertical Videos, Horizontal Videos
  id smallint generated always as identity primary key,
  slug text not null unique, label text not null, sort smallint not null,
  implied_by_aspect aspect_bucket[]  -- 'Vertical Videos' = {vertical,portrait}, 'Horizontal Videos' = {wide}; auto-tagged
);

create table creative_sequences (   -- Intro & Hooks, Scene Transitions, Beat Synchronization, Build-ups & Drops, Montage Sequences, Before & After
  id smallint generated always as identity primary key,
  slug text not null unique, label text not null, description text, sort smallint not null
);

create table techniques (
  id            smallint generated always as identity primary key,
  slug          text not null unique,               -- 'speed-ramp'
  label         text not null,                      -- 'Speed ramp'       (breakdown / marker label)
  browse_label  text,                               -- 'Speed Ramping'    (non-null = shown in the Technique facet)
  parent_id     smallint references techniques(id), -- 'whip-pan' → 'transitions'
  aliases       text[] not null default '{}',       -- ['speed ramping','ramp','time remap'] for matching free-text markers
  default_note  text,                               -- NOTES[label]: fallback "What happened"
  why_it_works  text,                               -- WHY[label][1]
  how_to_use    text,                               -- WHY[label][2]
  sort          smallint not null default 0
);
create index techniques_parent on techniques (parent_id);
create index techniques_aliases on techniques using gin (aliases);
```

The prototype has two technique vocabularies. One table covers both:

- `browse_label` holds the plural facet name.
- `label` holds the breakdown name.
- `parent_id` lets the "Transitions" facet match edits tagged with Whip pan, Spin transition, Match cut, and so on. The query uses a recursive CTE over this small table.

The generic `WHY._` fallback text lives in app code, not in a row.

---

## 3. Video and edits

### `video_assets` ＋
This table tracks the provider-side lifecycle of an upload, separately from the edit or draft that uses it. The Mux webhook updates it with the service role, and nothing else writes to it.

```sql
create table video_assets (
  id                 uuid primary key default gen_random_uuid(),
  owner_id           uuid not null references profiles(id) on delete cascade,
  provider           text not null default 'mux',
  provider_upload_id text unique,
  provider_asset_id  text unique,
  playback_id        text,
  status             asset_status not null default 'waiting_upload',
  duration_ms        int,
  width              int, height int,
  aspect             aspect_bucket,              -- derived from width/height with the prototype's thresholds (1.2 / .85)
  size_bytes         bigint check (size_bytes <= 524288000),   -- 500 MB
  original_filename  text,
  error              text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ready_at   timestamptz
);
create index video_assets_owner on video_assets (owner_id, created_at desc);
```

### `edits`
```sql
create table edits (
  id             uuid primary key default gen_random_uuid(),
  public_id      text not null unique default gen_public_id(10),
  slug           text not null,                               -- from title, for /e/{public_id}-{slug}; not unique
  owner_id       uuid not null references profiles(id) on delete cascade,
  video_asset_id uuid unique references video_assets(id) on delete set null,
  title          text not null check (char_length(title) between 1 and 80),
  description    text check (char_length(description) <= 500),
  original_url   text check (original_url ~* '^https?://'),   -- "Original link (optional)": credit
  aspect         aspect_bucket not null,
  width int, height int,
  duration_ms    int check (duration_ms > 0),
  playback_id    text,                                        -- denormalised from video_assets when ready
  poster_t_ms    int not null default 0,                      -- thumbnail time
  software       text[] not null default '{}',                -- seed data has it; no UI yet
  demo_poster    jsonb,                                       -- seed only: the prototype's CSS poster spec (bg/txt/tf/…)
  status         edit_status not null default 'processing',
  published_at   timestamptz,
  like_count     int not null default 0,
  save_count     int not null default 0,
  search_tsv     tsvector not null default ''::tsvector,      -- maintained by triggers, see §5
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or (published_at is not null and playback_id is not null) or demo_poster is not null)
);
create index edits_feed    on edits (published_at desc, id desc) where status = 'published';
create index edits_owner   on edits (owner_id, published_at desc);
create index edits_aspect  on edits (aspect, published_at desc) where status = 'published';
create index edits_search  on edits using gin (search_tsv);
create index edits_title_trgm on edits using gin (title gin_trgm_ops);       -- typo fallback
```

Publishing sets `status = 'processing'`. When Mux reports the asset ready, the webhook sets it to `'published'` and fills in `published_at` and `playback_id`. If the asset is already ready at publish time, `publish_draft()` publishes immediately.

### `markers`
Markers drive the Breakdown panel and the timeline ticks.

```sql
create table markers (
  id           uuid primary key default gen_random_uuid(),
  edit_id      uuid not null references edits(id) on delete cascade,
  t_ms         int  not null check (t_ms >= 0),
  label        text not null check (char_length(label) between 1 and 60),   -- the creator's free text
  technique_id smallint references techniques(id) on delete set null,       -- matched via aliases, or chosen
  note         text check (char_length(note) <= 280),                       -- overrides techniques.default_note
  created_at timestamptz not null default now(),
  unique (edit_id, t_ms)               -- prototype: a new marker within 0.05 s replaces the old one
);
create index markers_edit on markers (edit_id, t_ms);
```

The Breakdown fields come from these sources:

| Breakdown field | Source, in priority order |
|---|---|
| "What happened" | `markers.note`, then `techniques.default_note`, then generic text |
| "Why it works" | `techniques.why_it_works`, then generic text |
| "Use it" | `techniques.how_to_use`, then generic text |

A `before insert or update` trigger matches `label` against `techniques.label` and `aliases` (case- and accent-insensitive) when `technique_id` is null. A trigger on `markers` with a `technique_id` upserts the `edit_techniques` row with `source = 'marker'`.

### Facet join tables
`edit_formats` and `edit_creative_sequences` are added (**＋**) because those facets are assigned per edit in the prototype's `TAGS`.

```sql
create table edit_techniques (
  edit_id uuid not null references edits(id) on delete cascade,
  technique_id smallint not null references techniques(id) on delete cascade,
  source tag_source not null default 'creator',
  primary key (edit_id, technique_id)
);
create index edit_techniques_tq on edit_techniques (technique_id, edit_id);

create table edit_categories (
  edit_id uuid not null references edits(id) on delete cascade,
  category_id smallint not null references categories(id) on delete cascade,
  source tag_source not null default 'creator',
  primary key (edit_id, category_id)
);
create index edit_categories_cat on edit_categories (category_id, edit_id);

create table edit_formats (                -- ＋
  edit_id uuid not null references edits(id) on delete cascade,
  format_id smallint not null references formats(id) on delete cascade,
  source tag_source not null default 'creator',
  primary key (edit_id, format_id)
);
create index edit_formats_fmt on edit_formats (format_id, edit_id);

create table edit_creative_sequences (     -- ＋
  edit_id uuid not null references edits(id) on delete cascade,
  sequence_id smallint not null references creative_sequences(id) on delete cascade,
  source tag_source not null default 'creator',
  primary key (edit_id, sequence_id)
);
create index edit_seq_seq on edit_creative_sequences (sequence_id, edit_id);
```

### `edit_colours` ＋ (built in phase 3)
This table backs colour search. When an asset is ready, the webhook extracts up to 5 dominant colours from one thumbnail, largest first (`edits.dominant_colours`). A trigger copies them here in CIELAB, where Euclidean distance approximates perceived difference. Rank order stands in for the pixel-share weight this proposal had. See §5.

```sql
create table edit_colours (
  edit_id uuid not null references edits(id) on delete cascade,
  rank    smallint not null check (rank between 0 and 4),   -- 0 = most dominant
  hex     text not null check (hex ~ '^#[0-9A-F]{6}$'),
  lab     extensions.cube not null,                          -- hex_to_lab(hex)
  primary key (edit_id, rank)
);
create index edit_colours_lab on edit_colours using gist (lab);
```

---

## 4. Personal collections and activity

### `drafts`
A draft holds the create form's state. It isn't an edit until it's published.

```sql
create table drafts (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references profiles(id) on delete cascade,
  video_asset_id uuid references video_assets(id) on delete set null,
  title          text check (char_length(title) <= 80),
  description    text check (char_length(description) <= 500),
  original_url   text,
  aspect         aspect_bucket,
  markers        jsonb not null default '[]' check (jsonb_typeof(markers) = 'array'),  -- [{t_ms, label}] (Zod-validated)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index drafts_owner on drafts (owner_id, updated_at desc);
```

`publish_draft(draft_id uuid) returns edits` is a `security invoker` plpgsql function, so RLS still applies. In one transaction it:

1. validates the draft (asset present, title non-empty);
2. inserts the `edits` row;
3. inserts the `markers` rows;
4. auto-tags the platform formats implied by the aspect;
5. deletes the draft;
6. returns the new edit.

### `boards` and `board_saves`
The prototype allows **one save per edit, on zero or one board**: "All saved", a board, or "Not on a board". `board_saves` models exactly that.

The composite foreign key guarantees a save can only point at the saver's own board. Deleting a board drops its saves back to "Not on a board".

```sql
create table boards (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references profiles(id) on delete cascade,
  name       citext not null check (char_length(name) between 1 and 40),
  is_public  boolean not null default false,   -- future: share a board with a client
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, name),                     -- prototype dedupes case-insensitively
  unique (id, owner_id)                        -- target for the composite FK below
);

create table board_saves (
  user_id  uuid not null references profiles(id) on delete cascade,
  edit_id  uuid not null references edits(id)    on delete cascade,
  board_id uuid,
  t_ms     int check (t_ms >= 0),               -- future: "save just the frame that matters" (tour copy)
  saved_at timestamptz not null default now(), -- "Recent" sort; Undo re-inserts with the original value
  primary key (user_id, edit_id),
  foreign key (board_id, user_id) references boards (id, owner_id) on delete set null (board_id)
);
create index board_saves_recent on board_saves (user_id, saved_at desc);
create index board_saves_board  on board_saves (board_id, saved_at desc);
create index board_saves_edit   on board_saves (edit_id);
```

Board covers (3 posters) and counts come from a `my_boards` view that uses `security_invoker = true`.

### `likes`
```sql
create table likes (
  user_id    uuid not null references profiles(id) on delete cascade,
  edit_id    uuid not null references edits(id)    on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, edit_id)
);
create index likes_edit on likes (edit_id);
```

### `reports`
The prototype has no reporting UI. The obvious home is the tile's dead "More options" button and an overflow menu on the edit page.

```sql
create table reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid references profiles(id) on delete set null,
  target      report_target not null,
  edit_id     uuid references edits(id)    on delete cascade,
  profile_id  uuid references profiles(id) on delete cascade,
  marker_id   uuid references markers(id)  on delete cascade,
  reason      report_reason not null,
  details     text check (char_length(details) <= 1000),
  status      report_status not null default 'open',
  resolved_by uuid references profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at  timestamptz not null default now(),
  check ( (target = 'edit'    and edit_id    is not null and profile_id is null and marker_id is null)
       or (target = 'profile' and profile_id is not null and edit_id    is null and marker_id is null)
       or (target = 'marker'  and marker_id  is not null and edit_id    is null and profile_id is null) )
);
create unique index reports_one_open on reports
  (reporter_id, target, coalesce(edit_id, profile_id, marker_id)) where status in ('open','reviewing');
create index reports_queue on reports (status, created_at);
```

### `notifications`
The prototype has no notification UI either. Only triggers (`security definer`) and the Mux webhook insert rows.

```sql
create table notifications (
  id           uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references profiles(id) on delete cascade,
  kind         notification_kind not null,
  actor_id     uuid references profiles(id) on delete cascade,
  edit_id      uuid references edits(id)    on delete cascade,
  data         jsonb not null default '{}',
  read_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index notifications_inbox  on notifications (recipient_id, created_at desc);
create index notifications_unread on notifications (recipient_id) where read_at is null;
-- like/unlike/like spam collapses into one row: the trigger upserts on this key and bumps created_at
create unique index notifications_dedupe on notifications (recipient_id, kind, actor_id, coalesce(edit_id, '00000000-0000-0000-0000-000000000000'))
  where kind in ('follow','like');
```

Saves are private, so they never generate notifications. Self-likes and self-follows are skipped.

---

## 5. Search: `searchEdits()` (built in phase 3)

Migration: `supabase/migrations/20261227090000_feed_search.sql`. Code: `lib/search/`.
Tests: `tests/db/search.test.ts` (SQL), `tests/unit/search.test.ts`, `tests/app/feed.test.tsx`.

### The one door

`searchEdits(input)` (`lib/search/index.ts`) is the only way the app finds edits: the home feed, browse facets, text search, colour search and the galaxy all go through it. The input is Zod-validated (`lib/search/types.ts`): `{ q?, facet?: {k: cat|fmt|tq|seq, v}, colours?: hex[≤4], cursor?, limit? ≤120 }`. It returns `{ edits, next, pinned }`.

There are three backends with the same functions (`search`, `suggest`, `browse`):

| Backend | File | Used when |
|---|---|---|
| Postgres | `lib/search/postgres.ts` → `search_edits()`, `search_suggestions()`, `browse_facets()`, `trending_editors()` | Supabase is configured |
| In memory | `lib/search/memory.ts` | demo mode (no backend) and tests; runs synchronously in the browser, so demo screens never flash |
| Typesense / Algolia | not built | add a file with the same three functions and pick it in `lib/search/index.ts` |

The database decides what matches and in what order. `search_edits()` returns `(id, score)` pages, and TypeScript only hydrates the cards (`CARD_COLUMNS`, `toCard()` in `lib/data/edits.ts`).

### `search_edits()`: modes, ranking and paging

```sql
search_edits(p_q, p_category, p_format, p_technique, p_sequence, p_creator,
             p_colours text[], p_after_score float8, p_after_id uuid, p_now timestamptz, p_limit int)
  returns table (id uuid, score float8)   -- published edits only, best first
```

The arguments that are set pick the mode:

| Mode | When | Score (higher is better) |
|---|---|---|
| **Colour** | `p_colours` | minus the average ΔE (see below) |
| **Text** | `p_q` | `0.7·ts_rank_cd + 0.3·word_similarity + 0.1·recency` |
| **Feed** | neither | `feed_score()` |

Facets filter every mode. They are matched by label, as the UI shows them (`'Music Videos'`, `'Reels'`, `'Speed Ramping'`), through `edit_matches_facets()`. A technique facet also covers its children (Transitions covers Whip pan, Match cut and the rest). Formats come from the shape via `format_facets()`. `@handle` typed alone becomes `p_creator`.

**Paging** is keyset on `(score, id)`. The cursor (`lib/search/cursor.ts`) carries the last row's score and id, plus `p_now`, the clock the first page was ranked with. Later pages reuse that clock, so scores don't drift, and edits published after it are left out, so nothing shifts while scrolling. They appear on the next refresh. A tampered or stale cursor starts over from the top. TS asks for `limit + 1` rows to know whether there is a next page.

### Feed ranking: `feed_score()`

```
score = recency + 0.5 · topic + 0.75 · follow
  recency = exp(−ln2 · age_hours / 72)       1 when new, halves every 3 days
  topic   = min(1, matching_picks / 2)       0, 0.5 or 1
  follow  = 1 if the viewer follows the creator
```

- A full topic match is worth a 3-day head start.
- A followed creator's edit from 6 days ago ties with a brand-new one.
- Signed out, the feed is plain newest first.

`topic_facets` maps each onboarding topic to techniques and/or categories (for example Film looks → Film grain, Light leaks, LUT). `my_topic_facets()` (security definer, caller's rows only) reads the viewer's picks. `follows` exists, and the Follow button gets wired in the likes/follows phase.

Scores are computed per page over the published edits that pass the facets: O(published edits) per request. That's fine at this size. Past roughly 50k edits, precompute `recency` into a column refreshed by cron and restrict candidates to the last N days.

The viewer's own edits that are still processing (or failed) come back as `pinned`, above the first page of the plain feed.

### Text index

`edits.search_tsv` is kept current by `refresh_edit_search(edit_id)`, using the `uv_en` configuration (English stemming plus `unaccent`).

| Weight | Sources |
|---|---|
| A | title; technique labels, facet names and aliases; marker names |
| B | creator handle (as typed and split on `.` and `_`) and display name |
| C | category, creative-sequence and format labels |
| D | description |

`edits.search_text` holds the same title, technique and creator text, lowercased and unaccented, for trigram matching (GIN `gin_trgm_ops`).

The query is built from every word as a prefix (`'kinet':* & 'ty':*`), so results update while typing. An edit matches on full text **or** on trigram `word_similarity` (`<%`), which catches typos like "datamsoh". Triggers refresh an edit when its title, description, format, markers or any join table changes, and refresh all of a creator's edits when their handle or name changes.

Indexes: `edits_search` (GIN tsvector), `edits_search_trgm`, `edits_title_trgm`, `profiles_handle_trgm`, `profiles_name_trgm`.

### Colour

`edit_colours(edit_id, rank, hex, lab cube)` holds up to 5 dominant colours per edit, kept in step with `edits.dominant_colours` by a trigger. The webhook stores them largest first, so rank 0 is the most dominant. `hex_to_lab()` converts sRGB (D65) to CIELAB, where straight-line distance (ΔE76) follows perceived difference far better than RGB. `lib/search/colour.ts` is the same maths, and a test checks the two agree.

For each wanted colour:

1. **Candidates:** colours within ΔE 25 of it. This is a GiST box lookup (`lab <@ cube_enlarge(target, 25, 3)`, then an exact distance check).
2. **Distance per edit:** the nearest of the edit's colours, plus 2 per rank, so dominant colours count most.
3. **Score:** minus the average over the wanted colours.

The prototype showed the top 6. Real results page like everything else.

### Browse and suggestions

- `browse_facets(per)` returns every facet value (taxonomy order; the Technique tab uses `techniques.browse_sort`, the prototype's order) with its count of published edits and the `per` newest edit ids. These feed the browse tabs and the Filter panel's thumbnails.
- `trending_editors(n)` returns creators by edits published in the last 30 days.
- `search_suggestions(q, n)` matches techniques (labels, facet names, aliases), categories, creators with published edits, and published titles, by prefix or trigram similarity (≥ 0.45). `facet` says whether picking a suggestion opens a browse facet (`tq`, `cat`) or runs a text search. The search popover shows suggestions after 2 characters, debounced by 160 ms, and drops stale answers.

### URLs

The home feed's query lives in the address bar (`lib/search/url.ts`): `/?q=speed+ramp`, `/?tq=Speed+Ramping`, `/?cat=…`, `/?fmt=…`, `/?seq=…` and `/?color=1A2B3C,FFEEDD`. The page renders the first page on the server, and back and forward re-run the search.

---

## 6. Row-level security

RLS is **enabled on every table** with **deny by default**. In the table, *own* means `= auth.uid()`, and *visible edit* means `status = 'published' or owner_id = auth.uid() or is_admin()`.

| Table | select | insert | update | delete |
|---|---|---|---|---|
| profiles | everyone (anon too: public creator pages) | trigger only | own row; column grants exclude the counters | via account deletion (cascade) |
| topics, categories, formats, creative_sequences, techniques | everyone | admin | admin | admin |
| topic_picks | own | own | none | own |
| follows | everyone (for counts/lists) | `follower_id` own | none | `follower_id` own |
| admins | admin | service role | service role | service role |
| video_assets | own | own (status forced to `waiting_upload` by default) | **service role only** (webhook) | own (the app also calls `provider.deleteAsset`) |
| edits | visible edit | own (`status = 'processing'` only) | own, limited by column grants: title, description, original_url, software, `status ∈ {published, hidden}`; admin may set `removed` | own |
| markers, edit_* joins | if the parent edit is visible | if the parent edit is own (curator rows: admin) | same | same |
| edit_colors | if the parent edit is visible | service role | service role | cascade |
| drafts | own | own | own | own |
| boards | own (later: or `is_public`) | own | own | own |
| board_saves | own | own; the FK guarantees the board is yours | own (move board) | own |
| likes | own (counts are denormalised on `edits`) | own, only on a visible published edit | none | own |
| reports | own, or admin | own (`reporter_id = auth.uid()`) | admin | admin |
| notifications | own | triggers / service role | own, `read_at` only (column grant) | own |

Two notes on the table:

- Counter triggers, the notification triggers and `handle_new_user()` are `security definer` with `set search_path = public`, so they can write rows the acting user can't.
- Column-level `grant update (...)` stops owners from writing `like_count`, `published_at` and other system columns, even though the row policy allows the update.

**Storage.** The `avatars` bucket is publicly readable. Writes are limited to `avatars/{auth.uid()}/*` by a policy on `storage.objects`. Video files never touch Supabase Storage; they go straight from the browser to Mux.

---

## 7. Seed (`supabase/seed.sql`, local and preview only)

The seed ports the prototype's data, so the visual suite compares like for like:

- 12 demo creators, inserted into `auth.users` and `profiles`.
- 16 edits, with `demo_poster` holding each original CSS poster spec.
- The `TAGS` facet rows.
- 30 techniques with the `NOTES` and `WHY` copy, plus the 6 browse groups as parents.
- The 6 categories, 6 formats, 6 creative sequences, 12 topics and 7 roles.
- Markers at the prototype's 18 / 47 / 74 % positions.
- A demo viewer account with the 4 seeded boards and 8 saves.

Production starts empty, apart from the lookup tables, which go in through migration `0002_taxonomy.sql`.

## 8. Migration order

1. `0001_extensions_types.sql`
2. `0002_taxonomy.sql` (with data)
3. `0003_profiles_auth_trigger.sql`
4. `0004_video_edits_markers.sql`
5. `0005_collections_activity.sql`
6. `0006_search.sql`
7. `0007_rls.sql`
8. `0008_counters_notifications.sql`
9. `0009_storage.sql`

Each migration gets a matching pgTAP or SQL test in `supabase/tests/` that checks its RLS policies (anon, owner, other user, admin).
