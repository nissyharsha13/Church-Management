-- Sermon module (D-021). Additive: builds on churches / user_roles / private.has_role.
-- Role mapping: Admin = super_admin · Planner/Editor = pastor, office_admin · Operator = media_team · Viewer = any member.

create or replace function private.can_edit_sermons(p_church uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select private.has_role(p_church, array['super_admin','pastor','office_admin']::public.app_role[]);
$$;

create or replace function private.can_run_live(p_church uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select private.has_role(p_church, array['super_admin','pastor','office_admin','media_team']::public.app_role[]);
$$;

create or replace function private.sermon_row_touch() returns trigger
language plpgsql set search_path to '' as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end;
$$;

-- Records are documents (the app's own JSON model), synced from an offline-first local store.
-- ids are client-generated so a laptop can create sermons without internet.
create table public.sermons (
  id text primary key,
  church_id uuid not null references public.churches(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  deleted_at timestamptz
);
create table public.sermon_media (
  id text primary key,
  church_id uuid not null references public.churches(id) on delete cascade,
  data jsonb not null,
  -- uploaded file in storage bucket "sermon-media" (<church_id>/<file id>), null for YouTube links
  file_path text,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  deleted_at timestamptz
);
create table public.notices (
  id text primary key,
  church_id uuid not null references public.churches(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  deleted_at timestamptz
);
create table public.sermon_sessions (
  id text primary key,
  church_id uuid not null references public.churches(id) on delete cascade,
  sermon_id text,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  deleted_at timestamptz
);
-- Screen branding, payment details, defaults for the sermon module (one row per church).
create table public.sermon_settings (
  church_id uuid primary key references public.churches(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

create index sermons_church_updated on public.sermons (church_id, updated_at);
create index sermon_media_church_updated on public.sermon_media (church_id, updated_at);
create index notices_church_updated on public.notices (church_id, updated_at);
create index sermon_sessions_church_updated on public.sermon_sessions (church_id, updated_at);

create trigger sermons_touch before insert or update on public.sermons for each row execute function private.sermon_row_touch();
create trigger sermon_media_touch before insert or update on public.sermon_media for each row execute function private.sermon_row_touch();
create trigger notices_touch before insert or update on public.notices for each row execute function private.sermon_row_touch();
create trigger sermon_sessions_touch before insert or update on public.sermon_sessions for each row execute function private.sermon_row_touch();
create trigger sermon_settings_touch before insert or update on public.sermon_settings for each row execute function private.sermon_row_touch();

alter table public.sermons enable row level security;
alter table public.sermon_media enable row level security;
alter table public.notices enable row level security;
alter table public.sermon_sessions enable row level security;
alter table public.sermon_settings enable row level security;

-- Every member of the church can read; editors write content; operators also write live sessions; admin writes settings.
create policy "members read sermons" on public.sermons for select to authenticated using (private.is_member(church_id));
create policy "editors write sermons" on public.sermons for insert to authenticated with check (private.can_edit_sermons(church_id));
create policy "editors update sermons" on public.sermons for update to authenticated using (private.can_edit_sermons(church_id)) with check (private.can_edit_sermons(church_id));
create policy "editors delete sermons" on public.sermons for delete to authenticated using (private.can_edit_sermons(church_id));

create policy "members read media" on public.sermon_media for select to authenticated using (private.is_member(church_id));
create policy "editors write media" on public.sermon_media for insert to authenticated with check (private.can_edit_sermons(church_id));
create policy "editors update media" on public.sermon_media for update to authenticated using (private.can_edit_sermons(church_id)) with check (private.can_edit_sermons(church_id));
create policy "editors delete media" on public.sermon_media for delete to authenticated using (private.can_edit_sermons(church_id));

create policy "members read notices" on public.notices for select to authenticated using (private.is_member(church_id));
create policy "editors write notices" on public.notices for insert to authenticated with check (private.can_edit_sermons(church_id));
create policy "editors update notices" on public.notices for update to authenticated using (private.can_edit_sermons(church_id)) with check (private.can_edit_sermons(church_id));
create policy "editors delete notices" on public.notices for delete to authenticated using (private.can_edit_sermons(church_id));

create policy "members read sessions" on public.sermon_sessions for select to authenticated using (private.is_member(church_id));
create policy "operators write sessions" on public.sermon_sessions for insert to authenticated with check (private.can_run_live(church_id));
create policy "operators update sessions" on public.sermon_sessions for update to authenticated using (private.can_run_live(church_id)) with check (private.can_run_live(church_id));

create policy "members read sermon settings" on public.sermon_settings for select to authenticated using (private.is_member(church_id));
create policy "admin writes sermon settings" on public.sermon_settings for insert to authenticated with check (private.has_role(church_id, array['super_admin']::public.app_role[]));
create policy "admin updates sermon settings" on public.sermon_settings for update to authenticated using (private.has_role(church_id, array['super_admin']::public.app_role[])) with check (private.has_role(church_id, array['super_admin']::public.app_role[]));

-- Live updates to other devices (RLS still applies to what each client receives).
alter publication supabase_realtime add table public.sermons, public.sermon_media, public.notices, public.sermon_settings;

-- Uploaded videos/images: private bucket, one folder per church.
insert into storage.buckets (id, name, public, file_size_limit)
values ('sermon-media', 'sermon-media', false, 52428800)
on conflict (id) do nothing;

create policy "members read sermon media files" on storage.objects for select to authenticated
  using (bucket_id = 'sermon-media' and private.is_member(((storage.foldername(name))[1])::uuid));
create policy "editors upload sermon media files" on storage.objects for insert to authenticated
  with check (bucket_id = 'sermon-media' and private.can_edit_sermons(((storage.foldername(name))[1])::uuid));
create policy "editors replace sermon media files" on storage.objects for update to authenticated
  using (bucket_id = 'sermon-media' and private.can_edit_sermons(((storage.foldername(name))[1])::uuid));
create policy "editors delete sermon media files" on storage.objects for delete to authenticated
  using (bucket_id = 'sermon-media' and private.can_edit_sermons(((storage.foldername(name))[1])::uuid));
