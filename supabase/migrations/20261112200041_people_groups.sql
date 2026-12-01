create type public.membership_status as enum ('visitor','regular','member','inactive','moved','deceased');
create type public.household_role   as enum ('head','spouse','child','parent','relative','other');
create type public.gender           as enum ('male','female','other','unspecified');
create type public.group_type       as enum ('ministry','choir','music_team','youth','children','women','men',
                                             'zone_fellowship','prayer','class','committee','other');
create type public.group_member_role as enum ('leader','assistant','member');

create table public.zones (
  id          uuid primary key default gen_random_uuid(),
  church_id   uuid not null references public.churches(id) on delete cascade,
  name        text not null,
  description text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (church_id, name)
);

create table public.households (
  id            uuid primary key default gen_random_uuid(),
  church_id     uuid not null references public.churches(id) on delete cascade,
  name          text not null,
  address_line1 text,
  address_line2 text,
  city          text,
  state         text,
  postal_code   text,
  zone_id       uuid references public.zones(id) on delete set null,
  phone         text,
  notes         text,
  archived_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index households_church_idx on public.households(church_id);
create index households_zone_idx   on public.households(zone_id);

create table public.people (
  id                    uuid primary key default gen_random_uuid(),
  church_id             uuid not null references public.churches(id) on delete cascade,
  user_id               uuid references auth.users(id) on delete set null,
  household_id          uuid references public.households(id) on delete set null,
  household_role        public.household_role,
  first_name            text not null check (length(trim(first_name)) > 0),
  last_name             text,
  preferred_name        text,
  gender                public.gender not null default 'unspecified',
  date_of_birth         date,
  marriage_anniversary  date,
  phone                 text,
  email                 text,
  membership_status     public.membership_status not null default 'visitor',
  joined_on             date,
  preferred_language    text not null default 'en' check (preferred_language in ('en','te')),
  photo_path            text,
  consent_communications boolean not null default false,
  consent_photo         boolean not null default false,
  consent_recorded_at   timestamptz,
  notes                 text,
  archived_at           timestamptz,
  created_by            uuid references auth.users(id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (church_id, user_id)
);
create index people_church_idx    on public.people(church_id) where archived_at is null;
create index people_household_idx on public.people(household_id);
create index people_user_idx      on public.people(user_id);
create index people_phone_idx     on public.people(church_id, phone);
create index people_name_idx      on public.people(church_id, lower(first_name), lower(last_name));

create table public.groups (
  id               uuid primary key default gen_random_uuid(),
  church_id        uuid not null references public.churches(id) on delete cascade,
  name             text not null,
  type             public.group_type not null default 'ministry',
  description      text,
  zone_id          uuid references public.zones(id) on delete set null,
  meeting_schedule text,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (church_id, name)
);
create index groups_church_idx on public.groups(church_id);
create index groups_zone_idx   on public.groups(zone_id);

create table public.group_members (
  group_id   uuid not null references public.groups(id) on delete cascade,
  person_id  uuid not null references public.people(id) on delete cascade,
  church_id  uuid not null references public.churches(id) on delete cascade,
  role       public.group_member_role not null default 'member',
  joined_on  date not null default current_date,
  created_at timestamptz not null default now(),
  primary key (group_id, person_id)
);
create index group_members_person_idx on public.group_members(person_id);
create index group_members_church_idx on public.group_members(church_id);

create or replace function private.check_same_church()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'group_members' then
    if not exists (select 1 from public.groups g where g.id = new.group_id and g.church_id = new.church_id)
       or not exists (select 1 from public.people p where p.id = new.person_id and p.church_id = new.church_id) then
      raise exception 'group and person must belong to the same church';
    end if;
  elsif tg_table_name = 'people' then
    if new.household_id is not null and not exists
       (select 1 from public.households h where h.id = new.household_id and h.church_id = new.church_id) then
      raise exception 'household must belong to the same church';
    end if;
  end if;
  return new;
end;
$$;
create trigger group_members_same_church before insert or update on public.group_members
  for each row execute function private.check_same_church();
create trigger people_same_church before insert or update on public.people
  for each row execute function private.check_same_church();

create or replace function private.my_person_id(p_church uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select p.id from public.people p
  where p.church_id = p_church and p.user_id = (select auth.uid()) limit 1;
$$;

create or replace function private.my_household_id(p_church uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select p.household_id from public.people p
  where p.church_id = p_church and p.user_id = (select auth.uid()) limit 1;
$$;

create or replace function private.in_group(p_group uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members gm join public.people p on p.id = gm.person_id
    where gm.group_id = p_group and p.user_id = (select auth.uid())
  );
$$;

create or replace function private.leads_group(p_group uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members gm join public.people p on p.id = gm.person_id
    where gm.group_id = p_group and gm.role in ('leader','assistant')
      and p.user_id = (select auth.uid())
  );
$$;

create or replace function private.leads_person(p_person uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members target
    join public.group_members mine on mine.group_id = target.group_id
    join public.people me on me.id = mine.person_id
    where target.person_id = p_person
      and mine.role in ('leader','assistant')
      and me.user_id = (select auth.uid())
  );
$$;

create or replace function private.guard_person_self_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if private.is_staff(old.church_id) or current_setting('app.trusted_write', true) = 'on' then
    return new;
  end if;
  if new.church_id is distinct from old.church_id
     or new.user_id is distinct from old.user_id
     or new.household_id is distinct from old.household_id
     or new.household_role is distinct from old.household_role
     or new.membership_status is distinct from old.membership_status
     or new.joined_on is distinct from old.joined_on
     or new.notes is distinct from old.notes
     or new.archived_at is distinct from old.archived_at then
    raise exception 'Only church staff can change these fields';
  end if;
  return new;
end;
$$;
create trigger people_guard_self_update before update on public.people
  for each row execute function private.guard_person_self_update();

create trigger zones_updated_at      before update on public.zones      for each row execute function private.set_updated_at();
create trigger households_updated_at before update on public.households for each row execute function private.set_updated_at();
create trigger people_updated_at     before update on public.people     for each row execute function private.set_updated_at();
create trigger groups_updated_at     before update on public.groups     for each row execute function private.set_updated_at();
create trigger people_audit     after insert or update or delete on public.people     for each row execute function private.audit();
create trigger households_audit after insert or update or delete on public.households for each row execute function private.audit();

alter table public.zones         enable row level security;
alter table public.households    enable row level security;
alter table public.people        enable row level security;
alter table public.groups        enable row level security;
alter table public.group_members enable row level security;

create policy "members read zones" on public.zones for select to authenticated using (private.is_member(church_id));
create policy "staff manage zones" on public.zones for all to authenticated
  using (private.is_staff(church_id)) with check (private.is_staff(church_id));

create policy "read households" on public.households for select to authenticated using (
  private.is_staff(church_id)
  or private.has_role(church_id, array['treasurer']::public.app_role[])
  or id = private.my_household_id(church_id)
);
create policy "staff manage households" on public.households for all to authenticated
  using (private.is_staff(church_id)) with check (private.is_staff(church_id));
create policy "members update own household" on public.households for update to authenticated
  using (id = private.my_household_id(church_id)) with check (id = private.my_household_id(church_id));

create policy "read people" on public.people for select to authenticated using (
  private.is_staff(church_id)
  or private.has_role(church_id, array['treasurer']::public.app_role[])
  or user_id = (select auth.uid())
  or (household_id is not null and household_id = private.my_household_id(church_id))
  or private.leads_person(id)
);
create policy "staff insert people" on public.people for insert to authenticated with check (private.is_staff(church_id));
create policy "staff delete people" on public.people for delete to authenticated using (private.is_staff(church_id));
create policy "staff or self update people" on public.people for update to authenticated
  using (private.is_staff(church_id) or user_id = (select auth.uid()))
  with check (private.is_staff(church_id) or user_id = (select auth.uid()));

create policy "members read groups" on public.groups for select to authenticated using (private.is_member(church_id));
create policy "staff manage groups" on public.groups for all to authenticated
  using (private.is_staff(church_id)) with check (private.is_staff(church_id));
create policy "leaders update own group" on public.groups for update to authenticated
  using (private.leads_group(id)) with check (private.leads_group(id));

create policy "read group members" on public.group_members for select to authenticated using (
  private.is_staff(church_id) or private.in_group(group_id)
);
create policy "staff or leaders add members" on public.group_members for insert to authenticated
  with check (private.is_staff(church_id) or (private.leads_group(group_id) and role <> 'leader'));
create policy "staff or leaders update members" on public.group_members for update to authenticated
  using (private.is_staff(church_id) or private.leads_group(group_id))
  with check (private.is_staff(church_id) or (private.leads_group(group_id) and role <> 'leader'));
create policy "staff or leaders remove members" on public.group_members for delete to authenticated
  using (private.is_staff(church_id) or private.leads_group(group_id));