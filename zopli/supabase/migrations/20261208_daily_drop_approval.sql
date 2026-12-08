-- Daily drop approval flow.
-- Until 500 confirmed subscribers: the engine stages the top 3 candidates for a
-- date and the founder approves one from /admin.
-- At 500 (membership gate unlocked): auto_publish_drop() picks the winner,
-- using member Toss-Up votes when there are any, otherwise the highest score.

create table if not exists public.drop_candidates (
  id uuid primary key default gen_random_uuid(),
  target_date date not null,
  slot smallint not null check (slot between 1 and 3),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  final_z_score numeric,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by text,
  unique (target_date, slot)
);

-- No policies: candidates are reachable only through the functions below
-- and the service role.
alter table public.drop_candidates enable row level security;

insert into public.app_settings (key, value)
values ('admin_emails', '[]'::jsonb)
on conflict (key) do nothing;

-- Hide drops dated in the future, so an approved drop for tomorrow is not
-- readable today.
drop policy if exists "Public read live and archived drops" on public.daily_drops;
create policy "Public read live and archived drops" on public.daily_drops
  for select using (
    status in ('live', 'sold_out_failover', 'archived')
    and drop_date <= (now() at time zone 'America/New_York')::date
  );

create or replace function public.is_zopli_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    lower(auth.jwt() ->> 'email') in (
      select lower(jsonb_array_elements_text(value))
      from public.app_settings
      where key = 'admin_emails'
    ),
    false
  );
$$;

create or replace function public.list_drop_candidates(p_date date default null)
returns setof public.drop_candidates
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_zopli_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return query
    select * from public.drop_candidates
    where target_date = coalesce(p_date, (
      select min(target_date) from public.drop_candidates where status = 'pending'
    ))
    order by slot;
end;
$$;

-- Shared publishing step. Not callable by clients directly.
create or replace function public.publish_drop_candidate(p_id uuid, p_decided_by text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.drop_candidates;
  next_number integer;
  new_id uuid := gen_random_uuid();
  base jsonb := jsonb_build_object(
    'merchant_returns_url', null, 'promo_code', null, 'promo_code_type', 'None',
    'price_badge', '90-Day Low', 'msrp_days_held_180d', 0,
    'vendor_specs', '[]'::jsonb, 'in_the_box', '[]'::jsonb,
    'price_history_90d', '[]'::jsonb, 'landed_comparisons', '[]'::jsonb,
    'internal_audit_receipt', '{}'::jsonb, 'backup_drop_payload', null
  );
begin
  select * into c from public.drop_candidates where id = p_id for update;
  if not found then
    raise exception 'candidate not found';
  end if;
  if c.status <> 'pending' then
    raise exception 'candidate is already %', c.status;
  end if;
  if exists (select 1 from public.daily_drops where drop_date = c.target_date) then
    raise exception 'a drop is already published for %', c.target_date;
  end if;

  select coalesce(max(drop_number), 0) + 1 into next_number from public.daily_drops;

  insert into public.daily_drops
  select (jsonb_populate_record(
    null::public.daily_drops,
    base || c.payload || jsonb_build_object(
      'id', new_id,
      'drop_number', next_number,
      'drop_date', c.target_date,
      'status', 'live',
      'z_score', coalesce(c.payload -> 'z_score', to_jsonb(c.final_z_score)),
      'last_verified_at', now(),
      'created_at', now()
    )
  )).*;

  update public.daily_drops
     set status = 'archived'
   where status = 'live'
     and drop_date < least(c.target_date, (now() at time zone 'America/New_York')::date);

  update public.drop_candidates
     set status = case when id = p_id then 'approved' else 'rejected' end,
         decided_at = now(),
         decided_by = p_decided_by
   where target_date = c.target_date and status = 'pending';

  return new_id;
end;
$$;

create or replace function public.approve_drop_candidate(p_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_zopli_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return public.publish_drop_candidate(p_id, lower(auth.jwt() ->> 'email'));
end;
$$;

-- Automatic mode, used only after the membership gate opens.
-- Called by the scheduled engine with the service role.
create or replace function public.auto_publish_drop(p_date date)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  winner uuid;
begin
  if not coalesce((public.membership_gate() ->> 'unlocked')::boolean, false) then
    raise exception 'automatic picks start at the membership milestone; approve manually until then';
  end if;

  select dc.id into winner
  from public.drop_candidates dc
  left join public.toss_up_ballots tb
    on tb.target_drop_date = dc.target_date and tb.candidate_slot = dc.slot
  where dc.target_date = p_date and dc.status = 'pending'
  order by coalesce(tb.vote_count, 0) desc, dc.final_z_score desc nulls last, dc.slot
  limit 1;

  if winner is null then
    raise exception 'no pending candidates for %', p_date;
  end if;
  return public.publish_drop_candidate(winner, 'auto');
end;
$$;

revoke execute on function public.publish_drop_candidate(uuid, text) from public, anon, authenticated;
revoke execute on function public.auto_publish_drop(date) from public, anon, authenticated;
grant execute on function public.auto_publish_drop(date) to service_role;
revoke execute on function public.list_drop_candidates(date) from public, anon;
revoke execute on function public.approve_drop_candidate(uuid) from public, anon;
grant execute on function public.list_drop_candidates(date) to authenticated;
grant execute on function public.approve_drop_candidate(uuid) to authenticated;
grant execute on function public.is_zopli_admin() to anon, authenticated;
