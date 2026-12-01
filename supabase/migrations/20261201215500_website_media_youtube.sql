-- Website photos (D-030): public files, uploaded by the church's website editors into their church's folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create or replace function private.can_edit_site_folder(p_name text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((storage.foldername(p_name))[1] ~ '^[0-9a-f-]{36}$', false)
     and private.can_edit_site(((storage.foldername(p_name))[1])::uuid);
$$;

create policy "site editors upload photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-media' and private.can_edit_site_folder(name));
create policy "site editors replace photos" on storage.objects for update to authenticated
  using (bucket_id = 'site-media' and private.can_edit_site_folder(name));
create policy "site editors delete photos" on storage.objects for delete to authenticated
  using (bucket_id = 'site-media' and private.can_edit_site_folder(name));

-- Everything the public website shows, and nothing else: published pages, sermons and notices marked
-- "show on website", church contact details and only the payment details the church chose to show.
-- D-030 adds the church's public YouTube channel, and the details of sermons streamed publicly on it
-- (to label the channel's videos and the live stream; the broadcasts themselves are already public).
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
        'youtube', (select jsonb_build_object('id', y.channel->>'id', 'title', y.channel->>'title', 'url', y.channel->>'url')
                    from public.church_youtube y where y.church_id = (select id from c)),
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
    'streamed', coalesce((select jsonb_agg(x order by x->>'date' desc) from (
        select jsonb_build_object(
          'id', se.id, 'title', se.data->>'title', 'date', se.data->>'date', 'speaker', se.data->>'speaker',
          'serviceName', se.data->>'serviceName', 'gist', se.data->>'gist',
          'verses', coalesce((select jsonb_agg(v->'ref') from jsonb_array_elements(coalesce(se.data->'verses', '[]'::jsonb)) v), '[]'::jsonb),
          'youtube', jsonb_build_object('url', se.data#>>'{youtube,url}', 'broadcastId', se.data#>>'{youtube,broadcastId}', 'scheduledStart', se.data#>>'{youtube,scheduledStart}')
        ) as x
        from public.sermons se
        where se.church_id = (select id from c) and se.deleted_at is null
          and se.data#>>'{youtube,privacy}' = 'public' and coalesce(se.data#>>'{youtube,broadcastId}', '') <> ''
        order by se.data->>'date' desc limit 500) t), '[]'::jsonb),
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
