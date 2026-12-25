-- Phase 1: accounts, profiles and onboarding answers.
-- See docs/SCHEMA.md §1. Handles are stored lower-case without the '@'.

-- ---------------------------------------------------------------------------
-- Types and lookups
-- ---------------------------------------------------------------------------
create type public.user_role as enum (
  'video_editor', 'motion_designer', 'colorist', 'director', 'creative_director', 'producer', 'other'
);

-- The 12 onboarding topics ("What do you want more of?").
create table public.topics (
  slug  text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  label text not null,
  sort  smallint not null unique
);

insert into public.topics (slug, label, sort) values
  ('transitions',       'Transitions',       1),
  ('speed-ramps',       'Speed ramps',       2),
  ('kinetic-type',      'Kinetic type',      3),
  ('color-grading',     'Color grading',     4),
  ('music-videos',      'Music videos',      5),
  ('short-form',        'Short-form',        6),
  ('documentary',       'Documentary',       7),
  ('motion-graphics',   'Motion graphics',   8),
  ('3d-cgi',            '3D & CGI',          9),
  ('glitch-datamosh',   'Glitch & datamosh', 10),
  ('title-sequences',   'Title sequences',   11),
  ('film-looks',        'Film looks',        12);

-- ---------------------------------------------------------------------------
-- Handles
-- ---------------------------------------------------------------------------
-- Words that can't be handles because they are, or may become, app paths or roles.
create function public.is_reserved_handle(h text) returns boolean
language sql immutable set search_path = '' as $$
  select lower(h) = any (array[
    'admin', 'administrator', 'api', 'app', 'auth', 'e', 'edit', 'edits', 'explore', 'galaxy',
    'help', 'login', 'logout', 'me', 'mod', 'moderator', 'new', 'null', 'profile', 'root',
    'saved', 'settings', 'signin', 'signout', 'signup', 'support', 'undefined', 'uvusta'
  ])
$$;

-- 2–30 characters: a–z, 0–9, '.' and '_', starting and ending with a letter or digit,
-- no '..'. Mirrors lib/profile/handle.ts.
create function public.is_valid_handle(h text) returns boolean
language sql immutable set search_path = '' as $$
  select h is not null
     and h ~ '^[a-z0-9][a-z0-9._]{0,28}[a-z0-9]$'
     and position('..' in h) = 0
     and not public.is_reserved_handle(h)
$$;

-- Turns a display name or email local part into a handle-shaped string (may be short):
-- folds common accents ('Zoë Müller' → 'zoe.muller'), separators become '.'.
-- Mirrors suggestHandle() in lib/profile/handle.ts.
create function public.handle_base(src text) returns text
language sql immutable set search_path = '' as $$
  select trim(both '._' from left(
    trim(both '._' from regexp_replace(
      regexp_replace(
        translate(lower(coalesce(src, '')),
          'àáâãäåāăąçćčďđèéêëēėęěìíîïīįıłñńňòóôõöøōőœřśšşťùúûüūůűųýÿžźżß',
          'aaaaaaaaacccddeeeeeeeeiiiiiiilnnnooooooooorssstuuuuuuuuyyzzzs'),
        '[^a-z0-9._]+', '.', 'g'),
      '[._]{2,}', '.', 'g')),
    24))
$$;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  handle           text not null unique check (public.is_valid_handle(handle)),
  display_name     text not null check (char_length(display_name) between 1 and 40),
  avatar_url       text,      -- from the Google account at sign-up
  avatar_path      text,      -- an uploaded replacement in storage: avatars/{id}/…
  role             public.user_role,
  studio           text check (char_length(studio) <= 60),
  theme            text not null default 'dark' check (theme in ('dark', 'light', 'system')),
  page_transitions boolean not null default true,
  onboarded_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table public.topic_picks (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  topic_slug text not null references public.topics (slug) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, topic_slug)
);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Profile on sign-up: name and photo from the Google account, a unique handle.
-- ---------------------------------------------------------------------------
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  name text := nullif(trim(coalesce(meta ->> 'full_name', meta ->> 'name', '')), '');
  photo text := nullif(coalesce(meta ->> 'avatar_url', meta ->> 'picture', ''), '');
  base text;
  candidate text;
  tries int := 0;
begin
  if name is null then
    name := coalesce(nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'New editor');
  end if;
  name := left(name, 40);

  base := public.handle_base(name);
  if char_length(base) < 2 or public.is_reserved_handle(base) then
    base := public.handle_base(split_part(coalesce(new.email, ''), '@', 1));
  end if;
  if char_length(base) < 2 or public.is_reserved_handle(base) then
    base := 'editor';
  end if;

  candidate := base;
  while exists (select 1 from public.profiles where handle = candidate) or not public.is_valid_handle(candidate) loop
    tries := tries + 1;
    candidate := base || '.' || (floor(random() * 9000) + 1000)::int;
    if tries > 50 then
      candidate := 'editor.' || replace(gen_random_uuid()::text, '-', '');
      candidate := left(candidate, 30);
      exit;
    end if;
  end loop;

  insert into public.profiles (id, handle, display_name, avatar_url)
  values (new.id, candidate, name, photo);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row-level security and column privileges
-- ---------------------------------------------------------------------------
alter table public.topics      enable row level security;
alter table public.profiles    enable row level security;
alter table public.topic_picks enable row level security;

-- Topics: readable by everyone, written only by migrations.
revoke all on public.topics from anon, authenticated;
grant select on public.topics to anon, authenticated;
create policy "topics are public" on public.topics for select using (true);

-- Profiles: anyone can read the public columns; settings and onboarding state are
-- private (read them with get_my_profile()). Users update only their own row, and only
-- these columns. Handles change through complete_onboarding() so they're validated.
revoke all on public.profiles from anon, authenticated;
grant select (id, handle, display_name, avatar_url, avatar_path, role, studio, created_at)
  on public.profiles to anon, authenticated;
grant update (display_name, role, studio, theme, page_transitions)
  on public.profiles to authenticated;

create policy "profiles are public" on public.profiles
  for select using (true);
create policy "users update their own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Topic picks: private to their owner.
revoke all on public.topic_picks from anon, authenticated;
grant select, insert, delete on public.topic_picks to authenticated;

create policy "users read their own picks" on public.topic_picks
  for select to authenticated using (user_id = (select auth.uid()));
create policy "users add their own picks" on public.topic_picks
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "users remove their own picks" on public.topic_picks
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------
-- The signed-in user's whole profile, including private settings and topic picks.
create function public.get_my_profile() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id,
    'handle', p.handle,
    'display_name', p.display_name,
    'avatar_url', p.avatar_url,
    'avatar_path', p.avatar_path,
    'role', p.role,
    'studio', p.studio,
    'theme', p.theme,
    'page_transitions', p.page_transitions,
    'onboarded_at', p.onboarded_at,
    'topics', coalesce((
      select jsonb_agg(t.topic_slug order by tp.sort)
      from public.topic_picks t join public.topics tp on tp.slug = t.topic_slug
      where t.user_id = p.id), '[]'::jsonb)
  )
  from public.profiles p
  where p.id = (select auth.uid())
$$;

-- Is this handle free for the signed-in user? (Their own current handle counts as free.)
create function public.handle_available(p_handle text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_valid_handle(lower(p_handle))
     and not exists (
       select 1 from public.profiles
       where handle = lower(p_handle) and id <> (select auth.uid())
     )
$$;

-- Saves the onboarding answers in one transaction. Raises:
--   28000 not_authenticated · 22023 invalid_handle / invalid_name / too_few_topics
--   23505 (unique_violation) when the handle is taken
create function public.complete_onboarding(
  p_display_name text,
  p_handle       text,
  p_role         public.user_role,
  p_studio       text,
  p_topics       text[]
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  h text := lower(trim(p_handle));
  n text := trim(p_display_name);
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if n is null or char_length(n) not between 1 and 40 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;
  if not public.is_valid_handle(h) then
    raise exception 'invalid_handle' using errcode = '22023';
  end if;
  if coalesce(cardinality(p_topics), 0) < 3 then
    raise exception 'too_few_topics' using errcode = '22023';
  end if;

  update public.profiles set
    display_name = n,
    handle = h,
    role = p_role,
    studio = nullif(left(trim(coalesce(p_studio, '')), 60), ''),
    onboarded_at = coalesce(onboarded_at, now())
  where id = uid;

  delete from public.topic_picks where user_id = uid;
  insert into public.topic_picks (user_id, topic_slug)
  select uid, t from (select distinct unnest(p_topics) as t) s;

  return public.get_my_profile();
end $$;

-- Functions are executable by PUBLIC by default; open only what the app calls.
revoke execute on function public.get_my_profile() from public, anon;
revoke execute on function public.handle_available(text) from public, anon;
revoke execute on function public.complete_onboarding(text, text, public.user_role, text, text[]) from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.get_my_profile() to authenticated;
grant execute on function public.handle_available(text) to authenticated;
grant execute on function public.complete_onboarding(text, text, public.user_role, text, text[]) to authenticated;
