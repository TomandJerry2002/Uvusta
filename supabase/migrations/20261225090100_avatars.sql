-- Phase 1: uploaded profile photos.
-- Public bucket; each user writes only inside avatars/{their user id}/.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "avatar images are public" on storage.objects
  for select using (bucket_id = 'avatars');

create policy "users upload their own avatar" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "users replace their own avatar" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "users delete their own avatar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Points the profile at an uploaded photo (or back to the Google one with null).
-- Only paths inside the caller's own folder that exist in the bucket are accepted.
-- Returns the previous path so the client can remove the old file.
create function public.set_avatar_path(p_path text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  old text;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_path is not null then
    if (storage.foldername(p_path))[1] is distinct from uid::text
       or not exists (select 1 from storage.objects where bucket_id = 'avatars' and name = p_path) then
      raise exception 'invalid_avatar_path' using errcode = '22023';
    end if;
  end if;
  select avatar_path into old from public.profiles where id = uid;
  update public.profiles set avatar_path = p_path where id = uid;
  return old;
end $$;

revoke execute on function public.set_avatar_path(text) from public, anon;
grant execute on function public.set_avatar_path(text) to authenticated;
