create type public.donation_method as enum ('cash','cheque','bank_transfer','upi','card','online','other');

create table public.funds (
  id              uuid primary key default gen_random_uuid(),
  church_id       uuid not null references public.churches(id) on delete cascade,
  name_en         text not null,
  name_te         text,
  description     text,
  is_active       boolean not null default true,
  sort_order      int not null default 0,
  created_at      timestamptz not null default now(),
  unique (church_id, name_en)
);

create table public.receipt_counters (
  church_id      uuid not null references public.churches(id) on delete cascade,
  financial_year text not null,
  last_number    int not null default 0,
  primary key (church_id, financial_year)
);

create table public.donations (
  id                 uuid primary key default gen_random_uuid(),
  church_id          uuid not null references public.churches(id) on delete cascade,
  person_id          uuid references public.people(id) on delete set null,
  household_id       uuid references public.households(id) on delete set null,
  donor_name         text,
  fund_id            uuid not null references public.funds(id) on delete restrict,
  amount             numeric(12,2) not null check (amount > 0),
  currency           text not null default 'INR',
  method             public.donation_method not null,
  reference          text,
  received_on        date not null default current_date,
  financial_year     text not null,
  receipt_number     text,
  notes              text,
  recorded_by        uuid references auth.users(id) on delete set null,
  voided_at          timestamptz,
  voided_by          uuid references auth.users(id) on delete set null,
  void_reason        text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (church_id, receipt_number),
  check ((voided_at is null) = (void_reason is null))
);
create index donations_church_date_idx on public.donations(church_id, received_on desc);
create index donations_person_idx      on public.donations(person_id);
create index donations_household_idx   on public.donations(household_id);
create index donations_fund_idx        on public.donations(fund_id);

create or replace function private.financial_year(d date)
returns text language sql immutable set search_path = '' as $$
  select case when extract(month from d) >= 4
    then extract(year from d)::int || '-' || lpad(((extract(year from d)::int + 1) % 100)::text, 2, '0')
    else (extract(year from d)::int - 1) || '-' || lpad((extract(year from d)::int % 100)::text, 2, '0')
  end;
$$;

create or replace function private.donation_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_next int;
begin
  new.financial_year := private.financial_year(new.received_on);
  new.recorded_by := coalesce(new.recorded_by, (select auth.uid()));
  if new.fund_id is not null and not exists
     (select 1 from public.funds f where f.id = new.fund_id and f.church_id = new.church_id) then
    raise exception 'fund must belong to the same church';
  end if;
  if new.person_id is not null then
    if not exists (select 1 from public.people p where p.id = new.person_id and p.church_id = new.church_id) then
      raise exception 'person must belong to the same church';
    end if;
    new.household_id := coalesce(new.household_id, (select p.household_id from public.people p where p.id = new.person_id));
    new.donor_name := coalesce(new.donor_name,
      (select trim(p.first_name || ' ' || coalesce(p.last_name, '')) from public.people p where p.id = new.person_id));
  end if;
  if new.receipt_number is null then
    insert into public.receipt_counters as rc (church_id, financial_year, last_number)
    values (new.church_id, new.financial_year, 1)
    on conflict (church_id, financial_year) do update set last_number = rc.last_number + 1
    returning last_number into v_next;
    new.receipt_number := 'R/' || new.financial_year || '/' || lpad(v_next::text, 5, '0');
  end if;
  return new;
end;
$$;
create trigger donations_before_insert before insert on public.donations
  for each row execute function private.donation_before_insert();

create or replace function private.donation_before_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.church_id is distinct from old.church_id
     or new.amount is distinct from old.amount
     or new.fund_id is distinct from old.fund_id
     or new.person_id is distinct from old.person_id
     or new.household_id is distinct from old.household_id
     or new.method is distinct from old.method
     or new.received_on is distinct from old.received_on
     or new.receipt_number is distinct from old.receipt_number
     or new.financial_year is distinct from old.financial_year
     or new.recorded_by is distinct from old.recorded_by then
    raise exception 'Recorded donations cannot be changed. Void it and record a new one.';
  end if;
  if old.voided_at is not null and new.voided_at is distinct from old.voided_at then
    raise exception 'A voided donation cannot be un-voided';
  end if;
  if new.voided_at is not null and old.voided_at is null then
    new.voided_by := (select auth.uid());
  end if;
  return new;
end;
$$;
create trigger donations_before_update before update on public.donations
  for each row execute function private.donation_before_update();
create trigger donations_updated_at before update on public.donations
  for each row execute function private.set_updated_at();
create trigger donations_audit after insert or update or delete on public.donations
  for each row execute function private.audit();

alter table public.funds            enable row level security;
alter table public.receipt_counters enable row level security;
alter table public.donations        enable row level security;

create policy "members read funds" on public.funds for select to authenticated using (private.is_member(church_id));
create policy "finance manages funds" on public.funds for all to authenticated
  using (private.has_role(church_id, array['super_admin','treasurer']::public.app_role[]))
  with check (private.has_role(church_id, array['super_admin','treasurer']::public.app_role[]));

create policy "read donations" on public.donations for select to authenticated using (
  private.has_role(church_id, array['super_admin','treasurer']::public.app_role[])
  or person_id = private.my_person_id(church_id)
  or (household_id is not null and household_id = private.my_household_id(church_id))
);
create policy "finance records donations" on public.donations for insert to authenticated
  with check (private.has_role(church_id, array['super_admin','treasurer']::public.app_role[]));
create policy "finance voids donations" on public.donations for update to authenticated
  using (private.has_role(church_id, array['super_admin','treasurer']::public.app_role[]))
  with check (private.has_role(church_id, array['super_admin','treasurer']::public.app_role[]));

create or replace function public.giving_summary(p_church uuid, p_from date, p_to date)
returns table (fund_id uuid, fund_name text, donation_count bigint, total numeric)
language sql stable security definer set search_path = '' as $$
  select f.id, f.name_en, count(d.id), coalesce(sum(d.amount), 0)
  from public.funds f
  left join public.donations d on d.fund_id = f.id and d.voided_at is null
       and d.received_on between p_from and p_to
  where f.church_id = p_church
    and private.has_role(p_church, array['super_admin','pastor','treasurer']::public.app_role[])
  group by f.id, f.name_en, f.sort_order
  order by f.sort_order, f.name_en;
$$;
revoke execute on function public.giving_summary(uuid, date, date) from anon, public;
grant execute on function public.giving_summary(uuid, date, date) to authenticated;