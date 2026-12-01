create or replace function private.can_edit_site(p_church uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.has_role(p_church, array['super_admin','pastor','office_admin','website_editor','website_publisher']::public.app_role[]);
$$;
create or replace function private.can_publish_site(p_church uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.has_role(p_church, array['super_admin','pastor','office_admin','website_publisher']::public.app_role[]);
$$;

create table public.site_pages (
  church_id uuid not null references public.churches(id) on delete cascade,
  page text not null check (page ~ '^[a-z][a-z0-9-]{1,40}$'),
  draft jsonb not null default '{}'::jsonb,
  published jsonb,
  published_at timestamptz,
  published_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  primary key (church_id, page)
);
create table public.site_revisions (
  id bigint generated always as identity primary key,
  church_id uuid not null references public.churches(id) on delete cascade,
  page text not null,
  content jsonb not null,
  published_at timestamptz not null default now(),
  published_by uuid references auth.users(id) on delete set null
);
create index site_revisions_page_idx on public.site_revisions(church_id, page, published_at desc);
create index site_revisions_published_by_idx on public.site_revisions(published_by);
create index site_pages_published_by_idx on public.site_pages(published_by);
create index site_pages_updated_by_idx on public.site_pages(updated_by);

create trigger site_pages_touch before insert or update on public.site_pages for each row execute function private.sermon_row_touch();

alter table public.site_pages enable row level security;
alter table public.site_revisions enable row level security;

create policy "site editors read pages" on public.site_pages for select to authenticated using (private.can_edit_site(church_id));
create policy "site editors add pages" on public.site_pages for insert to authenticated with check (private.can_edit_site(church_id));
create policy "site editors update drafts" on public.site_pages for update to authenticated using (private.can_edit_site(church_id)) with check (private.can_edit_site(church_id));
create policy "site editors read history" on public.site_revisions for select to authenticated using (private.can_edit_site(church_id));

-- Editors may only write drafts; putting a page live goes through publish_site_page (publishers only).
revoke all on public.site_pages from anon, authenticated;
revoke all on public.site_revisions from anon, authenticated;
grant select on public.site_pages to authenticated;
grant insert (church_id, page, draft) on public.site_pages to authenticated;
grant update (draft) on public.site_pages to authenticated;
grant select on public.site_revisions to authenticated;

create or replace function public.publish_site_page(p_church uuid, p_page text)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare v_at timestamptz := now(); v_draft jsonb;
begin
  if not private.can_publish_site(p_church) then
    raise exception 'only website publishers can publish' using errcode = '42501';
  end if;
  select draft into v_draft from public.site_pages where church_id = p_church and page = p_page;
  if v_draft is null then raise exception 'page not found' using errcode = 'P0002'; end if;
  update public.site_pages set published = v_draft, published_at = v_at, published_by = (select auth.uid())
   where church_id = p_church and page = p_page;
  insert into public.site_revisions (church_id, page, content, published_at, published_by)
  values (p_church, p_page, v_draft, v_at, (select auth.uid()));
  return v_at;
end;
$$;

create or replace function public.unpublish_site_page(p_church uuid, p_page text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.can_publish_site(p_church) then
    raise exception 'only website publishers can unpublish' using errcode = '42501';
  end if;
  update public.site_pages set published = null, published_at = null, published_by = (select auth.uid())
   where church_id = p_church and page = p_page;
end;
$$;

-- Everything the public website shows, and nothing else: published pages, sermons and notices marked
-- "show on website", church contact details and only the payment details the church chose to show.
create or replace function public.public_site(p_slug text)
returns jsonb language sql stable security definer set search_path = '' as $$
  with c as (
    select ch.id, ch.name, ch.timezone, coalesce(ss.data, '{}'::jsonb) as s
    from public.churches ch left join public.sermon_settings ss on ss.church_id = ch.id
    where ch.slug = p_slug
  ), today as (select (now() at time zone (select timezone from c))::date as d)
  select case when not exists (select 1 from c) then null else jsonb_build_object(
    'church', (select jsonb_build_object(
        'slug', p_slug,
        'name', coalesce(nullif(s->>'name', ''), name),
        'nameTe', coalesce(s->>'nameTe', ''),
        'tagline', coalesce(s->>'tagline', ''),
        'pastorName', coalesce(s->>'pastorName', ''),
        'address', coalesce(s->>'address', ''),
        'serviceTimes', coalesce(s->>'serviceTimes', ''),
        'youtubeName', coalesce(s->>'youtubeName', ''),
        'youtubeUrl', coalesce(s->>'youtubeUrl', ''),
        'logo', coalesce(s->>'logoDataUrl', ''),
        'logoGold', coalesce((s->>'logoGold')::boolean, false),
        'payment', case when s ? 'payment' then jsonb_strip_nulls(jsonb_build_object(
          'messageEn', s#>>'{payment,messageEn}',
          'messageTe', s#>>'{payment,messageTe}',
          'upiId', case when (s#>>'{payment,showQr}')::boolean or (s#>>'{payment,showUpiId}')::boolean then s#>>'{payment,upiId}' end,
          'payeeName', s#>>'{payment,payeeName}',
          'showQr', coalesce((s#>>'{payment,showQr}')::boolean, false),
          'showUpiId', coalesce((s#>>'{payment,showUpiId}')::boolean, false),
          'mobile', case when (s#>>'{payment,showMobile}')::boolean then s#>>'{payment,mobile}' end,
          'bankName', case when (s#>>'{payment,showBank}')::boolean then s#>>'{payment,bankName}' end,
          'accountName', case when (s#>>'{payment,showBank}')::boolean then s#>>'{payment,accountName}' end,
          'accountNumber', case when (s#>>'{payment,showBank}')::boolean then s#>>'{payment,accountNumber}' end,
          'ifsc', case when (s#>>'{payment,showBank}')::boolean then s#>>'{payment,ifsc}' end
        )) end
      ) from c),
    'pages', coalesce((select jsonb_object_agg(sp.page, sp.published || jsonb_build_object('_publishedAt', sp.published_at))
        from public.site_pages sp where sp.church_id = (select id from c) and sp.published is not null), '{}'::jsonb),
    'sermons', coalesce((select jsonb_agg(x order by x->>'date' desc) from (
        select jsonb_build_object(
          'id', se.id, 'title', se.data->>'title', 'date', se.data->>'date', 'speaker', se.data->>'speaker',
          'serviceName', se.data->>'serviceName', 'gist', se.data->>'gist',
          'verses', coalesce((select jsonb_agg(v->'ref') from jsonb_array_elements(coalesce(se.data->'verses', '[]'::jsonb)) v), '[]'::jsonb),
          'youtube', case when se.data#>>'{youtube,privacy}' in ('public', 'unlisted') then jsonb_build_object(
            'url', se.data#>>'{youtube,url}', 'broadcastId', se.data#>>'{youtube,broadcastId}', 'scheduledStart', se.data#>>'{youtube,scheduledStart}') end
        ) as x
        from public.sermons se
        where se.church_id = (select id from c) and se.deleted_at is null and (se.data->>'onWebsite')::boolean is true
        order by se.data->>'date' desc limit 200) t), '[]'::jsonb),
    'notices', coalesce((select jsonb_agg(x order by x->>'when') from (
        select jsonb_build_object('id', n.id, 'title', n.data->>'title', 'titleTe', n.data->>'titleTe',
          'details', n.data->>'details', 'when', n.data->>'when', 'until', n.data->>'until') as x
        from public.notices n
        where n.church_id = (select id from c) and n.deleted_at is null and (n.data->>'onWebsite')::boolean is true
          and (coalesce(nullif(n.data->>'until', ''), nullif(left(n.data->>'when', 10), '')) is null
               or coalesce(nullif(n.data->>'until', ''), left(n.data->>'when', 10)) >= (select d::text from today))
        limit 100) t), '[]'::jsonb)
  ) end;
$$;

-- The website's prayer request form. Goes only to the prayer team and pastors (visibility prayer_team).
create or replace function public.submit_prayer_request(p_slug text, p_name text, p_contact text, p_body text, p_anonymous boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare v_church uuid; v_body text := trim(coalesce(p_body, ''));
begin
  select id into v_church from public.churches where slug = p_slug;
  if v_church is null then raise exception 'church not found' using errcode = 'P0002'; end if;
  if length(v_body) < 3 or length(v_body) > 2000 then raise exception 'request must be 3 to 2000 characters' using errcode = '22023'; end if;
  if length(coalesce(p_name, '')) > 100 or length(coalesce(p_contact, '')) > 100 then raise exception 'name or contact too long' using errcode = '22023'; end if;
  if (select count(*) from public.prayer_requests where church_id = v_church and submitted_by is null
      and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'too many requests right now, please try again later' using errcode = '54000';
  end if;
  insert into public.prayer_requests (church_id, requester_name, requester_contact, is_anonymous, title, body, visibility)
  values (v_church, nullif(trim(coalesce(p_name, '')), ''), nullif(trim(coalesce(p_contact, '')), ''), coalesce(p_anonymous, false),
          left(regexp_replace(v_body, '\s+', ' ', 'g'), 60), v_body, 'prayer_team');
end;
$$;

revoke all on function public.publish_site_page(uuid, text) from public, anon;
revoke all on function public.unpublish_site_page(uuid, text) from public, anon;
revoke all on function public.public_site(text) from public;
revoke all on function public.submit_prayer_request(text, text, text, text, boolean) from public;
grant execute on function public.publish_site_page(uuid, text) to authenticated;
grant execute on function public.unpublish_site_page(uuid, text) to authenticated;
grant execute on function public.public_site(text) to anon, authenticated;
grant execute on function public.submit_prayer_request(text, text, text, text, boolean) to anon, authenticated;
