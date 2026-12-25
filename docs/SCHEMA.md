# uvusta: Postgres schema (proposal)

Target: Supabase Postgres 15+ and migrations through the Supabase CLI (`supabase/migrations/*.sql`).
Status: **proposal for review**. Nothing here has been applied yet.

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

### `edit_colors` ＋
This table backs colour search. When an asset is ready, the webhook handler downloads one Mux thumbnail, quantises it to 5 dominant colours, and stores each colour in CIELAB, where Euclidean distance approximates perceived difference.

```sql
create table edit_colors (
  edit_id uuid not null references edits(id) on delete cascade,
  rank    smallint not null check (rank between 0 and 4),
  hex     text not null check (hex ~ '^#[0-9A-F]{6}$'),
  lab     cube not null,          -- cube(array[L,a,b])
  weight  real not null,          -- share of pixels
  primary key (edit_id, rank)
);
create index edit_colors_knn on edit_colors using gist (lab);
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

## 5. Search: `searchEdits()`

`lib/search/searchEdits.ts` validates input with Zod and calls one SQL function, `search_edits(...)`. That function is the only thing that knows how search is done, so it could later be swapped for Typesense or Meilisearch.

**The index.** The triggers above maintain `edits.search_tsv` through `refresh_edit_search(edit_id)`. Each source gets a weight:

| Weight | Sources |
|---|---|
| A | title, and technique labels plus aliases (from `edit_techniques` and marker labels) |
| B | creator handle and display name |
| C | category, format and creative-sequence labels |
| D | description |

It uses a custom text-search configuration, `uv_en` (english stemming plus `unaccent`), so "speed ramping" matches "Speed ramp".

The refresh fires when any of these change: `edits` (title, description), `markers`, the four join tables, or `profiles` (handle, display name; rare, updates that creator's edits).

**Signature (sketch):**
```sql
search_edits(
  q          text            default null,  -- websearch_to_tsquery('uv_en', q)
  category   text            default null,  -- slugs
  format     text            default null,
  technique  text            default null,  -- matches the technique and all its descendants
  sequence   text            default null,
  creator    citext          default null,  -- '@noor.frames' from the trending-editors row
  aspects    aspect_bucket[] default null,  -- galaxy Vertical / Wide, Filter quick buttons
  colors_lab float8[]        default null,  -- flattened L,a,b triples (≤4) converted from hex in TS
  after_ts   timestamptz     default null,  -- keyset cursor (browse)
  after_id   uuid            default null,
  page_offset int            default 0,     -- ranked modes (text, colour)
  page_size  int             default 16
) returns setof edit_card
```

How results are ordered:

- **Browse, no query.** Published edits, ordered by `(published_at desc, id desc)` with keyset paging.
- **Text query.** Ordered by `ts_rank_cd` with a small recency boost. If there are zero full-text hits, it falls back to trigram `similarity(title, q) > .3`, which catches typos.
- **Colour.** For each query colour, a KNN scan over `edit_colors.lab <-> cube(...)`. Results take the minimum distance per edit, weighted by the colour's share of pixels. The prototype shows the top 6, but real results should page.

`edit_card` is a composite type with:

- the card fields: `public_id`, title, aspect, duration, `playback_id`, `demo_poster`, `published_at`;
- the creator: handle, display name, avatar;
- the viewer's state: `is_saved`, `is_liked`, from a left join on `auth.uid()`.

That's everything a tile renders.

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
