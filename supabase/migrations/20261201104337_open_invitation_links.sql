-- Open invitation links (D-026): a single-use link / QR for one person, accepted by whatever account they sign in with.
alter table public.invitations add column if not exists open boolean not null default false;
-- Who the link is for (the admin's note, e.g. "Brother Daniel"); also the new member's starting name.
alter table public.invitations add column if not exists label text;
alter table public.invitations drop constraint if exists invitations_check;
alter table public.invitations add constraint invitations_check check (open or email is not null or phone is not null);

create or replace function public.accept_invitation(p_token text)
 returns uuid
 language plpgsql
 security definer
 set search_path to ''
as $function$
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
  if v_inv.open then
    -- Any account may accept an open link, once. Someone already on the team doesn't use it up.
    if exists (select 1 from public.user_roles where church_id = v_inv.church_id and user_id = v_uid) then
      raise exception 'You are already on this church team. This link is still unused, for the person it was meant for.';
    end if;
  elsif not ((v_inv.email is not null and lower(v_inv.email) = v_email)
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
    values (v_inv.church_id, v_uid, coalesce(nullif(btrim(v_inv.label), ''), split_part(v_email, '@', 1), 'Member'), v_email, v_phone, 'regular', v_uid)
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
$function$;

-- What the invite page shows before signing in: church, role, who it's for, and whether it's still usable.
-- Only for someone holding the (secret, 48-character) link; nothing else about the church is revealed.
create or replace function public.invitation_preview(p_token text)
returns table (church_name text, roles public.app_role[], label text, open boolean, expires_at timestamptz, status text, accepted_by_me boolean)
language sql stable security definer set search_path to '' as $$
  select c.name, i.roles, i.label, i.open, i.expires_at,
         case when i.accepted_at is not null then 'used' when i.expires_at < now() then 'expired' else 'valid' end,
         i.accepted_by is not null and i.accepted_by = (select auth.uid())
  from public.invitations i join public.churches c on c.id = i.church_id
  where i.token = p_token;
$$;
revoke all on function public.invitation_preview(text) from public;
grant execute on function public.invitation_preview(text) to anon, authenticated;
