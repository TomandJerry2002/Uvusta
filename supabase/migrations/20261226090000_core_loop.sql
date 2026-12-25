-- Phase 2: the core loop. Uploads (videos), edits, markers, taxonomy, drafts.
-- See docs/SCHEMA.md. Published edits are public; drafts and unpublished videos are private.

-- ---------------------------------------------------------------------------
-- Limits (mirrored in lib/limits.ts; tests/db/core.test.ts checks they agree)
-- ---------------------------------------------------------------------------
create function public.upload_limits() returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'max_bytes', 524288000,        -- 500 MB per file
    'max_duration_ms', 600000,     -- 10 minutes per edit
    'uploads_per_day', 20,         -- new videos (uploads + link imports) per user, rolling 24 h
    'max_markers', 50              -- markers per edit
  )
$$;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.edit_format  as enum ('landscape', 'portrait', 'square');
create type public.edit_status  as enum ('processing', 'published', 'failed', 'removed');
create type public.video_status as enum ('waiting', 'processing', 'ready', 'errored');
create type public.video_source as enum ('upload', 'youtube', 'vimeo');

-- Short public ids for share URLs: /e/aZ3k9QmP2x
create function public.gen_public_id(len int default 10) returns text
language plpgsql volatile set search_path = '' as $$
declare
  chars constant text := '0123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
  out text := '';
begin
  for i in 1..len loop
    out := out || substr(chars, 1 + floor(random() * length(chars))::int, 1);
  end loop;
  return out;
end $$;

create function public.slugify(s text) returns text
language sql immutable set search_path = '' as $$
  select coalesce(nullif(left(trim(both '-' from regexp_replace(lower(coalesce(s, '')), '[^a-z0-9]+', '-', 'g')), 60), ''), 'edit')
$$;

-- ---------------------------------------------------------------------------
-- Taxonomy
-- ---------------------------------------------------------------------------
create table public.categories (
  id    smallint generated always as identity primary key,
  slug  text not null unique,
  label text not null unique,
  sort  smallint not null
);
insert into public.categories (slug, label, sort) values
  ('cinematic', 'Cinematic', 1), ('short-form-content', 'Short-form Content', 2), ('music-videos', 'Music Videos', 3),
  ('commercials-ads', 'Commercials & Ads', 4), ('motion-design', 'Motion Design', 5), ('documentaries', 'Documentaries', 6);

-- "How is the video structured?" The Creative Sequences browse tab.
create table public.creative_sequences (
  id    smallint generated always as identity primary key,
  slug  text not null unique,
  label text not null unique,
  sort  smallint not null
);
insert into public.creative_sequences (slug, label, sort) values
  ('intro-hooks', 'Intro & Hooks', 1), ('scene-transitions', 'Scene Transitions', 2), ('beat-synchronization', 'Beat Synchronization', 3),
  ('build-ups-drops', 'Build-ups & Drops', 4), ('montage-sequences', 'Montage Sequences', 5), ('before-after', 'Before & After', 6);

-- One table for both vocabularies: `label` is the breakdown name ("Speed ramp"),
-- `browse_label` the Technique facet name ("Speed Ramping"), `parent_id` groups
-- specific techniques under a facet (Whip pan → Transitions).
create table public.techniques (
  id           smallint generated always as identity primary key,
  slug         text not null unique,
  label        text not null unique,
  browse_label text unique,
  parent_id    smallint references public.techniques (id),
  aliases      text[] not null default '{}',
  default_note text,
  why_it_works text,
  how_to_use   text,
  sort         smallint not null default 0
);
create index techniques_parent on public.techniques (parent_id);

-- Seeded from the prototype's breakdown copy (NOTES / WHY).
create temporary table _tq (slug text, label text, browse_label text, parent_slug text, aliases text[], default_note text, why_it_works text, how_to_use text, sort smallint);
insert into _tq (slug, label, browse_label, parent_slug, aliases, default_note, why_it_works, how_to_use, sort) values
  ('transition', 'Transition', 'Transitions', null, array['transition', 'transitions']::text[], null, null, null, 1),
  ('motion-tracking', 'Motion tracking', 'Motion Tracking', null, array['tracking', 'motion track', 'track']::text[], null, null, null, 2),
  ('motion-blur', 'Motion blur', 'Motion Blur', null, array['blur', 'motion blur']::text[], null, null, null, 3),
  ('speed-ramp', 'Speed ramp', 'Speed Ramping', null, array['speed ramps', 'speed ramping', 'ramp', 'time remap']::text[], 'Footage drops to 25% just before the beat, then curves back to full speed on the hit.', 'The slowdown builds anticipation, so the return to speed lands like a release.', 'Ramp into your strongest beat. Slow for 4–6 frames before the hit, never longer.', 4),
  ('light-streaks', 'Light streaks', null, 'motion-blur', array[]::text[], 'Long-exposure streaks layered in Screen mode, offset two frames for drag.', 'Streaks imply speed and energy without changing the footage itself.', 'Add them on movement peaks only. Fewer streaks read as faster.', 5),
  ('match-cut', 'Match cut', 'Match Cuts', 'transition', array['match cuts', 'matchcut']::text[], 'Two shots share one shape and position, so the eye carries straight across the cut.', 'The brain tracks the shape, not the shot, so the cut feels invisible and clever.', 'Frame your next shot to echo the last one’s shape or position.', 6),
  ('sound-bridge', 'Sound bridge', null, null, array[]::text[], 'The next scene’s audio starts under the last shot, a second before the picture changes.', 'Hearing the next scene first pulls you forward before the picture asks you to.', 'Start the next clip’s audio 12–24 frames early on scene changes.', 7),
  ('kinetic-type', 'Kinetic type', null, null, array['kinetic typography', 'kinetic text']::text[], 'Each word is keyed to a syllable and eased in with a fast-out, slow-in curve.', 'Text that moves with speech is read in rhythm, so it is remembered.', 'Key each word to its syllable and keep one easing curve throughout.', 8),
  ('masking', 'Masking', 'Masking', null, array['mask', 'masks', 'rotoscope', 'roto']::text[], 'A soft-edged mask tracks the subject so the text seems to pass behind it.', 'Text behind a subject places it inside the world rather than on top of it.', 'Track a soft mask on the foreground and slip titles behind it.', 9),
  ('spin-transition', 'Spin transition', null, 'transition', array[]::text[], 'Both clips rotate 90° across the cut with matching motion blur.', 'Matching rotation and blur trick the eye into reading one continuous move.', 'Use it between two energetic shots; keep blur equal on both sides.', 10),
  ('whip-pan', 'Whip pan', null, 'transition', array['whip', 'whip transition']::text[], 'A blurred pan out meets a blurred pan in, cut on the fastest frame.', 'The blur hides the cut, so two places feel joined by one camera move.', 'Shoot a fast pan out and in, and cut on the blurriest frames.', 11),
  ('color-grade', 'Color grade', null, null, array['colour grade', 'grading', 'color grading', 'colour grading']::text[], 'Shadows pushed teal, skin tones protected with a qualifier.', 'Contrasting hues separate subject from background and set the mood.', 'Push shadows one way, protect skin tones, then stop.', 12),
  ('lut', 'LUT', null, null, array[]::text[], 'A film-emulation LUT at 60% opacity, under the main grade.', 'A partial LUT adds film character without fighting the main grade.', 'Apply it under your grade at 40–70% opacity.', 13),
  ('screen-recording', 'Screen recording', null, null, array[]::text[], 'Captured at twice the resolution so every zoom stays sharp.', 'Extra resolution means every zoom stays crisp and readable.', 'Record at 2× your export size whenever you plan to zoom.', 14),
  ('zoom-and-pan', 'Zoom & pan', null, null, array['zoom', 'ken burns']::text[], 'Smooth push-ins timed to each click, eased at both ends.', 'Motion on each click tells the viewer exactly where to look.', 'Ease both ends of every move and time it to the action.', 15),
  ('fluid-sim', 'Fluid sim', null, null, array[]::text[], 'Ink drops filmed in water, keyed and used as a matte for the titles.', 'Organic motion makes clean type feel tactile and alive.', 'Film real ink or paint and use it as a matte for titles.', 16),
  ('title-design', 'Title design', null, null, array[]::text[], 'One typeface, three weights, letter spacing opening as the shot slows.', 'Restraint in type lets motion and spacing carry the emotion.', 'One family, few weights; animate tracking instead of position.', 17),
  ('rhythm-cut', 'Rhythm cut', null, null, array['beat cut', 'cut on the beat']::text[], 'Every cut lands on a kick drum, with double cuts on the snare fills.', 'Cuts on the beat make the edit feel inevitable and physical.', 'Mark the kicks first, then cut on them; save double cuts for fills.', 18),
  ('j-cut', 'J-cut', null, 'transition', array['j cut']::text[], 'Audio from the next clip leads the picture by about twelve frames.', 'Leading with sound prepares the viewer for what they are about to see.', 'Pull the next clip’s audio half a second ahead of the picture.', 19),
  ('split-screen', 'Split screen', null, null, array[]::text[], 'Four synced takes in a grid, revealed one panel at a time.', 'Seeing moments side by side invites comparison and rhythm.', 'Sync the takes, then reveal panels one at a time on beats.', 20),
  ('l-cut', 'L-cut', null, 'transition', array['l cut']::text[], 'The speaker’s voice carries on over the listener’s reaction.', 'Holding the voice over a reaction keeps the conversation flowing.', 'Let dialogue run under the listener’s face for a beat or two.', 21),
  ('datamosh', 'Datamosh', null, null, array['datamoshing', 'glitch']::text[], 'Keyframes removed so motion from one clip smears into the next.', 'The smear breaks the frame on purpose, signalling chaos or transition.', 'Use it once, on a hard moment. It loses power when repeated.', 22),
  ('frame-blending', 'Frame blending', null, 'motion-blur', array[]::text[], 'Optical flow fills the in-between frames when the clip slows down.', 'Generated in-betweens keep slow footage smooth instead of stuttery.', 'Turn on optical flow only where speed changes, and check edges.', 23),
  ('light-leaks', 'Light leaks', null, null, array['light leak']::text[], 'Scanned film leaks in Add mode, faded on each cut.', 'Leaks warm up a cut and add an analogue, nostalgic texture.', 'Fade them on cuts in Add or Screen mode, never on every shot.', 24),
  ('film-grain', 'Film grain', null, null, array['grain']::text[], '16mm grain at low opacity to tie the shots together.', 'A shared texture makes footage from different cameras feel unified.', 'Add one grain layer over everything at low opacity.', 25),
  ('3d-camera', '3D camera', null, null, array['3d', 'camera orbit']::text[], 'A virtual camera orbits the product, with focus pulls on each turn.', 'Orbiting reveals form and makes a product feel tangible.', 'Pair each turn with a focus pull to guide the eye.', 26),
  ('audio-sync', 'Audio sync', null, null, array[]::text[], 'Letters type on to the vocal, one per transient.', 'Visuals that hit the sound feel intentional and satisfying.', 'Place a visual event on every audio transient you want felt.', 27),
  ('overlay', 'Overlay', null, null, array[]::text[], 'A rain-on-glass plate composited over the shot, slightly out of focus.', 'A soft plate in front of the subject adds depth and atmosphere.', 'Composite it slightly defocused so it reads as foreground.', 28),
  ('slow-motion', 'Slow motion', null, null, array['slow-mo', 'slowmo', 'slow mo']::text[], 'Shot at 120 fps and conformed to 24 for a five-times slowdown.', 'Stretched time lets the viewer notice detail and emotion.', 'Shoot at 4–5× your timeline frame rate for clean slow motion.', 29),
  ('room-tone', 'Room tone', null, null, array[]::text[], 'Room tone under every cut keeps the silence from jumping.', 'Constant ambience hides cuts that would otherwise pop in silence.', 'Lay room tone under every dialogue cut, even quiet ones.', 30),
  ('loop', 'Loop', null, null, array[]::text[], 'The last frame matches the first, so the clip plays forever.', 'A seamless loop makes a short clip feel endless and rewatchable.', 'Match last and first frames in position, light and motion.', 31),
  ('hard-cut', 'Hard cut', null, 'transition', array[]::text[], 'No transitions at all: every cut lands on the beat.', 'No transition means nothing stands between the viewer and the rhythm.', 'Trust the beat. Cut hard and let the music do the joining.', 32),
  ('sound-design', 'Sound design', null, null, array['sfx', 'whoosh']::text[], 'Whooshes and risers timed to each transition, ducked under the music.', 'Sound tells the body a transition happened before the eye confirms it.', 'Time a whoosh or riser to each transition and duck it under music.', 33);

insert into public.techniques (slug, label, browse_label, aliases, default_note, why_it_works, how_to_use, sort)
select slug, label, browse_label, aliases, default_note, why_it_works, how_to_use, sort from _tq order by sort;
update public.techniques t set parent_id = p.id
from _tq q join public.techniques p on p.slug = q.parent_slug
where t.slug = q.slug and q.parent_slug is not null;
drop table _tq;

-- ---------------------------------------------------------------------------
-- Videos: one per upload or link import, before and after publishing.
-- Written only by the server (service role): the upload route, the oEmbed import
-- and the Mux webhook. Owners can read their own.
-- ---------------------------------------------------------------------------
create table public.videos (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null references public.profiles (id) on delete cascade,
  source           public.video_source not null default 'upload',
  provider         text not null default 'mux',
  upload_id        text unique,                 -- provider direct-upload id
  asset_id         text,                        -- provider asset id
  playback_id      text,
  external_id      text,                        -- YouTube / Vimeo video id
  external_url     text,
  status           public.video_status not null default 'waiting',
  duration_ms      int check (duration_ms > 0),
  width            int check (width > 0),
  height           int check (height > 0),
  size_bytes       bigint check (size_bytes between 1 and 524288000),
  filename         text check (char_length(filename) <= 255),
  thumbnail_url    text,
  dominant_colours text[] not null default '{}' check (cardinality(dominant_colours) <= 5),
  error            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  ready_at         timestamptz,
  check (source <> 'upload' or size_bytes is not null),
  check (source = 'upload' or external_id is not null)
);
create index videos_owner on public.videos (owner_id, created_at desc);
create index videos_asset on public.videos (asset_id);

create trigger videos_updated_at before update on public.videos
  for each row execute function public.set_updated_at();

-- Per-day upload limit, enforced in the database so parallel requests can't slip past.
create function public.enforce_upload_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  n int;
  cap int := (public.upload_limits() ->> 'uploads_per_day')::int;
begin
  select count(*) into n from public.videos
  where owner_id = new.owner_id and created_at > now() - interval '24 hours';
  if n >= cap then
    raise exception 'daily_upload_limit' using errcode = 'UVLIM', detail = format('%s uploads per day', cap);
  end if;
  return new;
end $$;
create trigger videos_daily_limit before insert on public.videos
  for each row execute function public.enforce_upload_limit();

-- ---------------------------------------------------------------------------
-- Edits
-- ---------------------------------------------------------------------------
create table public.edits (
  id                 uuid primary key default gen_random_uuid(),
  public_id          text not null unique default public.gen_public_id(10),
  slug               text not null,
  creator_id         uuid not null references public.profiles (id) on delete cascade,
  video_id           uuid unique references public.videos (id) on delete set null,
  title              text not null check (char_length(title) between 1 and 80),
  description        text check (char_length(description) <= 500),
  original_link      text check (original_link ~* '^https?://\S+$'),
  credit_name        text check (char_length(credit_name) <= 80),   -- "credit the original creator"
  rights_declared_at timestamptz not null,                          -- ownership / right-to-share declaration
  format             public.edit_format not null,
  aspect_ratio       text check (aspect_ratio ~ '^\d+ / \d+$'),     -- CSS aspect-ratio, e.g. '16 / 9'
  duration_ms        int check (duration_ms > 0),
  source             public.video_source not null default 'upload',
  asset_id           text,                      -- provider (Mux) asset id
  playback_id        text,                      -- provider (Mux) playback id
  external_id        text,
  external_url       text,
  thumbnail_url      text,
  dominant_colours   text[] not null default '{}',
  demo_poster        jsonb,                     -- seed only: the prototype's CSS poster
  status             public.edit_status not null default 'processing',
  published_at       timestamptz,
  like_count         int not null default 0,
  save_count         int not null default 0,
  marker_count       int not null default 0,
  technique_count    int not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (status <> 'published' or published_at is not null)
);
create index edits_feed on public.edits (published_at desc, id desc) where status = 'published';
create index edits_creator on public.edits (creator_id, created_at desc);

create trigger edits_updated_at before update on public.edits
  for each row execute function public.set_updated_at();

create table public.markers (
  id           uuid primary key default gen_random_uuid(),
  edit_id      uuid not null references public.edits (id) on delete cascade,
  t_ms         int  not null check (t_ms >= 0),
  name         text not null check (char_length(btrim(name)) between 1 and 60),
  note         text check (char_length(note) <= 280),
  technique_id smallint references public.techniques (id) on delete set null,
  created_at   timestamptz not null default now(),
  unique (edit_id, t_ms)
);

create table public.edit_techniques (
  edit_id      uuid not null references public.edits (id) on delete cascade,
  technique_id smallint not null references public.techniques (id) on delete cascade,
  primary key (edit_id, technique_id)
);
create index edit_techniques_tq on public.edit_techniques (technique_id);

create table public.edit_categories (
  edit_id     uuid not null references public.edits (id) on delete cascade,
  category_id smallint not null references public.categories (id) on delete cascade,
  primary key (edit_id, category_id)
);
create index edit_categories_cat on public.edit_categories (category_id);

create table public.edit_creative_sequences (
  edit_id     uuid not null references public.edits (id) on delete cascade,
  sequence_id smallint not null references public.creative_sequences (id) on delete cascade,
  primary key (edit_id, sequence_id)
);
create index edit_sequences_seq on public.edit_creative_sequences (sequence_id);

-- Marker rules: a name, inside the edit's length when known, at most N per edit, and
-- matched to a known technique by name or alias ("speed ramping" → Speed ramp).
create function public.markers_validate() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  dur int;
  n int;
  cap int := (public.upload_limits() ->> 'max_markers')::int;
begin
  new.name := btrim(new.name);
  select duration_ms into dur from public.edits where id = new.edit_id;
  if dur is not null and new.t_ms > dur then
    raise exception 'marker_out_of_range' using errcode = '22023';
  end if;
  if tg_op = 'INSERT' then
    select count(*) into n from public.markers where edit_id = new.edit_id;
    if n >= cap then
      raise exception 'too_many_markers' using errcode = '22023';
    end if;
  end if;
  if new.technique_id is null then
    select t.id into new.technique_id from public.techniques t
    where lower(new.name) in (lower(t.label), lower(coalesce(t.browse_label, '')))
       or lower(new.name) = any (select lower(a) from unnest(t.aliases) a)
    order by t.sort limit 1;
  end if;
  return new;
end $$;
create trigger markers_validate before insert or update on public.markers
  for each row execute function public.markers_validate();

-- Keep edit_techniques and the counts in step with the markers.
create function public.markers_sync() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  eid uuid := coalesce(new.edit_id, old.edit_id);
begin
  insert into public.edit_techniques (edit_id, technique_id)
  select distinct eid, technique_id from public.markers where edit_id = eid and technique_id is not null
  on conflict do nothing;
  update public.edits e set
    marker_count = (select count(*) from public.markers where edit_id = eid),
    technique_count = (select count(*) from public.edit_techniques where edit_id = eid)
  where e.id = eid;
  return null;
end $$;
create trigger markers_sync after insert or update or delete on public.markers
  for each row execute function public.markers_sync();

-- ---------------------------------------------------------------------------
-- Drafts: the Add an edit form, autosaved.
-- ---------------------------------------------------------------------------
create table public.drafts (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  video_id   uuid references public.videos (id) on delete set null,
  payload    jsonb not null default '{}'::jsonb
             check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) < 65536),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index drafts_owner on public.drafts (owner_id, updated_at desc);
create trigger drafts_updated_at before update on public.drafts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Video lifecycle, called by the server with the service role
-- ---------------------------------------------------------------------------
create function public.video_asset_created(p_upload_id text, p_asset_id text) returns uuid
language sql security definer set search_path = '' as $$
  update public.videos set asset_id = p_asset_id, status = 'processing'
  where upload_id = p_upload_id and status in ('waiting', 'processing')
  returning id
$$;

-- The video is playable: store what the edit page needs and publish edits that were
-- waiting for it.
create function public.video_ready(
  p_video_id uuid, p_asset_id text, p_playback_id text, p_duration_ms int,
  p_width int, p_height int, p_thumbnail_url text, p_colours text[]
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.videos set
    asset_id = coalesce(p_asset_id, asset_id), playback_id = p_playback_id, duration_ms = p_duration_ms,
    width = p_width, height = p_height, thumbnail_url = p_thumbnail_url,
    dominant_colours = coalesce(p_colours, '{}'), status = 'ready', ready_at = now(), error = null
  where id = p_video_id;

  update public.edits set
    asset_id = coalesce(p_asset_id, asset_id), playback_id = p_playback_id, duration_ms = p_duration_ms,
    aspect_ratio = case when p_width > 0 and p_height > 0 then p_width || ' / ' || p_height else aspect_ratio end,
    thumbnail_url = p_thumbnail_url, dominant_colours = coalesce(p_colours, '{}'),
    published_at = case when status = 'processing' then now() else published_at end,
    status = case when status = 'processing' then 'published'::public.edit_status else status end
  where video_id = p_video_id;
end $$;

create function public.video_failed(p_video_id uuid, p_error text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.videos set status = 'errored', error = left(p_error, 200) where id = p_video_id;
  update public.edits set status = 'failed' where video_id = p_video_id and status = 'processing';
end $$;

-- ---------------------------------------------------------------------------
-- Publishing
-- ---------------------------------------------------------------------------
-- Turns the caller's draft into an edit (with its markers) in one transaction.
-- Raises 28000 not_authenticated · P0002 draft_not_found · 22023 with a reason
-- (rights_required, video_required, video_failed, too_long, invalid_title, …).
create function public.publish_draft(p_draft_id uuid, p_rights boolean, p_credit text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  d public.drafts;
  v public.videos;
  p jsonb;
  t text; descr text; link text; credit text; fmt public.edit_format; st public.edit_status;
  eid uuid; pub text;
  max_ms int := (public.upload_limits() ->> 'max_duration_ms')::int;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  select * into d from public.drafts where id = p_draft_id and owner_id = uid;
  if not found then raise exception 'draft_not_found' using errcode = 'P0002'; end if;
  if not coalesce(p_rights, false) then raise exception 'rights_required' using errcode = '22023'; end if;
  select * into v from public.videos where id = d.video_id and owner_id = uid;
  if not found then raise exception 'video_required' using errcode = '22023'; end if;
  if v.status = 'errored' then raise exception 'video_failed' using errcode = '22023'; end if;
  if v.duration_ms > max_ms then raise exception 'too_long' using errcode = '22023'; end if;

  p := d.payload;
  t := btrim(coalesce(p ->> 'title', ''));
  if char_length(t) not between 1 and 80 then raise exception 'invalid_title' using errcode = '22023'; end if;
  descr := nullif(btrim(coalesce(p ->> 'description', '')), '');
  if char_length(descr) > 500 then raise exception 'invalid_description' using errcode = '22023'; end if;
  link := nullif(btrim(coalesce(p ->> 'original_link', '')), '');
  if link is not null and link !~* '^https?://\S+$' then raise exception 'invalid_link' using errcode = '22023'; end if;
  credit := nullif(btrim(coalesce(p_credit, p ->> 'credit_name', '')), '');
  if char_length(credit) > 80 then raise exception 'invalid_credit' using errcode = '22023'; end if;
  if coalesce(p ->> 'format', '') not in ('', 'landscape', 'portrait', 'square') then
    raise exception 'invalid_format' using errcode = '22023';
  end if;
  fmt := coalesce(nullif(p ->> 'format', ''),
    case when v.width > 0 and v.height > 0 then
      case when v.width::numeric / v.height > 1.2 then 'landscape' when v.width::numeric / v.height < 0.85 then 'portrait' else 'square' end
    else 'portrait' end)::public.edit_format;
  st := case when v.status = 'ready' then 'published'::public.edit_status else 'processing'::public.edit_status end;

  insert into public.edits (
    slug, creator_id, video_id, title, description, original_link, credit_name, rights_declared_at,
    format, aspect_ratio, duration_ms, source, asset_id, playback_id, external_id, external_url,
    thumbnail_url, dominant_colours, status, published_at
  ) values (
    public.slugify(t), uid, v.id, t, descr, link, credit, now(),
    fmt,
    case when v.width > 0 and v.height > 0 then v.width || ' / ' || v.height
         else case fmt when 'landscape' then '16 / 9' when 'square' then '1 / 1' else '9 / 16' end end,
    v.duration_ms, v.source, v.asset_id, v.playback_id, v.external_id, v.external_url,
    v.thumbnail_url, v.dominant_colours, st, case when st = 'published' then now() end
  ) returning id, public_id into eid, pub;

  insert into public.markers (edit_id, t_ms, name)
  select eid, s.t_ms, s.name from (
    select distinct on ((m ->> 't_ms')::int) (m ->> 't_ms')::int as t_ms, btrim(m ->> 'name') as name
    from jsonb_array_elements(case when jsonb_typeof(p -> 'markers') = 'array' then p -> 'markers' else '[]'::jsonb end) m
    where btrim(coalesce(m ->> 'name', '')) <> '' and (m ->> 't_ms') ~ '^\d+$'
    order by (m ->> 't_ms')::int
  ) s;

  delete from public.drafts where id = d.id;
  return jsonb_build_object('id', eid, 'public_id', pub, 'status', st);
end $$;

-- ---------------------------------------------------------------------------
-- Row-level security and privileges
-- ---------------------------------------------------------------------------
alter table public.categories enable row level security;
alter table public.creative_sequences enable row level security;
alter table public.techniques enable row level security;
alter table public.videos enable row level security;
alter table public.edits enable row level security;
alter table public.markers enable row level security;
alter table public.edit_techniques enable row level security;
alter table public.edit_categories enable row level security;
alter table public.edit_creative_sequences enable row level security;
alter table public.drafts enable row level security;

-- Lookups: public, written by migrations only.
revoke all on public.categories, public.creative_sequences, public.techniques from anon, authenticated;
grant select on public.categories, public.creative_sequences, public.techniques to anon, authenticated;
create policy "categories are public" on public.categories for select using (true);
create policy "sequences are public" on public.creative_sequences for select using (true);
create policy "techniques are public" on public.techniques for select using (true);

-- Videos: owners read their own; only the server writes.
revoke all on public.videos from anon, authenticated;
grant select on public.videos to authenticated;
create policy "owners read their videos" on public.videos for select to authenticated using (owner_id = (select auth.uid()));

-- Edits: published ones are public; creators also see their own unpublished ones.
-- New edits come only from publish_draft(); creators may correct the text fields.
revoke all on public.edits from anon, authenticated;
grant select on public.edits to anon, authenticated;
grant update (title, description, original_link, credit_name) on public.edits to authenticated;
grant delete on public.edits to authenticated;
create policy "published edits are public" on public.edits for select
  using (status = 'published' or creator_id = (select auth.uid()));
create policy "creators update their edits" on public.edits for update to authenticated
  using (creator_id = (select auth.uid())) with check (creator_id = (select auth.uid()));
create policy "creators delete their edits" on public.edits for delete to authenticated
  using (creator_id = (select auth.uid()));

-- Markers and tags follow their edit.
revoke all on public.markers, public.edit_techniques, public.edit_categories, public.edit_creative_sequences from anon, authenticated;
grant select on public.markers, public.edit_techniques, public.edit_categories, public.edit_creative_sequences to anon, authenticated;
grant insert (edit_id, t_ms, name, note), update (t_ms, name, note), delete on public.markers to authenticated;
create policy "markers of visible edits" on public.markers for select
  using (exists (select 1 from public.edits e where e.id = edit_id));
create policy "creators add markers" on public.markers for insert to authenticated
  with check (exists (select 1 from public.edits e where e.id = edit_id and e.creator_id = (select auth.uid())));
create policy "creators change markers" on public.markers for update to authenticated
  using (exists (select 1 from public.edits e where e.id = edit_id and e.creator_id = (select auth.uid())));
create policy "creators remove markers" on public.markers for delete to authenticated
  using (exists (select 1 from public.edits e where e.id = edit_id and e.creator_id = (select auth.uid())));
create policy "techniques of visible edits" on public.edit_techniques for select using (exists (select 1 from public.edits e where e.id = edit_id));
create policy "categories of visible edits" on public.edit_categories for select using (exists (select 1 from public.edits e where e.id = edit_id));
create policy "sequences of visible edits" on public.edit_creative_sequences for select using (exists (select 1 from public.edits e where e.id = edit_id));

-- Drafts: private to their owner, and may only point at the owner's own video.
revoke all on public.drafts from anon, authenticated;
grant select, delete on public.drafts to authenticated;
grant insert (video_id, payload), update (video_id, payload) on public.drafts to authenticated;
create policy "owners read drafts" on public.drafts for select to authenticated using (owner_id = (select auth.uid()));
create policy "owners create drafts" on public.drafts for insert to authenticated
  with check (owner_id = (select auth.uid())
    and (video_id is null or exists (select 1 from public.videos v where v.id = video_id and v.owner_id = (select auth.uid()))));
create policy "owners change drafts" on public.drafts for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid())
    and (video_id is null or exists (select 1 from public.videos v where v.id = video_id and v.owner_id = (select auth.uid()))));
create policy "owners delete drafts" on public.drafts for delete to authenticated using (owner_id = (select auth.uid()));

-- Functions: PUBLIC can execute by default. Open only what each caller needs.
revoke execute on function public.publish_draft(uuid, boolean, text) from public, anon;
grant execute on function public.publish_draft(uuid, boolean, text) to authenticated;
revoke execute on function public.video_asset_created(text, text) from public, anon, authenticated;
revoke execute on function public.video_ready(uuid, text, text, int, int, int, text, text[]) from public, anon, authenticated;
revoke execute on function public.video_failed(uuid, text) from public, anon, authenticated;
grant execute on function public.video_asset_created(text, text) to service_role;
grant execute on function public.video_ready(uuid, text, text, int, int, int, text, text[]) to service_role;
grant execute on function public.video_failed(uuid, text) to service_role;
revoke execute on function public.enforce_upload_limit(), public.markers_validate(), public.markers_sync() from public, anon, authenticated;
