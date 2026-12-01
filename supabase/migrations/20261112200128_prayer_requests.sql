create type public.prayer_visibility as enum ('public','prayer_team','pastoral');
create type public.prayer_status     as enum ('open','praying','answered','closed');
create type public.prayer_category   as enum ('health','family','work','finance','spiritual',
                                              'thanksgiving','bereavement','travel','other');

create table public.prayer_requests (
  id                  uuid primary key default gen_random_uuid(),
  church_id           uuid not null references public.churches(id) on delete cascade,
  requester_person_id uuid references public.people(id) on delete set null,
  submitted_by        uuid references auth.users(id) on delete set null,
  requester_name      text,
  requester_contact   text,
  is_anonymous        boolean not null default false,
  category            public.prayer_category not null default 'other',
  title               text not null check (length(trim(title)) > 0),
  body                text not null,
  visibility          public.prayer_visibility not null default 'prayer_team',
  status              public.prayer_status not null default 'open',
  assigned_to         uuid references auth.users(id) on delete set null,
  praise_report       text,
  answered_at         timestamptz,
  expires_on          date,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index prayer_requests_church_idx on public.prayer_requests(church_id, status, created_at desc);
create index prayer_requests_requester_idx on public.prayer_requests(requester_person_id);
create index prayer_requests_submitted_by_idx on public.prayer_requests(submitted_by);
create index prayer_requests_assigned_idx on public.prayer_requests(assigned_to);

create table public.prayer_request_updates (
  id          uuid primary key default gen_random_uuid(),
  church_id   uuid not null references public.churches(id) on delete cascade,
  request_id  uuid not null references public.prayer_requests(id) on delete cascade,
  author_id   uuid references auth.users(id) on delete set null,
  body        text not null,
  is_internal boolean not null default false,
  created_at  timestamptz not null default now()
);
create index prayer_request_updates_request_idx on public.prayer_request_updates(request_id);

create table public.prayer_commitments (
  request_id uuid not null references public.prayer_requests(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  church_id  uuid not null references public.churches(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (request_id, user_id)
);

create trigger prayer_requests_updated_at before update on public.prayer_requests
  for each row execute function private.set_updated_at();
create trigger prayer_requests_audit after update or delete on public.prayer_requests
  for each row execute function private.audit();

create or replace function private.can_handle_prayer(p_church uuid, p_vis public.prayer_visibility)
returns boolean language sql stable security definer set search_path = '' as $$
  select case p_vis
    when 'pastoral' then private.has_role(p_church, array['super_admin','pastor']::public.app_role[])
    else private.has_role(p_church, array['super_admin','pastor','prayer_team']::public.app_role[])
  end;
$$;

create or replace function private.is_own_prayer(p_request uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.prayer_requests r
    where r.id = p_request and (
      r.submitted_by = (select auth.uid())
      or r.requester_person_id = private.my_person_id(r.church_id))
  );
$$;

alter table public.prayer_requests        enable row level security;
alter table public.prayer_request_updates enable row level security;
alter table public.prayer_commitments     enable row level security;

create policy "handlers and owners read requests" on public.prayer_requests for select to authenticated using (
  private.can_handle_prayer(church_id, visibility)
  or submitted_by = (select auth.uid())
  or requester_person_id = private.my_person_id(church_id)
);
create policy "members submit requests" on public.prayer_requests for insert to authenticated with check (
  private.is_member(church_id)
  and submitted_by = (select auth.uid())
  and (requester_person_id is null
       or requester_person_id = private.my_person_id(church_id)
       or private.is_staff(church_id))
);
create policy "handlers and owners update requests" on public.prayer_requests for update to authenticated
  using (private.can_handle_prayer(church_id, visibility) or submitted_by = (select auth.uid()))
  with check (private.can_handle_prayer(church_id, visibility) or submitted_by = (select auth.uid()));
create policy "owners or pastor delete requests" on public.prayer_requests for delete to authenticated using (
  submitted_by = (select auth.uid())
  or private.has_role(church_id, array['super_admin','pastor']::public.app_role[])
);

create policy "read updates" on public.prayer_request_updates for select to authenticated using (
  exists (select 1 from public.prayer_requests r where r.id = request_id
          and private.can_handle_prayer(r.church_id, r.visibility))
  or (not is_internal and private.is_own_prayer(request_id))
);
create policy "handlers and owners post updates" on public.prayer_request_updates for insert to authenticated with check (
  author_id = (select auth.uid()) and (
    exists (select 1 from public.prayer_requests r where r.id = request_id
            and private.can_handle_prayer(r.church_id, r.visibility))
    or (not is_internal and private.is_own_prayer(request_id)))
);

create policy "read own commitments" on public.prayer_commitments for select to authenticated
  using (user_id = (select auth.uid()));
create policy "members commit to pray" on public.prayer_commitments for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_member(church_id));
create policy "members withdraw commitment" on public.prayer_commitments for delete to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.get_prayer_wall(p_church uuid, p_limit int default 50, p_offset int default 0)
returns table (
  id uuid, title text, body text, category public.prayer_category, status public.prayer_status,
  requester_display text, praise_report text, created_at timestamptz, answered_at timestamptz,
  prayed_count bigint, i_prayed boolean
)
language sql stable security definer set search_path = '' as $$
  select r.id, r.title, r.body, r.category, r.status,
         case when r.is_anonymous then null
              else coalesce(nullif(trim(coalesce(p.preferred_name, p.first_name) || ' ' || coalesce(p.last_name,'')), ''),
                            r.requester_name) end,
         r.praise_report, r.created_at, r.answered_at,
         (select count(*) from public.prayer_commitments c where c.request_id = r.id),
         exists (select 1 from public.prayer_commitments c where c.request_id = r.id and c.user_id = (select auth.uid()))
  from public.prayer_requests r
  left join public.people p on p.id = r.requester_person_id
  where r.church_id = p_church
    and private.is_member(p_church)
    and r.visibility = 'public'
    and r.status in ('open','praying','answered')
    and (r.expires_on is null or r.expires_on >= current_date)
  order by r.created_at desc
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
$$;
revoke execute on function public.get_prayer_wall(uuid, int, int) from anon, public;
grant execute on function public.get_prayer_wall(uuid, int, int) to authenticated;