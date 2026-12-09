-- ============================================================================
-- ZOPLI: Guest checkout + membership unlock at 500 confirmed subscribers
-- Run after supabase/schema.sql. Safe to re-run.
--
-- Rules
--   * Shopping never needs an account. Guests are tracked only by the anonymous
--     zpl_ sub ID their browser creates, which carries into an account later.
--   * Paid membership tiers stay locked until the number of CONFIRMED active
--     subscribers reaches the threshold in app_settings (default 500).
--   * A subscriber counts as confirmed once their email is verified through
--     Supabase Auth (magic link or Google). Typed-in emails alone do not count,
--     so the gate cannot be unlocked with fake signups.
--   * The unlock latches: once reached, membership stays open even if the
--     count later dips below the threshold, so paying members are never cut off.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Settings (service role only: RLS on, no policies)
-- ----------------------------------------------------------------------------
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;

insert into public.app_settings (key, value) values
  ('membership_unlock_subscribers', '500'::jsonb),
  ('membership_unlocked_at', 'null'::jsonb)
on conflict (key) do nothing;

-- ----------------------------------------------------------------------------
-- 2. Subscriber confirmation
-- ----------------------------------------------------------------------------
alter table public.subscribers add column if not exists confirmed_at timestamptz;

create index if not exists subscribers_confirmed_active_idx
  on public.subscribers (confirmed_at)
  where status = 'active' and confirmed_at is not null;

-- Visitors may only supply these columns. Tier, streaks, totals and
-- confirmed_at can no longer be set from the browser.
revoke insert, update on public.subscribers from anon, authenticated;
grant insert (email, display_name, member_sub_id, source, referred_by)
  on public.subscribers to anon, authenticated;

-- Normalize email and take confirmed_at only from Supabase Auth.
create or replace function public.subscribers_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
begin
  new.email := lower(trim(new.email));
  select u.email_confirmed_at
    into new.confirmed_at
    from auth.users u
   where lower(u.email) = new.email
     and u.email_confirmed_at is not null
   limit 1;
  return new;
end;
$$;

drop trigger if exists subscribers_before_insert on public.subscribers;
create trigger subscribers_before_insert
  before insert on public.subscribers
  for each row execute function public.subscribers_before_insert();

-- Verified sign-in (magic link or Google) creates or confirms the subscriber.
create or replace function public.confirm_subscriber_from_auth()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if new.email is not null and new.email_confirmed_at is not null then
    insert into public.subscribers (email, source)
    values (lower(new.email), 'verified_sign_in')
    on conflict (email) do update
      set confirmed_at = coalesce(public.subscribers.confirmed_at, excluded.confirmed_at);
  end if;
  return new;
end;
$$;

drop trigger if exists zopli_confirm_subscriber on auth.users;
create trigger zopli_confirm_subscriber
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.confirm_subscriber_from_auth();

-- ----------------------------------------------------------------------------
-- 3. Gate status
-- ----------------------------------------------------------------------------
create or replace function public.confirmed_subscriber_count()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::integer
    from public.subscribers
   where status = 'active'
     and confirmed_at is not null;
$$;

revoke all on function public.confirmed_subscriber_count() from public, anon, authenticated;

create or replace function public.membership_gate()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_threshold integer;
  v_unlocked_at timestamptz;
  v_count integer;
begin
  select (value #>> '{}')::integer into v_threshold
    from public.app_settings where key = 'membership_unlock_subscribers';
  v_threshold := coalesce(v_threshold, 500);

  select nullif(value #>> '{}', '')::timestamptz into v_unlocked_at
    from public.app_settings where key = 'membership_unlocked_at';

  v_count := public.confirmed_subscriber_count();

  return jsonb_build_object(
    'confirmed_subscribers', v_count,
    'unlock_at', v_threshold,
    'unlocked', v_unlocked_at is not null or v_count >= v_threshold,
    'unlocked_at', v_unlocked_at
  );
end;
$$;

revoke all on function public.membership_gate() from public;
grant execute on function public.membership_gate() to anon, authenticated, service_role;

-- Latch the unlock the moment the threshold is crossed.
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

  if public.confirmed_subscriber_count() >= coalesce(v_threshold, 500) then
    update public.app_settings
       set value = to_jsonb(now()), updated_at = now()
     where key = 'membership_unlocked_at';
  end if;
  return null;
end;
$$;

drop trigger if exists subscribers_latch_membership_unlock on public.subscribers;
create trigger subscribers_latch_membership_unlock
  after insert or update of confirmed_at, status on public.subscribers
  for each statement execute function public.latch_membership_unlock();

-- ----------------------------------------------------------------------------
-- 4. Hard lock on paid tiers (applies even to the service role and webhooks)
-- ----------------------------------------------------------------------------
create or replace function public.enforce_membership_gate()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gate jsonb;
begin
  if new.tier in ('founding_legacy', 'standard_legacy')
     and (tg_op = 'INSERT' or old.tier is distinct from new.tier) then
    v_gate := public.membership_gate();
    if not (v_gate ->> 'unlocked')::boolean then
      raise exception 'Zopli membership opens at % confirmed subscribers (currently %)',
        v_gate ->> 'unlock_at', v_gate ->> 'confirmed_subscribers'
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists legacy_memberships_gate on public.legacy_memberships;
create trigger legacy_memberships_gate
  before insert or update of tier on public.legacy_memberships
  for each row execute function public.enforce_membership_gate();

drop trigger if exists subscribers_tier_gate on public.subscribers;
create trigger subscribers_tier_gate
  before insert or update of tier on public.subscribers
  for each row execute function public.enforce_membership_gate();

-- ----------------------------------------------------------------------------
-- 5. Trigger functions are not part of the public API
-- (Supabase grants EXECUTE on new functions to anon and authenticated.)
-- membership_gate() stays callable on purpose: the site reads it.
-- ----------------------------------------------------------------------------
revoke execute on function public.subscribers_before_insert() from public, anon, authenticated;
revoke execute on function public.confirm_subscriber_from_auth() from public, anon, authenticated;
revoke execute on function public.latch_membership_unlock() from public, anon, authenticated;
revoke execute on function public.enforce_membership_gate() from public, anon, authenticated;
