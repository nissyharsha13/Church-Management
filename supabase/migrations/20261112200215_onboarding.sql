create or replace function public.create_church(p_name text, p_slug text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid    uuid := (select auth.uid());
  v_church uuid;
begin
  if v_uid is null then raise exception 'Sign in first'; end if;
  if exists (select 1 from public.user_roles where user_id = v_uid and role = 'super_admin') then
    raise exception 'You already administer a church';
  end if;

  insert into public.churches (name, slug) values (trim(p_name), lower(trim(p_slug)))
  returning id into v_church;

  insert into public.user_roles (church_id, user_id, role, granted_by)
  values (v_church, v_uid, 'super_admin', v_uid), (v_church, v_uid, 'member', v_uid);

  insert into public.event_types (church_id, key, name_en, name_te, color, uses_host_household, uses_registration, sort_order) values
    (v_church, 'sunday_service', 'Sunday Service', 'ఆదివారం ఆరాధన', '#4f46e5', false, false, 1),
    (v_church, 'cottage_prayer', 'Cottage Prayer', 'కాటేజ్ ప్రార్థన', '#059669', true,  false, 2),
    (v_church, 'house_prayer',   'House Prayer',   'గృహ ప్రార్థన',   '#0d9488', true,  false, 3),
    (v_church, 'gathering',      'Gathering',      'కూడిక',          '#d97706', false, false, 4),
    (v_church, 'retreat',        'Retreat',        'రిట్రీట్',        '#dc2626', false, true,  5),
    (v_church, 'meeting',        'Meeting',        'సమావేశం',        '#64748b', false, false, 6);

  insert into public.funds (church_id, name_en, name_te, sort_order) values
    (v_church, 'Tithes',        'దశమ భాగం',  1),
    (v_church, 'Offerings',     'కానుకలు',   2),
    (v_church, 'Building Fund', 'భవన నిధి',  3),
    (v_church, 'Missions',      'మిషన్లు',   4);

  insert into public.people (church_id, user_id, first_name, email, membership_status, created_by)
  select v_church, v_uid,
         coalesce(nullif(u.raw_user_meta_data->>'full_name', ''), split_part(coalesce(u.email, 'Admin'), '@', 1)),
         u.email, 'member', v_uid
  from auth.users u where u.id = v_uid;

  return v_church;
end;
$$;
revoke execute on function public.create_church(text, text) from anon, public;
grant execute on function public.create_church(text, text) to authenticated;

create table public.invitations (
  id          uuid primary key default gen_random_uuid(),
  church_id   uuid not null references public.churches(id) on delete cascade,
  person_id   uuid references public.people(id) on delete cascade,
  email       text,
  phone       text,
  roles       public.app_role[] not null default array['member']::public.app_role[],
  token       text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  invited_by  uuid references auth.users(id) on delete set null,
  expires_at  timestamptz not null default now() + interval '14 days',
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  check (email is not null or phone is not null)
);
create index invitations_church_idx on public.invitations(church_id);
create index invitations_person_idx on public.invitations(person_id);

alter table public.invitations enable row level security;
create policy "staff manage invitations" on public.invitations for all to authenticated
  using (private.is_staff(church_id)) with check (
    private.is_staff(church_id)
    and (roles <@ array['member','ministry_leader','prayer_team','media_team']::public.app_role[]
         or private.has_role(church_id, array['super_admin']::public.app_role[]))
  );

create or replace function public.accept_invitation(p_token text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_inv public.invitations;
  v_person uuid;
  v_email text;
  v_phone text;
  r public.app_role;
begin
  if v_uid is null then raise exception 'Sign in first'; end if;
  select * into v_inv from public.invitations where token = p_token for update;
  if not found or v_inv.accepted_at is not null or v_inv.expires_at < now() then
    raise exception 'Invitation is invalid or expired';
  end if;

  select lower(u.email), u.phone into v_email, v_phone from auth.users u where u.id = v_uid;
  if not ((v_inv.email is not null and lower(v_inv.email) = v_email)
          or (v_inv.phone is not null and regexp_replace(v_inv.phone, '\D', '', 'g') = regexp_replace(coalesce(v_phone,''), '\D', '', 'g'))) then
    raise exception 'This invitation was sent to a different email or phone';
  end if;

  if exists (select 1 from public.people where church_id = v_inv.church_id and user_id = v_uid) then
    select id into v_person from public.people where church_id = v_inv.church_id and user_id = v_uid;
  elsif v_inv.person_id is not null then
    perform set_config('app.trusted_write', 'on', true);
    update public.people set user_id = v_uid
    where id = v_inv.person_id and church_id = v_inv.church_id and user_id is null
    returning id into v_person;
    if v_person is null then raise exception 'That member record is already linked to another account'; end if;
    perform set_config('app.trusted_write', 'off', true);
  else
    insert into public.people (church_id, user_id, first_name, email, phone, membership_status, created_by)
    values (v_inv.church_id, v_uid, coalesce(split_part(v_email, '@', 1), 'Member'), v_email, v_phone, 'regular', v_uid)
    returning id into v_person;
  end if;

  foreach r in array (v_inv.roles || array['member']::public.app_role[]) loop
    insert into public.user_roles (church_id, user_id, role, granted_by)
    values (v_inv.church_id, v_uid, r, v_inv.invited_by)
    on conflict do nothing;
  end loop;

  update public.invitations set accepted_at = now(), accepted_by = v_uid where id = v_inv.id;
  return v_inv.church_id;
end;
$$;
revoke execute on function public.accept_invitation(text) from anon, public;
grant execute on function public.accept_invitation(text) to authenticated;