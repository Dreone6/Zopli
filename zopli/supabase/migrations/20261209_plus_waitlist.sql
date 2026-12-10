-- Membership milestone moves from 500 to 1,000 confirmed subscribers, and a
-- free "Zopli Plus" waitlist opens at 500 to measure demand before launch.
-- (Research, Dec 9, 2026: the median newsletter converts ~0.6% of free
-- readers to paid; a distinct paid product converts 5%+. At 1,000 that is
-- roughly 6 to 50 founding members.) Automatic drop picks stay tied to the
-- membership unlock, since they run on member votes.

update public.app_settings
   set value = '1000'::jsonb, updated_at = now()
 where key = 'membership_unlock_subscribers'
   and coalesce((select nullif(value #>> '{}', '') from public.app_settings where key = 'membership_unlocked_at'), '') = '';

insert into public.app_settings (key, value)
values ('plus_waitlist_opens_subscribers', '500'::jsonb)
on conflict (key) do nothing;

create table if not exists public.plus_waitlist (
  email text primary key,
  subscriber_id uuid references public.subscribers(id) on delete set null,
  source text,
  created_at timestamptz not null default now()
);
alter table public.plus_waitlist enable row level security;
revoke all on public.plus_waitlist from anon, authenticated;

create or replace function public.membership_gate()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_threshold integer;
  v_waitlist_at integer;
  v_unlocked_at timestamptz;
  v_count integer;
  v_unlocked boolean;
begin
  select (value #>> '{}')::integer into v_threshold
    from public.app_settings where key = 'membership_unlock_subscribers';
  v_threshold := coalesce(v_threshold, 1000);

  select (value #>> '{}')::integer into v_waitlist_at
    from public.app_settings where key = 'plus_waitlist_opens_subscribers';
  v_waitlist_at := coalesce(v_waitlist_at, 500);

  select nullif(value #>> '{}', '')::timestamptz into v_unlocked_at
    from public.app_settings where key = 'membership_unlocked_at';

  v_count := public.confirmed_subscriber_count();
  v_unlocked := v_unlocked_at is not null or v_count >= v_threshold;

  return jsonb_build_object(
    'confirmed_subscribers', v_count,
    'unlock_at', v_threshold,
    'unlocked', v_unlocked,
    'unlocked_at', v_unlocked_at,
    'waitlist_at', v_waitlist_at,
    'waitlist_open', (not v_unlocked) and v_count >= v_waitlist_at
  );
end;
$$;

create or replace function public.latch_membership_unlock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_threshold integer;
  v_unlocked_at timestamptz;
begin
  select nullif(value #>> '{}', '')::timestamptz into v_unlocked_at
    from public.app_settings where key = 'membership_unlocked_at';
  if v_unlocked_at is not null then
    return null;
  end if;

  select (value #>> '{}')::integer into v_threshold
    from public.app_settings where key = 'membership_unlock_subscribers';

  if public.confirmed_subscriber_count() >= coalesce(v_threshold, 1000) then
    update public.app_settings
       set value = to_jsonb(now()), updated_at = now()
     where key = 'membership_unlocked_at';
  end if;
  return null;
end;
$$;

-- Anyone can join once the waitlist is open. Duplicate emails are ignored.
create or replace function public.join_plus_waitlist(p_email text, p_source text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_gate jsonb := public.membership_gate();
begin
  if v_email !~ '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' or length(v_email) > 254 then
    return jsonb_build_object('ok', false, 'reason', 'invalid_email');
  end if;
  if not coalesce((v_gate ->> 'waitlist_open')::boolean, false) then
    return jsonb_build_object('ok', false, 'reason', 'not_open');
  end if;
  insert into public.plus_waitlist (email, subscriber_id, source)
  values (v_email, (select id from public.subscribers where lower(email) = v_email limit 1), left(p_source, 60))
  on conflict (email) do nothing;
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.join_plus_waitlist(text, text) from public;
grant execute on function public.join_plus_waitlist(text, text) to anon, authenticated;

create or replace function public.plus_waitlist_count()
returns integer
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_zopli_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return (select count(*)::integer from public.plus_waitlist);
end;
$$;

revoke all on function public.plus_waitlist_count() from public, anon;
grant execute on function public.plus_waitlist_count() to authenticated;
