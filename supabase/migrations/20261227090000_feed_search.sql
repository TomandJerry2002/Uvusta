-- Phase 3: feed, browse and search. See docs/SCHEMA.md §5.
-- One entry point, search_edits(), decides order for the feed, facets, text and colour
-- search. It returns (id, score) pages; lib/search hydrates the cards. Swapping in
-- Typesense or Algolia later means replacing this function and lib/search/postgres.ts.

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists cube with schema extensions;
create extension if not exists unaccent with schema extensions;

-- ---------------------------------------------------------------------------
-- Follows (the Follow button is wired in the likes/follows phase; the feed already
-- ranks by them)
-- ---------------------------------------------------------------------------
create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index follows_followee on public.follows (followee_id, created_at desc);

alter table public.follows enable row level security;
revoke all on public.follows from anon, authenticated;
grant select on public.follows to anon, authenticated;
grant insert (follower_id, followee_id), delete on public.follows to authenticated;
create policy "follows are public" on public.follows for select using (true);
create policy "users follow as themselves" on public.follows for insert to authenticated
  with check (follower_id = (select auth.uid()));
create policy "users unfollow as themselves" on public.follows for delete to authenticated
  using (follower_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- What each onboarding topic means in the catalogue, for feed ranking.
-- A technique also covers its children (Transitions → Whip pan, Match cut…).
-- ---------------------------------------------------------------------------
create table public.topic_facets (
  topic_slug   text not null references public.topics (slug) on delete cascade,
  technique_id smallint references public.techniques (id) on delete cascade,
  category_id  smallint references public.categories (id) on delete cascade,
  check ((technique_id is null) <> (category_id is null))
);
create unique index topic_facets_unique on public.topic_facets (topic_slug, coalesce(technique_id, 0), coalesce(category_id, 0));

insert into public.topic_facets (topic_slug, technique_id)
select m.topic, t.id from (values
  ('transitions', 'transition'), ('speed-ramps', 'speed-ramp'), ('kinetic-type', 'kinetic-type'),
  ('color-grading', 'color-grade'), ('color-grading', 'lut'), ('3d-cgi', '3d-camera'),
  ('glitch-datamosh', 'datamosh'), ('title-sequences', 'title-design'), ('title-sequences', 'kinetic-type'),
  ('film-looks', 'film-grain'), ('film-looks', 'light-leaks'), ('film-looks', 'lut'), ('music-videos', 'rhythm-cut')
) m(topic, tq) join public.techniques t on t.slug = m.tq;
insert into public.topic_facets (topic_slug, category_id)
select m.topic, c.id from (values
  ('music-videos', 'music-videos'), ('short-form', 'short-form-content'), ('documentary', 'documentaries'),
  ('motion-graphics', 'motion-design')
) m(topic, cat) join public.categories c on c.slug = m.cat;

alter table public.topic_facets enable row level security;
revoke all on public.topic_facets from anon, authenticated;
grant select on public.topic_facets to anon, authenticated;
create policy "topic facets are public" on public.topic_facets for select using (true);

-- The Technique tab lists facets in the prototype's order.
alter table public.techniques add column browse_sort smallint;
update public.techniques t set browse_sort = o.n from (values
  ('speed-ramp', 1), ('match-cut', 2), ('masking', 3), ('motion-tracking', 4), ('transition', 5), ('motion-blur', 6)
) o(slug, n) where t.slug = o.slug;

-- Platform facets implied by an edit's shape (mirrors formatFacets() in lib/data/types.ts).
create function public.format_facets(f public.edit_format) returns text[]
language sql immutable set search_path = '' as $$
  select case f
    when 'portrait' then array['Vertical Videos', 'Reels', 'TikTok', 'YouTube Shorts']
    when 'landscape' then array['Horizontal Videos', 'YouTube Videos']
    else array[]::text[] end
$$;

-- ---------------------------------------------------------------------------
-- Text search index
-- ---------------------------------------------------------------------------
-- English stemming with accents folded, so "speed ramping" finds "Speed ramp" and
-- "Café" finds "cafe".
create text search configuration public.uv_en (copy = pg_catalog.english);
alter text search configuration public.uv_en
  alter mapping for asciiword, asciihword, hword_asciipart, word, hword, hword_part
  with extensions.unaccent, english_stem;

alter table public.edits
  add column search_tsv  tsvector not null default ''::tsvector,
  add column search_text text not null default '';   -- folded plain text, for trigram typo matching

create index edits_search on public.edits using gin (search_tsv);
create index edits_search_trgm on public.edits using gin (search_text extensions.gin_trgm_ops);
create index edits_title_trgm on public.edits using gin (lower(title) extensions.gin_trgm_ops);
create index profiles_handle_trgm on public.profiles using gin (handle extensions.gin_trgm_ops);
create index profiles_name_trgm on public.profiles using gin (lower(display_name) extensions.gin_trgm_ops);

-- Weights: A title and techniques (labels, facet names, aliases, marker names),
-- B creator handle and name, C categories, sequences and format, D description.
create function public.refresh_edit_search(p_edit_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  e public.edits;
  tq text; who text; facets text;
begin
  select * into e from public.edits where id = p_edit_id;
  if not found then return; end if;

  select coalesce(string_agg(concat_ws(' ', t.label, t.browse_label, p.browse_label, array_to_string(t.aliases, ' ')), ' '), '')
  into tq
  from public.edit_techniques et
  join public.techniques t on t.id = et.technique_id
  left join public.techniques p on p.id = t.parent_id
  where et.edit_id = p_edit_id;
  tq := concat_ws(' ', tq, (select string_agg(m.name, ' ') from public.markers m where m.edit_id = p_edit_id));

  -- "noor.frames" is indexed as typed and as words, so both "@noor.frames" and "noor" match.
  select concat_ws(' ', pr.handle, replace(replace(pr.handle, '.', ' '), '_', ' '), pr.display_name)
  into who from public.profiles pr where pr.id = e.creator_id;

  facets := concat_ws(' ',
    (select string_agg(c.label, ' ') from public.edit_categories ec join public.categories c on c.id = ec.category_id where ec.edit_id = p_edit_id),
    (select string_agg(s.label, ' ') from public.edit_creative_sequences es join public.creative_sequences s on s.id = es.sequence_id where es.edit_id = p_edit_id),
    array_to_string(public.format_facets(e.format), ' '));

  update public.edits set
    search_tsv =
      setweight(to_tsvector('public.uv_en', concat_ws(' ', e.title, tq)), 'A') ||
      setweight(to_tsvector('public.uv_en', coalesce(who, '')), 'B') ||
      setweight(to_tsvector('public.uv_en', coalesce(facets, '')), 'C') ||
      setweight(to_tsvector('public.uv_en', coalesce(e.description, '')), 'D'),
    search_text = lower(extensions.unaccent(concat_ws(' ', e.title, tq, who)))
  where id = p_edit_id;
end $$;

create function public.edits_search_sync() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.refresh_edit_search(new.id);
  return null;
end $$;
create trigger edits_search_sync after insert or update of title, description, format, creator_id on public.edits
  for each row execute function public.edits_search_sync();

-- Join tables and markers: refresh the edit they belong to.
create function public.edit_child_search_sync() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.refresh_edit_search(coalesce(new.edit_id, old.edit_id));
  return null;
end $$;
create trigger edit_techniques_search after insert or delete on public.edit_techniques
  for each row execute function public.edit_child_search_sync();
create trigger edit_categories_search after insert or delete on public.edit_categories
  for each row execute function public.edit_child_search_sync();
create trigger edit_sequences_search after insert or delete on public.edit_creative_sequences
  for each row execute function public.edit_child_search_sync();
create trigger markers_search after insert or update of name or delete on public.markers
  for each row execute function public.edit_child_search_sync();

-- A renamed creator: re-index their edits (rare).
create function public.profiles_search_sync() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.refresh_edit_search(e.id) from public.edits e where e.creator_id = new.id;
  return null;
end $$;
create trigger profiles_search_sync after update of handle, display_name on public.profiles
  for each row when (old.handle is distinct from new.handle or old.display_name is distinct from new.display_name)
  execute function public.profiles_search_sync();

-- ---------------------------------------------------------------------------
-- Colour search: dominant colours in CIELAB, where straight-line distance (ΔE76)
-- tracks perceived difference far better than RGB.
-- ---------------------------------------------------------------------------
-- sRGB hex → CIELAB (D65), as cube(L, a, b). Mirrors hexToLab() in lib/search/colour.ts.
create function public.hex_to_lab(p_hex text) returns extensions.cube
language plpgsql immutable strict set search_path = '' as $$
declare
  h text := lower(ltrim(p_hex, '#'));
  c float8[];
  x float8; y float8; z float8;
  fx float8; fy float8; fz float8;
begin
  if h !~ '^[0-9a-f]{6}$' then return null; end if;
  c := array[
    ('x' || substr(h, 1, 2))::bit(8)::int / 255.0,
    ('x' || substr(h, 3, 2))::bit(8)::int / 255.0,
    ('x' || substr(h, 5, 2))::bit(8)::int / 255.0];
  for i in 1..3 loop
    c[i] := case when c[i] <= 0.04045 then c[i] / 12.92 else power((c[i] + 0.055) / 1.055, 2.4) end;
  end loop;
  x := (0.4124564 * c[1] + 0.3575761 * c[2] + 0.1804375 * c[3]) / 0.95047;
  y := (0.2126729 * c[1] + 0.7151522 * c[2] + 0.0721750 * c[3]);
  z := (0.0193339 * c[1] + 0.1191920 * c[2] + 0.9503041 * c[3]) / 1.08883;
  fx := case when x > 216.0 / 24389 then power(x, 1.0 / 3) else (24389.0 / 27 * x + 16) / 116 end;
  fy := case when y > 216.0 / 24389 then power(y, 1.0 / 3) else (24389.0 / 27 * y + 16) / 116 end;
  fz := case when z > 216.0 / 24389 then power(z, 1.0 / 3) else (24389.0 / 27 * z + 16) / 116 end;
  return extensions.cube(array[116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]);
end $$;

-- rank 0 is the most dominant colour (the webhook stores them largest first).
create table public.edit_colours (
  edit_id uuid not null references public.edits (id) on delete cascade,
  rank    smallint not null check (rank between 0 and 4),
  hex     text not null check (hex ~ '^#[0-9A-F]{6}$'),
  lab     extensions.cube not null,
  primary key (edit_id, rank)
);
-- GiST over the Lab points: "colours within ΔE r of X" is a box lookup (cube_enlarge).
create index edit_colours_lab on public.edit_colours using gist (lab);

create function public.edits_colour_sync() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.edit_colours where edit_id = new.id;
  insert into public.edit_colours (edit_id, rank, hex, lab)
  select new.id, (u.ord - 1)::smallint, upper(u.hex), public.hex_to_lab(u.hex)
  from unnest(new.dominant_colours[1:5]) with ordinality u(hex, ord)
  where u.hex ~* '^#[0-9a-f]{6}$';
  return null;
end $$;
create trigger edits_colour_sync after insert or update of dominant_colours on public.edits
  for each row execute function public.edits_colour_sync();

alter table public.edit_colours enable row level security;
revoke all on public.edit_colours from anon, authenticated;
grant select on public.edit_colours to anon, authenticated;
create policy "colours of visible edits" on public.edit_colours for select
  using (exists (select 1 from public.edits e where e.id = edit_id));

-- ---------------------------------------------------------------------------
-- Feed ranking
-- ---------------------------------------------------------------------------
-- score = recency + 0.5 · topic + 0.75 · follow
--   recency  exp(-ln2 · age / 72 h): 1 when new, halves every 3 days
--   topic    share of a full match with the viewer's onboarding picks: 0, 0.5 (one
--            picked topic matches) or 1 (two or more)
--   follow   1 when the viewer follows the creator
-- So a full topic match is worth a 3-day head start, and a followed creator's edit
-- from 6 days ago ties with a brand-new one. Signed out, it is plain newest first.
create function public.feed_score(p_published_at timestamptz, p_now timestamptz, p_topic_hits int, p_followed boolean)
returns float8
language sql immutable set search_path = '' as $$
  select exp(-ln(2) * greatest(0, extract(epoch from (p_now - p_published_at)) / 3600.0) / 72.0)
       + 0.5 * least(1.0, coalesce(p_topic_hits, 0) / 2.0)
       + case when p_followed then 0.75 else 0 end
$$;

-- The signed-in viewer's picks as facets (none when signed out). Definer so the feed
-- can read them for anon callers too; it only ever returns the caller's own.
create function public.my_topic_facets()
returns table (topic_slug text, technique_id smallint, category_id smallint)
language sql stable security definer set search_path = '' as $$
  select tf.topic_slug, tf.technique_id, tf.category_id
  from public.topic_picks tp join public.topic_facets tf on tf.topic_slug = tp.topic_slug
  where tp.user_id = (select auth.uid())
$$;

-- ---------------------------------------------------------------------------
-- search_edits: one page of published edit ids, best first.
-- Modes, by which arguments are set:
--   colours  colour match (score = -average ΔE)
--   q        text relevance (full text, plus trigram for typos)
--   neither  the ranked feed (feed_score)
-- Facets (category, format, technique, sequence, creator) filter every mode.
-- Paging is keyset on (score, id): pass the last row's score and id as p_after_*,
-- and the same p_now, so scores don't drift between pages. Edits published after p_now
-- are left out, so a scroll is a snapshot and nothing shifts while paging.
-- ---------------------------------------------------------------------------
create function public.search_edits(
  p_q          text default null,
  p_category   text default null,   -- category label: 'Music Videos'
  p_format     text default null,   -- format facet: 'Reels', 'Horizontal Videos'
  p_technique  text default null,   -- technique facet: 'Speed Ramping' (covers its children)
  p_sequence   text default null,   -- creative sequence label: 'Intro & Hooks'
  p_creator    text default null,   -- handle without @
  p_colours    text[] default null, -- up to 4 hex colours
  p_after_score float8 default null,
  p_after_id   uuid default null,
  p_now        timestamptz default null,
  p_limit      int default 16
) returns table (id uuid, score float8)
language plpgsql stable set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  now_ timestamptz := coalesce(p_now, now());
  lim int := least(greatest(coalesce(p_limit, 16), 1), 120);
  q text := nullif(btrim(coalesce(p_q, '')), '');
  qf text;
  tsq tsquery;
  cols text[];
begin
  if p_colours is not null then
    select array_agg(c) into cols from (select upper(c) c from unnest(p_colours) c where c ~* '^#[0-9a-f]{6}$' limit 4) s;
  end if;

  if cols is not null then
    -- Colour: an edit is a candidate when one of its colours is within ΔE 25 of a
    -- wanted colour (GiST box lookup). Its distance to each wanted colour is the
    -- nearest of its colours, plus 2 per rank so dominant colours count most; the
    -- score is minus the average over wanted colours.
    return query
    with targets as (
      select t.ord, public.hex_to_lab(t.hex) as lab from unnest(cols) with ordinality t(hex, ord)
    ), cand as (
      select distinct c.edit_id from targets t
      join public.edit_colours c on c.lab operator(extensions.<@) extensions.cube_enlarge(t.lab, 25, 3)
      where extensions.cube_distance(c.lab, t.lab) <= 25   -- the box's corners are further than 25
    ), dist as (
      select c.edit_id, t.ord, min(extensions.cube_distance(c.lab, t.lab) + 2 * c.rank) as d
      from cand join public.edit_colours c on c.edit_id = cand.edit_id cross join targets t
      group by c.edit_id, t.ord
    ), scored as (
      select dist.edit_id, -avg(dist.d)::float8 as s from dist group by dist.edit_id
    )
    select e.id, sc.s from scored sc join public.edits e on e.id = sc.edit_id
    where e.status = 'published' and e.published_at <= now_
      and public.edit_matches_facets(e.id, e.format, e.creator_id, p_category, p_format, p_technique, p_sequence, p_creator)
      and (p_after_id is null or (sc.s, e.id) < (p_after_score, p_after_id))
    order by sc.s desc, e.id desc
    limit lim;
    return;
  end if;

  if q is not null then
    -- Every word as a prefix ("kinet typ" finds "Kinetic type"), stemmed and unaccented.
    select string_agg(quote_literal(l) || ':*', ' & ') into qf
    from unnest(tsvector_to_array(to_tsvector('public.uv_en', q))) l;
    tsq := case when qf is not null then to_tsquery('public.uv_en', qf) end;
    q := lower(extensions.unaccent(ltrim(q, '@')));
    -- Relevance: 0.7 · full-text rank (0..1) + 0.3 · trigram word similarity (catches
    -- typos like "datamsoh") + 0.1 · recency as a tiebreaker.
    return query
    with hits as (
      select e.id, e.published_at,
        coalesce(case when tsq is not null and e.search_tsv @@ tsq then ts_rank_cd(e.search_tsv, tsq, 32) end, 0) as fts,
        extensions.word_similarity(q, e.search_text) as sim
      from public.edits e
      where e.status = 'published' and e.published_at <= now_
        and ((tsq is not null and e.search_tsv @@ tsq) or q operator(extensions.<%) e.search_text)
        and public.edit_matches_facets(e.id, e.format, e.creator_id, p_category, p_format, p_technique, p_sequence, p_creator)
    ), scored as (
      select h.id, (0.7 * h.fts + 0.3 * h.sim + 0.1 * public.feed_score(h.published_at, now_, 0, false))::float8 as s from hits h
    )
    select sc.id, sc.s from scored sc
    where p_after_id is null or (sc.s, sc.id) < (p_after_score, p_after_id)
    order by sc.s desc, sc.id desc
    limit lim;
    return;
  end if;

  -- The feed.
  return query
  with picks as (
    select * from public.my_topic_facets()
  ), scored as (
    select e.id,
      public.feed_score(e.published_at, now_,
        (select count(distinct pk.topic_slug)::int from picks pk
         where exists (select 1 from public.edit_techniques et join public.techniques t on t.id = et.technique_id
                       where et.edit_id = e.id and pk.technique_id in (t.id, t.parent_id))
            or exists (select 1 from public.edit_categories ec where ec.edit_id = e.id and ec.category_id = pk.category_id)),
        uid is not null and exists (select 1 from public.follows f where f.follower_id = uid and f.followee_id = e.creator_id)
      ) as s
    from public.edits e
    where e.status = 'published' and e.published_at <= now_
      and public.edit_matches_facets(e.id, e.format, e.creator_id, p_category, p_format, p_technique, p_sequence, p_creator)
  )
  select sc.id, sc.s from scored sc
  where p_after_id is null or (sc.s, sc.id) < (p_after_score, p_after_id)
  order by sc.s desc, sc.id desc
  limit lim;
end $$;

-- Facet filter shared by every mode. Null arguments match everything.
create function public.edit_matches_facets(
  p_edit_id uuid, p_fmt public.edit_format, p_creator_id uuid,
  p_category text, p_format text, p_technique text, p_sequence text, p_creator text
) returns boolean
language sql stable set search_path = '' as $$
  select (p_category is null or exists (
            select 1 from public.edit_categories ec join public.categories c on c.id = ec.category_id
            where ec.edit_id = p_edit_id and c.label = p_category))
     and (p_format is null or p_format = any (public.format_facets(p_fmt)))
     and (p_technique is null or exists (
            select 1 from public.edit_techniques et
            join public.techniques t on t.id = et.technique_id
            left join public.techniques p on p.id = t.parent_id
            where et.edit_id = p_edit_id and p_technique in (t.browse_label, p.browse_label)))
     and (p_sequence is null or exists (
            select 1 from public.edit_creative_sequences es join public.creative_sequences s on s.id = es.sequence_id
            where es.edit_id = p_edit_id and s.label = p_sequence))
     and (p_creator is null or exists (
            select 1 from public.profiles pr where pr.id = p_creator_id and pr.handle = lower(ltrim(p_creator, '@'))))
$$;

-- ---------------------------------------------------------------------------
-- Browse: every facet value with its count of published edits and the two newest
-- edits (for the Filter panel's thumbnails). Formats are derived from the shape.
-- ---------------------------------------------------------------------------
create function public.browse_facets(p_per int default 2)
returns table (kind text, label text, sort int, n int, edit_ids uuid[])
language sql stable set search_path = '' as $$
  with pub as (
    select e.id, e.format, e.published_at from public.edits e where e.status = 'published'
  ), tagged as (
    select 'cat'::text k, c.label, c.sort::int s, p.id, p.published_at
    from public.categories c left join public.edit_categories ec on ec.category_id = c.id left join pub p on p.id = ec.edit_id
    union all
    select 'seq', s.label, s.sort, p.id, p.published_at
    from public.creative_sequences s left join public.edit_creative_sequences es on es.sequence_id = s.id left join pub p on p.id = es.edit_id
    union all
    select 'tq', f.browse_label, coalesce(f.browse_sort, 100 + f.sort), p.id, p.published_at
    from public.techniques f
    left join lateral (
      select distinct et.edit_id from public.edit_techniques et join public.techniques t on t.id = et.technique_id
      where t.id = f.id or t.parent_id = f.id
    ) x on true
    left join pub p on p.id = x.edit_id
    where f.browse_label is not null
    union all
    select 'fmt', v.label, v.s, p.id, p.published_at
    from (values ('Reels', 1), ('TikTok', 2), ('YouTube Shorts', 3), ('YouTube Videos', 4), ('Vertical Videos', 5), ('Horizontal Videos', 6)) v(label, s)
    left join pub p on v.label = any (public.format_facets(p.format))
  )
  select k, label, s, count(id)::int,
    coalesce((array_agg(id order by published_at desc, id desc) filter (where id is not null))[1:greatest(p_per, 0)], '{}')
  from tagged group by k, label, s
  order by k, s
$$;

-- Creators with the most edits published in the last 30 days (the Filter panel row),
-- with their newest edit for the avatar tile.
create function public.trending_editors(p_limit int default 7)
returns table (creator_id uuid, handle text, n int, edit_id uuid)
language sql stable set search_path = '' as $$
  select e.creator_id, pr.handle, count(*)::int,
    (array_agg(e.id order by e.published_at desc))[1]
  from public.edits e join public.profiles pr on pr.id = e.creator_id
  where e.status = 'published' and e.published_at > now() - interval '30 days'
  group by e.creator_id, pr.handle
  order by count(*) desc, max(e.published_at) desc
  limit least(greatest(coalesce(p_limit, 7), 1), 20)
$$;

-- ---------------------------------------------------------------------------
-- Suggestions while typing: techniques, categories, creators and edit titles that
-- start with or closely resemble the text. Best first, at most p_limit. `facet` names
-- the browse group a suggestion opens (tq, cat), if any.
-- ---------------------------------------------------------------------------
create function public.search_suggestions(p_q text, p_limit int default 6)
returns table (kind text, label text, value text, facet text, edit_id uuid, score float8)
language plpgsql stable set search_path = '' as $$
declare
  q text := lower(extensions.unaccent(btrim(coalesce(p_q, ''))));
  lim int := least(greatest(coalesce(p_limit, 6), 1), 12);
begin
  if char_length(q) < 2 then return; end if;
  return query
  with c as (
    -- Technique names and their facet names and aliases.
    select 'technique'::text k, coalesce(t.browse_label, t.label) lbl, t.label v,
      case when t.browse_label is not null then 'tq' end fk, null::uuid eid,
      greatest(max(extensions.word_similarity(q, lower(n))), max(case when lower(n) like q || '%' then 1.0 else 0 end))::float8 s
    from public.techniques t cross join lateral unnest(array[t.label, coalesce(t.browse_label, t.label)] || t.aliases) n
    group by t.id, t.label, t.browse_label
    union all
    select 'category', ca.label, ca.label, 'cat', null, greatest(extensions.word_similarity(q, lower(ca.label)), case when lower(ca.label) like q || '%' then 1.0 else 0 end)
    from public.categories ca
    union all
    -- Creators with at least one published edit.
    select 'creator', '@' || pr.handle, '@' || pr.handle, null, null,
      greatest(extensions.similarity(ltrim(q, '@'), pr.handle), extensions.word_similarity(ltrim(q, '@'), lower(pr.display_name)),
        case when pr.handle like ltrim(q, '@') || '%' then 1.0 else 0 end)
    from public.profiles pr
    where (pr.handle operator(extensions.%) ltrim(q, '@') or pr.handle like ltrim(q, '@') || '%'
           or ltrim(q, '@') operator(extensions.<%) lower(pr.display_name))
      and exists (select 1 from public.edits e where e.creator_id = pr.id and e.status = 'published')
    union all
    select 'edit', e.title, e.title, null, e.id,
      greatest(extensions.word_similarity(q, lower(e.title)), case when lower(e.title) like q || '%' then 1.0 else 0 end) * 0.95
    from public.edits e
    where e.status = 'published' and (q operator(extensions.<%) lower(e.title) or lower(e.title) like q || '%')
  )
  select c.k, c.lbl, c.v, c.fk, c.eid, c.s from c
  where c.s >= 0.45
  order by c.s desc, c.k, c.lbl
  limit lim;
end $$;

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------
revoke execute on function public.refresh_edit_search(uuid), public.edits_search_sync(), public.edit_child_search_sync(),
  public.profiles_search_sync(), public.edits_colour_sync() from public, anon, authenticated;
grant execute on function public.search_edits(text, text, text, text, text, text, text[], float8, uuid, timestamptz, int),
  public.browse_facets(int), public.trending_editors(int), public.search_suggestions(text, int),
  public.feed_score(timestamptz, timestamptz, int, boolean), public.hex_to_lab(text), public.format_facets(public.edit_format),
  public.edit_matches_facets(uuid, public.edit_format, uuid, text, text, text, text, text), public.my_topic_facets()
  to anon, authenticated;

-- Index what's already there.
select public.refresh_edit_search(id) from public.edits;
insert into public.edit_colours (edit_id, rank, hex, lab)
select e.id, (u.ord - 1)::smallint, upper(u.hex), public.hex_to_lab(u.hex)
from public.edits e cross join lateral unnest(e.dominant_colours[1:5]) with ordinality u(hex, ord)
where u.hex ~* '^#[0-9a-f]{6}$';
