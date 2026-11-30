-- One YouTube connection per church (D-022).
-- `sealed` holds the Google refresh token, AES-GCM encrypted by the app server with AUTH_SECRET;
-- the database never sees it in readable form. Only people who may run a live service can read the row
-- (the server reads it as them), only the Admin connects or disconnects.
create table public.church_youtube (
  church_id uuid primary key references public.churches(id) on delete cascade,
  sealed text not null,
  channel jsonb not null default '{}'::jsonb,
  stream_id text,
  connected_by uuid references auth.users(id) on delete set null default auth.uid(),
  updated_at timestamptz not null default now()
);
alter table public.church_youtube enable row level security;

create policy "live roles read youtube" on public.church_youtube for select to authenticated using (private.can_run_live(church_id));
create policy "admin connects youtube" on public.church_youtube for insert to authenticated with check (private.has_role(church_id, array['super_admin']::public.app_role[]));
create policy "admin updates youtube" on public.church_youtube for update to authenticated using (private.has_role(church_id, array['super_admin']::public.app_role[])) with check (private.has_role(church_id, array['super_admin']::public.app_role[]));
create policy "admin disconnects youtube" on public.church_youtube for delete to authenticated using (private.has_role(church_id, array['super_admin']::public.app_role[]));

-- Operators create the permanent stream key the first time they go live; they may record its id, nothing else.
create or replace function public.set_youtube_stream(p_church uuid, p_stream_id text) returns void
language plpgsql security definer set search_path to '' as $$
begin
  if not private.can_run_live(p_church) then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.church_youtube set stream_id = p_stream_id, updated_at = now() where church_id = p_church;
end $$;
revoke all on function public.set_youtube_stream(uuid, text) from public, anon;
grant execute on function public.set_youtube_stream(uuid, text) to authenticated;
