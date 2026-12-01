create type public.event_visibility    as enum ('public','members','group','private');
create type public.event_status        as enum ('scheduled','cancelled','completed');
create type public.registration_status as enum ('registered','waitlisted','cancelled','attended');

create table public.event_types (
  id          uuid primary key default gen_random_uuid(),
  church_id   uuid not null references public.churches(id) on delete cascade,
  key         text not null check (key ~ '^[a-z0-9_]{2,40}$'),
  name_en     text not null,
  name_te     text,
  color       text not null default '#6366f1',
  uses_host_household  boolean not null default false,
  uses_registration    boolean not null default false,
  is_active   boolean not null default true,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  unique (church_id, key)
);

create table public.events (
  id                  uuid primary key default gen_random_uuid(),
  church_id           uuid not null references public.churches(id) on delete cascade,
  event_type_id       uuid not null references public.event_types(id) on delete restrict,
  title               text not null,
  description         text,
  starts_at           timestamptz not null,
  ends_at             timestamptz,
  all_day             boolean not null default false,
  location            text,
  host_household_id   uuid references public.households(id) on delete set null,
  group_id            uuid references public.groups(id) on delete set null,
  zone_id             uuid references public.zones(id) on delete set null,
  visibility          public.event_visibility not null default 'members',
  status              public.event_status not null default 'scheduled',
  recurrence_rule     text,
  recurrence_until    date,
  parent_event_id     uuid references public.events(id) on delete cascade,
  occurrence_date     date,
  registration_open   boolean not null default false,
  capacity            int check (capacity is null or capacity > 0),
  fee_amount          numeric(12,2) check (fee_amount is null or fee_amount >= 0),
  created_by          uuid references auth.users(id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);
create index events_church_time_idx on public.events(church_id, starts_at);
create index events_group_idx       on public.events(group_id);
create index events_zone_idx        on public.events(zone_id);
create index events_type_idx        on public.events(event_type_id);
create index events_host_idx        on public.events(host_household_id);
create index events_parent_idx      on public.events(parent_event_id);

create table public.event_registrations (
  id          uuid primary key default gen_random_uuid(),
  church_id   uuid not null references public.churches(id) on delete cascade,
  event_id    uuid not null references public.events(id) on delete cascade,
  person_id   uuid not null references public.people(id) on delete cascade,
  status      public.registration_status not null default 'registered',
  notes       text,
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (event_id, person_id)
);
create index event_registrations_person_idx on public.event_registrations(person_id);

create table public.attendance (
  id             uuid primary key default gen_random_uuid(),
  church_id      uuid not null references public.churches(id) on delete cascade,
  event_id       uuid not null references public.events(id) on delete cascade,
  occurrence_date date not null,
  person_id      uuid not null references public.people(id) on delete cascade,
  checked_in_at  timestamptz not null default now(),
  checked_in_by  uuid references auth.users(id) on delete set null,
  unique (event_id, occurrence_date, person_id)
);
create index attendance_person_idx on public.attendance(person_id);
create index attendance_church_idx on public.attendance(church_id, occurrence_date);

create table public.attendance_counts (
  id              uuid primary key default gen_random_uuid(),
  church_id       uuid not null references public.churches(id) on delete cascade,
  event_id        uuid not null references public.events(id) on delete cascade,
  occurrence_date date not null,
  adults          int not null default 0 check (adults >= 0),
  children        int not null default 0 check (children >= 0),
  visitors        int not null default 0 check (visitors >= 0),
  recorded_by     uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  unique (event_id, occurrence_date)
);

create trigger events_updated_at before update on public.events
  for each row execute function private.set_updated_at();
create trigger event_registrations_updated_at before update on public.event_registrations
  for each row execute function private.set_updated_at();

create or replace function private.can_manage_event(p_event uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.events e
    where e.id = p_event
      and (private.is_staff(e.church_id) or (e.group_id is not null and private.leads_group(e.group_id)))
  );
$$;

create or replace function private.can_see_event(p_event uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.events e
    where e.id = p_event and (
      e.visibility = 'public'
      or (e.visibility = 'members' and private.is_member(e.church_id))
      or (e.visibility = 'group' and (private.is_staff(e.church_id) or (e.group_id is not null and private.in_group(e.group_id))))
      or private.is_staff(e.church_id)
      or (e.group_id is not null and private.leads_group(e.group_id))
    )
  );
$$;

alter table public.event_types         enable row level security;
alter table public.events              enable row level security;
alter table public.event_registrations enable row level security;
alter table public.attendance          enable row level security;
alter table public.attendance_counts   enable row level security;

create policy "anyone reads active event types" on public.event_types for select to anon, authenticated
  using (is_active or private.is_member(church_id));
create policy "staff manage event types" on public.event_types for all to authenticated
  using (private.is_staff(church_id)) with check (private.is_staff(church_id));

create policy "read visible events" on public.events for select to anon, authenticated
  using (
    visibility = 'public'
    or (visibility = 'members' and private.is_member(church_id))
    or (visibility = 'group' and group_id is not null and private.in_group(group_id))
    or private.is_staff(church_id)
    or (group_id is not null and private.leads_group(group_id))
  );
create policy "staff or group leaders create events" on public.events for insert to authenticated
  with check (private.is_staff(church_id) or (group_id is not null and private.leads_group(group_id)));
create policy "staff or group leaders update events" on public.events for update to authenticated
  using (private.is_staff(church_id) or (group_id is not null and private.leads_group(group_id)))
  with check (private.is_staff(church_id) or (group_id is not null and private.leads_group(group_id)));
create policy "staff delete events" on public.events for delete to authenticated
  using (private.is_staff(church_id));

create policy "read registrations" on public.event_registrations for select to authenticated using (
  private.can_manage_event(event_id)
  or person_id = private.my_person_id(church_id)
  or exists (select 1 from public.people p where p.id = person_id
             and p.household_id is not null and p.household_id = private.my_household_id(church_id))
);
create policy "register self or household" on public.event_registrations for insert to authenticated with check (
  private.can_manage_event(event_id)
  or (private.can_see_event(event_id) and (
        person_id = private.my_person_id(church_id)
        or exists (select 1 from public.people p where p.id = person_id
                   and p.household_id is not null and p.household_id = private.my_household_id(church_id))))
);
create policy "update registrations" on public.event_registrations for update to authenticated
  using (private.can_manage_event(event_id) or person_id = private.my_person_id(church_id))
  with check (private.can_manage_event(event_id) or person_id = private.my_person_id(church_id));
create policy "managers delete registrations" on public.event_registrations for delete to authenticated
  using (private.can_manage_event(event_id));

create policy "read attendance" on public.attendance for select to authenticated using (
  private.can_manage_event(event_id) or person_id = private.my_person_id(church_id)
);
create policy "managers record attendance" on public.attendance for insert to authenticated
  with check (private.can_manage_event(event_id));
create policy "managers delete attendance" on public.attendance for delete to authenticated
  using (private.can_manage_event(event_id));

create policy "read headcounts" on public.attendance_counts for select to authenticated
  using (private.is_member(church_id));
create policy "managers record headcounts" on public.attendance_counts for all to authenticated
  using (private.can_manage_event(event_id)) with check (private.can_manage_event(event_id));