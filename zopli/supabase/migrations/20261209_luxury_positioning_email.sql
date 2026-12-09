-- ============================================================================
-- ZOPLI: luxury positioning, manual drop entry and the daily email.
-- Run after 20261208_daily_drop_approval.sql. Safe to re-run.
--
-- 1. Drops can be luxury goods: designer bags, watches, jewelry, premium tech.
--    Many of these have no star ratings (pre-owned pieces, boutique listings),
--    so the quality gate now accepts one of four bases:
--      reviews                 4.0+ stars and 100+ reviews (the original rule)
--      authorized_retailer     new item sold by a brand-authorized retailer
--      authenticated_resale    pre-owned item authenticated by the seller
--      certified_refurbished   refurbished item with the seller's warranty
--      independent_retailer    new item from a seller that is not an authorized
--                              dealer; a quality_note must say so on the page
--    The price rule stays: at least 20% below the typical 90-day price, or at
--    least 30% below the retail price when new for pre-owned and refurbished.
-- 2. The founder can add a product by hand from /admin. It goes through the
--    same checks as an engine pick before it can be staged.
-- 3. Subscribers get an unsubscribe token, and each day's email is logged so
--    it is sent once.
-- 4. Ratings are always attributed: a rating needs the store it came from and
--    a link to its reviews, and owner_summary holds Zopli's own summary of
--    what reviewers say. Review text is never copied. Amazon ratings are
--    refused here because Amazon only allows them through its Creators API.
-- 5. Each drop is an everyday pick or the weekly Showpiece (drop_type). The
--    engine decides which prices fit each; the site and email label it.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Luxury categories, condition, quality basis, price basis
-- ----------------------------------------------------------------------------
alter table public.daily_drops drop constraint if exists daily_drops_category_check;
alter table public.daily_drops add constraint daily_drops_category_check check (category in (
  'Designer Bags & Accessories',
  'Watches & Jewelry',
  'Premium Tech & Audio',
  'Designer Fashion & Footwear',
  'Luxury Home & Kitchen',
  'Fragrance & Grooming',
  -- Earlier lanes, kept so older drops stay valid.
  'EDC & Multi-Tools',
  'Smart Tech & Charging',
  'Kitchen & Coffee',
  'Outdoor & Travel',
  'Workspace & Hobby'
));

alter table public.daily_drops add column if not exists item_condition text not null default 'new';
alter table public.daily_drops add column if not exists quality_basis text not null default 'reviews';
alter table public.daily_drops add column if not exists quality_note text;
alter table public.daily_drops add column if not exists price_basis text not null default 'typical_90d';
alter table public.daily_drops add column if not exists rating_source text;
alter table public.daily_drops add column if not exists rating_source_url text;
alter table public.daily_drops add column if not exists owner_summary text;

alter table public.daily_drops add column if not exists drop_type text not null default 'everyday';
alter table public.daily_drops drop constraint if exists daily_drops_drop_type_check;
alter table public.daily_drops add constraint daily_drops_drop_type_check
  check (drop_type in ('everyday', 'showpiece'));

alter table public.daily_drops drop constraint if exists daily_drops_rating_source_check;
alter table public.daily_drops add constraint daily_drops_rating_source_check check (
  (rating is null or length(trim(coalesce(rating_source, ''))) > 0)
  and (rating_source_url is null or rating_source_url ~* '^https://')
  and coalesce(rating_source, '') !~* 'amazon'
);

alter table public.daily_drops drop constraint if exists daily_drops_item_condition_check;
alter table public.daily_drops add constraint daily_drops_item_condition_check
  check (item_condition in ('new', 'pre_owned_authenticated', 'certified_refurbished'));

alter table public.daily_drops drop constraint if exists daily_drops_quality_basis_check;
alter table public.daily_drops add constraint daily_drops_quality_basis_check
  check (quality_basis in ('reviews', 'authorized_retailer', 'authenticated_resale',
                           'certified_refurbished', 'independent_retailer'));

alter table public.daily_drops drop constraint if exists daily_drops_price_basis_check;
alter table public.daily_drops add constraint daily_drops_price_basis_check
  check (price_basis in ('typical_90d', 'new_retail'));

alter table public.daily_drops alter column rating drop not null;
alter table public.daily_drops alter column review_count drop not null;
alter table public.daily_drops drop constraint if exists daily_drops_rating_check;
alter table public.daily_drops add constraint daily_drops_rating_check
  check (rating is null or (rating >= 4.0 and rating <= 5.0));
alter table public.daily_drops drop constraint if exists daily_drops_review_count_check;
alter table public.daily_drops add constraint daily_drops_review_count_check
  check (review_count is null or review_count >= 0);

alter table public.daily_drops drop constraint if exists daily_drops_quality_gate_check;
alter table public.daily_drops add constraint daily_drops_quality_gate_check check (
  case quality_basis
    when 'reviews' then rating is not null and coalesce(review_count, 0) >= 100
    when 'authorized_retailer' then item_condition = 'new'
    when 'authenticated_resale' then item_condition = 'pre_owned_authenticated'
    when 'certified_refurbished' then item_condition = 'certified_refurbished'
    when 'independent_retailer' then item_condition = 'new'
      and length(trim(coalesce(quality_note, ''))) >= 20
    else false
  end
);

alter table public.daily_drops drop constraint if exists daily_drops_price_gate_check;
alter table public.daily_drops add constraint daily_drops_price_gate_check check (
  current_price > 0
  and typical_90d_price > current_price
  and (price_basis = 'typical_90d' or discount_vs_90d_pct >= 30.0)
  and (price_basis = 'new_retail' or item_condition = 'new')
);

-- ----------------------------------------------------------------------------
-- 2. Publishing keeps working with the new columns
-- ----------------------------------------------------------------------------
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
    'internal_audit_receipt', '{}'::jsonb, 'backup_drop_payload', null,
    'item_condition', 'new', 'quality_basis', 'reviews', 'quality_note', null,
    'price_basis', 'typical_90d', 'image_url', '', 'vendor_description', '',
    'editorial_markdown', '', 'rating_source', null, 'rating_source_url', null,
    'owner_summary', null, 'drop_type', 'everyday'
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
    base || jsonb_strip_nulls(c.payload) || jsonb_build_object(
      'id', new_id,
      'drop_number', next_number,
      'drop_date', c.target_date,
      'status', 'live',
      'z_score', coalesce(c.payload -> 'z_score', to_jsonb(c.final_z_score), '0'::jsonb),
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
revoke execute on function public.publish_drop_candidate(uuid, text) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Manual entry from /admin
-- ----------------------------------------------------------------------------
-- Builds a full drop payload from the form, computes the discount itself, and
-- test-inserts it into daily_drops inside a savepoint, so a product that would
-- fail any table check is refused here with a readable message instead of at
-- approval time. Nothing is published by this function.
create or replace function public.admin_stage_manual_candidate(p_date date, p_payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slot smallint;
  v_id uuid := gen_random_uuid();
  v_current numeric;
  v_reference numeric;
  v_payload jsonb;
  v_url text := trim(coalesce(p_payload ->> 'affiliate_url', ''));
  v_slug text;
  v_constraint text;
begin
  if not public.is_zopli_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if p_date is null or p_date < (now() at time zone 'America/New_York')::date then
    raise exception 'Pick today or a later date.';
  end if;
  if exists (select 1 from public.daily_drops where drop_date = p_date) then
    raise exception 'A drop is already published for %.', p_date;
  end if;
  if v_url !~* '^https://' then
    raise exception 'The product link must start with https://';
  end if;

  v_current := nullif(p_payload ->> 'current_price', '')::numeric;
  v_reference := nullif(p_payload ->> 'typical_90d_price', '')::numeric;
  if v_current is null or v_reference is null or v_current <= 0 or v_reference <= 0 then
    raise exception 'Enter both today''s price and the reference price.';
  end if;

  v_slug := left(trim(both '-' from regexp_replace(lower(coalesce(
    nullif(p_payload ->> 'slug', ''), p_payload ->> 'title', '')), '[^a-z0-9]+', '-', 'g')), 80);
  if v_slug = '' then
    raise exception 'Enter a product title.';
  end if;

  v_payload := jsonb_strip_nulls(jsonb_build_object(
    'slug', v_slug,
    'category', p_payload ->> 'category',
    'title', trim(p_payload ->> 'title'),
    'brand', trim(p_payload ->> 'brand'),
    'merchant_name', trim(p_payload ->> 'merchant_name'),
    'merchant_returns_url', nullif(trim(coalesce(p_payload ->> 'merchant_returns_url', '')), ''),
    'affiliate_network', coalesce(nullif(trim(p_payload ->> 'affiliate_network'), ''), 'direct'),
    'affiliate_url', v_url,
    'image_url', coalesce(trim(p_payload ->> 'image_url'), ''),
    'rating', nullif(p_payload ->> 'rating', '')::numeric,
    'review_count', nullif(p_payload ->> 'review_count', '')::integer,
    'rating_source', nullif(trim(coalesce(p_payload ->> 'rating_source', '')), ''),
    'rating_source_url', nullif(trim(coalesce(p_payload ->> 'rating_source_url', '')), ''),
    'owner_summary', nullif(trim(coalesce(p_payload ->> 'owner_summary', '')), ''),
    'current_price', v_current,
    'typical_90d_price', v_reference,
    'list_msrp', coalesce(nullif(p_payload ->> 'list_msrp', '')::numeric, v_reference),
    'discount_vs_90d_pct', round((v_reference - v_current) / v_reference * 100, 2),
    'item_condition', coalesce(nullif(p_payload ->> 'item_condition', ''), 'new'),
    'quality_basis', coalesce(nullif(p_payload ->> 'quality_basis', ''), 'reviews'),
    'quality_note', nullif(trim(coalesce(p_payload ->> 'quality_note', '')), ''),
    'price_basis', coalesce(nullif(p_payload ->> 'price_basis', ''), 'typical_90d'),
    'price_badge', case when p_payload ->> 'price_basis' = 'new_retail' then 'Below Retail' else '90-Day Low' end,
    'promo_code', nullif(trim(coalesce(p_payload ->> 'promo_code', '')), ''),
    'merchant_sale_type', 'ongoing_clearance',
    'merchant_sale_note', coalesce(nullif(trim(coalesce(p_payload ->> 'merchant_sale_note', '')), ''),
      'Price checked by Zopli on ' || to_char(now() at time zone 'America/New_York', 'FMMonth FMDD, YYYY')
      || '. Confirm the current price at checkout.'),
    'vendor_description', coalesce(trim(p_payload ->> 'vendor_description'), ''),
    'editorial_markdown', coalesce(trim(p_payload ->> 'editorial_markdown'), ''),
    'z_score', 0,
    'drop_type', coalesce(nullif(p_payload ->> 'drop_type', ''), 'everyday'),
    'internal_audit_receipt', jsonb_build_object('source', 'founder_manual', 'entered_at_utc', now())
  ));

  -- Dry run against every daily_drops check, then roll it back.
  begin
    insert into public.daily_drops
    select (jsonb_populate_record(
      null::public.daily_drops,
      jsonb_build_object(
        'vendor_specs', '[]'::jsonb, 'in_the_box', '[]'::jsonb,
        'price_history_90d', '[]'::jsonb, 'landed_comparisons', '[]'::jsonb,
        'msrp_days_held_180d', 0, 'promo_code_type', 'None'
      ) || v_payload || jsonb_build_object(
        'id', gen_random_uuid(), 'drop_number', -1, 'drop_date', '1900-01-01',
        'status', 'draft', 'last_verified_at', now(), 'created_at', now()
      )
    )).*;
    raise exception using errcode = 'P0001', message = 'zopli_dry_run_ok';
  exception
    when raise_exception then
      if sqlerrm <> 'zopli_dry_run_ok' then
        raise;
      end if;
    when check_violation then
      get stacked diagnostics v_constraint = constraint_name;
      raise exception '%', case v_constraint
        when 'daily_drops_category_check' then 'Pick one of the listed categories.'
        when 'daily_drops_discount_vs_90d_pct_check' then 'Today''s price must be at least 20% below the reference price.'
        when 'daily_drops_price_gate_check' then 'Pre-owned and refurbished items must be at least 30% below the retail price when new, and new items compare against the typical 90-day price.'
        when 'daily_drops_quality_gate_check' then 'The quality basis does not fit: reviews need 4.0+ stars and 100+ reviews; resale needs Pre-owned, refurbished needs Refurbished, authorized and independent need New; independent sellers need a note of at least 20 characters.'
        when 'daily_drops_rating_check' then 'Ratings below 4.0 are not featured.'
        when 'daily_drops_drop_type_check' then 'Drop type must be Everyday or Showpiece.'
        when 'daily_drops_rating_source_check' then 'A rating needs the store it came from and an https link to its reviews. Amazon ratings can only be shown through Amazon''s Creators API, so leave them off.'
        else 'This product does not pass the drop checks (' || coalesce(v_constraint, 'unknown') || ').'
      end;
    when not_null_violation then
      raise exception 'Fill in title, brand, retailer, category and the product link.';
    when unique_violation then
      raise exception 'A past drop already uses this title. Change the title slightly.';
  end;

  select s::smallint into v_slot
    from generate_series(1, 3) s
   where not exists (
     select 1 from public.drop_candidates dc where dc.target_date = p_date and dc.slot = s
   )
   order by s
   limit 1;
  if v_slot is null then
    raise exception 'All three slots for % are taken. Remove one first.', p_date;
  end if;

  insert into public.drop_candidates (id, target_date, slot, final_z_score, payload)
  values (v_id, p_date, v_slot, null, v_payload);
  return v_id;
end;
$$;

-- Remove a pending candidate (engine or manual) from the queue.
create or replace function public.admin_discard_candidate(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_zopli_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  delete from public.drop_candidates where id = p_id and status = 'pending';
  if not found then
    raise exception 'Only pending candidates can be removed.';
  end if;
end;
$$;

revoke execute on function public.admin_stage_manual_candidate(date, jsonb) from public, anon;
revoke execute on function public.admin_discard_candidate(uuid) from public, anon;
grant execute on function public.admin_stage_manual_candidate(date, jsonb) to authenticated;
grant execute on function public.admin_discard_candidate(uuid) to authenticated;

-- list_drop_candidates showed only the earliest pending date. Show the next
-- date that has any candidate from today on, so manual adds are visible too.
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
      select min(target_date) from public.drop_candidates
       where status = 'pending'
         and target_date >= (now() at time zone 'America/New_York')::date
    ))
    order by slot;
end;
$$;
revoke execute on function public.list_drop_candidates(date) from public, anon;
grant execute on function public.list_drop_candidates(date) to authenticated;

-- ----------------------------------------------------------------------------
-- 4. Daily email: unsubscribe tokens and a send log
-- ----------------------------------------------------------------------------
alter table public.subscribers add column if not exists unsubscribe_token uuid not null default gen_random_uuid();
alter table public.subscribers add column if not exists unsubscribed_at timestamptz;
create unique index if not exists subscribers_unsubscribe_token_idx on public.subscribers (unsubscribe_token);

create or replace function public.unsubscribe_by_token(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.subscribers
     set status = 'unsubscribed', unsubscribed_at = now()
   where unsubscribe_token = p_token and status = 'active';
  return found;
end;
$$;
revoke execute on function public.unsubscribe_by_token(uuid) from public;
grant execute on function public.unsubscribe_by_token(uuid) to anon, authenticated;

-- One row per drop date: the daily email job claims the date before sending,
-- so a retry or a second run never emails anyone twice.
create table if not exists public.email_sends (
  drop_date date primary key,
  drop_id uuid references public.daily_drops (id) on delete set null,
  status text not null default 'sending' check (status in ('sending', 'sent', 'failed')),
  recipients integer not null default 0,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  error text
);
alter table public.email_sends enable row level security;
-- No policies: service role only.
