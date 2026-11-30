-- Member profiles (D-023): name, display name, photo, mobile — on the church's existing `people` row.
-- Email and (later) mobile verification live in Supabase Auth; `people` mirrors them for the directory.

-- Do two people share a church? (who may see each other's photo)
create or replace function private.shares_church(p_other text) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (
    select 1 from public.user_roles a join public.user_roles b on a.church_id = b.church_id
    where a.user_id = (select auth.uid()) and b.user_id::text = p_other
  );
$$;

-- Create or update my own `people` row in a church I belong to (members who joined by invitation have none yet,
-- and only staff may insert people directly).
create or replace function public.save_my_profile(p_church uuid, p_first text, p_last text, p_display text, p_phone text, p_photo text)
returns void language plpgsql security definer set search_path to '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
begin
  if v_uid is null or not private.is_member(p_church) then raise exception 'not allowed' using errcode = '42501'; end if;
  if coalesce(btrim(p_first), '') = '' then raise exception 'first name is required' using errcode = '22023'; end if;
  if p_photo is not null and p_photo <> '' and split_part(p_photo, '/', 1) <> v_uid::text then raise exception 'photo must be your own' using errcode = '42501'; end if;
  select email into v_email from auth.users where id = v_uid;
  update public.people set
      first_name = btrim(p_first), last_name = nullif(btrim(p_last), ''), preferred_name = nullif(btrim(p_display), ''),
      phone = nullif(btrim(p_phone), ''), photo_path = nullif(p_photo, ''), email = v_email, updated_at = now()
    where church_id = p_church and user_id = v_uid;
  if not found then
    insert into public.people (church_id, user_id, first_name, last_name, preferred_name, phone, email, photo_path, created_by)
    values (p_church, v_uid, btrim(p_first), nullif(btrim(p_last), ''), nullif(btrim(p_display), ''), nullif(btrim(p_phone), ''), v_email, nullif(p_photo, ''), v_uid);
  end if;
end $$;
revoke all on function public.save_my_profile(uuid, text, text, text, text, text) from public, anon;
grant execute on function public.save_my_profile(uuid, text, text, text, text, text) to authenticated;

-- The church team as each member may see it: everyone sees names + photos; email and mobile only for Admins (and yourself).
create or replace function public.team_profiles(p_church uuid)
returns table (user_id uuid, first_name text, last_name text, display_name text, photo_path text, email text, phone text)
language sql stable security definer set search_path to '' as $$
  with me as (select private.has_role(p_church, array['super_admin']::public.app_role[]) as admin)
  select m.user_id, p.first_name, p.last_name, p.preferred_name, p.photo_path,
         case when me.admin or m.user_id = (select auth.uid()) then coalesce(p.email, u.email) end,
         case when me.admin or m.user_id = (select auth.uid()) then p.phone end
  from (select distinct r.user_id from public.user_roles r where r.church_id = p_church) m
  cross join me
  left join public.people p on p.church_id = p_church and p.user_id = m.user_id and p.archived_at is null
  left join auth.users u on u.id = m.user_id
  where private.is_member(p_church);
$$;
revoke all on function public.team_profiles(uuid) from public, anon;
grant execute on function public.team_profiles(uuid) to authenticated;

-- Profile photos: private bucket, one folder per person (<user_id>/...). You manage your own; teammates can view.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy "own avatar insert" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own avatar update" on storage.objects for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own avatar delete" on storage.objects for delete to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "team sees avatars" on storage.objects for select to authenticated using (
  bucket_id = 'avatars' and ((storage.foldername(name))[1] = (select auth.uid())::text or private.shares_church((storage.foldername(name))[1]))
);
