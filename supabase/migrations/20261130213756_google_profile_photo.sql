-- Google profile picture as the default photo (D-023): taken from the Google sign-in identity
-- (filled by Supabase from Google, not editable by the member), used when no photo was uploaded.
drop function if exists public.team_profiles(uuid);
create function public.team_profiles(p_church uuid)
returns table (user_id uuid, first_name text, last_name text, display_name text, photo_path text, google_photo text, email text, phone text)
language sql stable security definer set search_path to '' as $$
  with me as (select private.has_role(p_church, array['super_admin']::public.app_role[]) as admin)
  select m.user_id, p.first_name, p.last_name, p.preferred_name, p.photo_path,
         (select coalesce(i.identity_data->>'avatar_url', i.identity_data->>'picture') from auth.identities i
           where i.user_id = m.user_id and i.provider = 'google' order by i.last_sign_in_at desc nulls last limit 1),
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
