-- Saved picks: turned-down candidates stay available for a later day.
-- When a pick is approved, the other picks for that date are marked rejected
-- (publish_drop_candidate). They are kept here in two queues:
--   active   = the deal still looks live, so the pick can go back on a day
--   inactive = the deal ended (sold out or price back up)
-- A pick drops out of the queues when a candidate with the same slug is
-- pending or approved again, or when that slug has already run as a drop.

alter table public.drop_candidates
  add column if not exists deal_state text not null default 'active'
    check (deal_state in ('active', 'inactive'));
alter table public.drop_candidates
  add column if not exists deal_checked_at timestamptz;
alter table public.drop_candidates
  add column if not exists deal_note text;

-- One row per product (latest rejection wins), minus anything already back
-- in the queue or already published.
create or replace function public.list_saved_candidates()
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
    select s.* from (
      select distinct on (dc.payload ->> 'slug') dc.*
        from public.drop_candidates dc
       where dc.status = 'rejected'
       order by dc.payload ->> 'slug', dc.decided_at desc nulls last
    ) s
    where not exists (
      select 1 from public.drop_candidates o
       where o.status in ('pending', 'approved')
         and o.payload ->> 'slug' = s.payload ->> 'slug'
    )
    and not exists (
      select 1 from public.daily_drops d where d.slug = s.payload ->> 'slug'
    )
    order by s.deal_state, s.decided_at desc nulls last;
end;
$$;

-- Move a saved pick between the active and inactive queues.
create or replace function public.admin_set_deal_state(p_id uuid, p_state text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_zopli_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if p_state not in ('active', 'inactive') then
    raise exception 'State must be active or inactive.';
  end if;
  update public.drop_candidates
     set deal_state = p_state,
         deal_checked_at = now(),
         deal_note = nullif(trim(coalesce(p_note, '')), '')
   where id = p_id and status = 'rejected';
  if not found then
    raise exception 'Only turned-down picks can be moved between queues.';
  end if;
end;
$$;

-- Put a saved pick back on a future day as a new pending candidate.
-- Optional new price: the discount is recomputed. The copy is dry-run
-- against every daily_drops check before it is staged.
create or replace function public.admin_requeue_candidate(
  p_id uuid, p_date date, p_current_price numeric default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.drop_candidates;
  v_payload jsonb;
  v_reference numeric;
  v_slot smallint;
  v_id uuid := gen_random_uuid();
  v_constraint text;
begin
  if not public.is_zopli_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  select * into c from public.drop_candidates where id = p_id;
  if not found or c.status <> 'rejected' then
    raise exception 'Only turned-down picks can be put back.';
  end if;
  if c.deal_state = 'inactive' then
    raise exception 'This deal is marked ended. Move it back to active first.';
  end if;
  if p_date is null or p_date < (now() at time zone 'America/New_York')::date then
    raise exception 'Pick today or a later date.';
  end if;
  if exists (select 1 from public.daily_drops where drop_date = p_date) then
    raise exception 'A drop is already published for %.', p_date;
  end if;
  if exists (select 1 from public.daily_drops where slug = c.payload ->> 'slug') then
    raise exception 'This product already ran as a drop.';
  end if;
  if exists (select 1 from public.drop_candidates
              where status = 'pending' and payload ->> 'slug' = c.payload ->> 'slug') then
    raise exception 'This product is already waiting on another day.';
  end if;

  v_payload := c.payload;
  if p_current_price is not null then
    if p_current_price <= 0 then
      raise exception 'Enter a price above zero.';
    end if;
    v_reference := (v_payload ->> 'typical_90d_price')::numeric;
    v_payload := v_payload || jsonb_build_object(
      'current_price', p_current_price,
      'discount_vs_90d_pct', round((v_reference - p_current_price) / v_reference * 100, 2),
      'merchant_sale_note', 'Price checked by Zopli on '
        || to_char(now() at time zone 'America/New_York', 'FMMonth FMDD, YYYY')
        || '. Confirm the current price at checkout.'
    );
  end if;
  v_payload := v_payload || jsonb_build_object(
    'internal_audit_receipt',
    coalesce(v_payload -> 'internal_audit_receipt', '{}'::jsonb)
      || jsonb_build_object('requeued_from', p_id, 'requeued_at_utc', now())
  );

  begin
    insert into public.daily_drops
    select (jsonb_populate_record(
      null::public.daily_drops,
      jsonb_build_object(
        'vendor_specs', '[]'::jsonb, 'in_the_box', '[]'::jsonb,
        'price_history_90d', '[]'::jsonb, 'landed_comparisons', '[]'::jsonb,
        'msrp_days_held_180d', 0, 'promo_code_type', 'None',
        'item_condition', 'new', 'quality_basis', 'reviews',
        'price_basis', 'typical_90d', 'image_url', '', 'vendor_description', '',
        'editorial_markdown', '', 'drop_type', 'everyday', 'internal_audit_receipt', '{}'::jsonb
      ) || jsonb_strip_nulls(v_payload) || jsonb_build_object(
        'id', gen_random_uuid(), 'drop_number', -1, 'drop_date', '1900-01-01',
        'status', 'draft', 'z_score', coalesce(v_payload -> 'z_score', '0'::jsonb),
        'last_verified_at', now(), 'created_at', now()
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
        when 'daily_drops_discount_vs_90d_pct_check' then 'At that price the deal is less than 20% off, so it can''t run.'
        when 'daily_drops_price_gate_check' then 'At that price the deal no longer passes the price check.'
        else 'This pick no longer passes the drop checks (' || coalesce(v_constraint, 'unknown') || ').'
      end;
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
  values (v_id, p_date, v_slot, c.final_z_score, v_payload);
  return v_id;
end;
$$;

revoke execute on function public.list_saved_candidates() from public, anon;
revoke execute on function public.admin_set_deal_state(uuid, text, text) from public, anon;
revoke execute on function public.admin_requeue_candidate(uuid, date, numeric) from public, anon;
grant execute on function public.list_saved_candidates() to authenticated;
grant execute on function public.admin_set_deal_state(uuid, text, text) to authenticated;
grant execute on function public.admin_requeue_candidate(uuid, date, numeric) to authenticated;
