create schema if not exists private;
grant usage on schema private to authenticated, anon;

create type public.app_role as enum (
  'super_admin','pastor','office_admin','treasurer','ministry_leader','prayer_team','media_team','member'
);

create table public.churches (
  id              uuid primary key default gen_random_uuid(),
  name            text not null check (length(trim(name)) > 0),
  slug            text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  timezone        text not null default 'Asia/Kolkata',
  default_locale  text not null default 'en' check (default_locale in ('en','te')),
  currency        text not null default 'INR',
  address         text,
  phone           text,
  email           text,
  settings        jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table public.user_roles (
  church_id   uuid not null references public.churches(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  role        public.app_role not null,
  granted_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  primary key (church_id, user_id, role)
);
create index user_roles_user_idx on public.user_roles(user_id);

create or replace function private.has_role(p_church uuid, p_roles public.app_role[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.church_id = p_church
      and ur.user_id = (select auth.uid())
      and ur.role = any(p_roles)
  );
$$;

create or replace function private.is_member(p_church uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.church_id = p_church and ur.user_id = (select auth.uid())
  );
$$;

create or replace function private.is_staff(p_church uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.has_role(p_church, array['super_admin','pastor','office_admin']::public.app_role[]);
$$;

grant execute on all functions in schema private to authenticated, anon;

create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger churches_updated_at before update on public.churches
  for each row execute function private.set_updated_at();

create table public.audit_log (
  id          bigint generated always as identity primary key,
  church_id   uuid references public.churches(id) on delete cascade,
  actor_id    uuid,
  table_name  text not null,
  record_id   text,
  action      text not null check (action in ('INSERT','UPDATE','DELETE')),
  old_data    jsonb,
  new_data    jsonb,
  created_at  timestamptz not null default now()
);
create index audit_log_church_idx on public.audit_log(church_id, created_at desc);

create or replace function private.audit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_row jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  insert into public.audit_log (church_id, actor_id, table_name, record_id, action, old_data, new_data)
  values (
    (v_row->>'church_id')::uuid,
    (select auth.uid()),
    tg_table_name,
    coalesce(v_row->>'id', v_row->>'user_id'),
    tg_op,
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end
  );
  return null;
end;
$$;

create trigger user_roles_audit after insert or update or delete on public.user_roles
  for each row execute function private.audit();

create or replace function private.keep_one_super_admin()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'super_admin'
     and exists (select 1 from public.churches c where c.id = old.church_id)
     and not exists (
       select 1 from public.user_roles ur
       where ur.church_id = old.church_id and ur.role = 'super_admin'
         and ur.user_id <> old.user_id
     ) then
    raise exception 'A church must keep at least one super admin';
  end if;
  return old;
end;
$$;

create trigger user_roles_keep_super_admin before delete on public.user_roles
  for each row execute function private.keep_one_super_admin();

alter table public.churches  enable row level security;
alter table public.user_roles enable row level security;
alter table public.audit_log  enable row level security;

create policy "members read their church" on public.churches
  for select to authenticated using (private.is_member(id));
create policy "super admin updates church" on public.churches
  for update to authenticated
  using (private.has_role(id, array['super_admin']::public.app_role[]))
  with check (private.has_role(id, array['super_admin']::public.app_role[]));

create policy "read own roles or admin reads all" on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_staff(church_id));
create policy "super admin grants roles" on public.user_roles
  for insert to authenticated
  with check (private.has_role(church_id, array['super_admin']::public.app_role[]));
create policy "super admin revokes roles" on public.user_roles
  for delete to authenticated
  using (private.has_role(church_id, array['super_admin']::public.app_role[]));

create policy "super admin reads audit log" on public.audit_log
  for select to authenticated
  using (private.has_role(church_id, array['super_admin']::public.app_role[]));