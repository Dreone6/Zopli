-- Founder dashboard: every live number in one admin-only call.
-- Reads subscribers, outbound clicks, affiliate transactions (sales reported by
-- the networks), email sends and Ponder/Pass verdicts. Purchases are tied to a
-- subscriber through member_sub_id, which /go adds to every outbound link.
-- Admin check happens here in the database (is_zopli_admin), never in the browser.

create or replace function public.admin_dashboard_metrics(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  v_days integer := greatest(1, least(coalesce(p_days, 30), 365));
  v_since timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)));
  v_week timestamptz := now() - interval '7 days';
  v_lost text[] := array['reversed', 'declined', 'rejected', 'void', 'cancelled'];
  result jsonb;
begin
  if not public.is_zopli_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'generated_at', now(),
    'window_days', v_days,

    'subscribers', (
      select jsonb_build_object(
        'active', count(*) filter (where status = 'active' and unsubscribed_at is null),
        'confirmed', count(*) filter (where confirmed_at is not null and unsubscribed_at is null),
        'new_7d', count(*) filter (where created_at >= v_week),
        'new_window', count(*) filter (where created_at >= v_since),
        'unsubscribed_window', count(*) filter (where unsubscribed_at >= v_since),
        'referred_total', count(*) filter (where referred_by is not null)
      )
      from public.subscribers
    ),

    'signups_by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d, 'count', n) order by d), '[]'::jsonb)
      from (
        select (created_at at time zone 'America/New_York')::date as d, count(*) as n
        from public.subscribers
        where created_at >= v_since
        group by 1
      ) s
    ),

    'signups_by_source', (
      select coalesce(jsonb_agg(jsonb_build_object('source', src, 'count', n) order by n desc), '[]'::jsonb)
      from (
        select coalesce(nullif(source, ''), 'unknown') as src, count(*) as n
        from public.subscribers
        where created_at >= v_since
        group by 1
      ) s
    ),

    'clicks', (
      select jsonb_build_object(
        'window', count(*),
        'last_7d', count(*) filter (where created_at >= v_week),
        'from_subscribers', count(*) filter (where member_sub_id is not null)
      )
      from public.outbound_clicks
      where created_at >= v_since
    ),

    'sales', (
      select jsonb_build_object(
        'orders', count(*) filter (where not (coalesce(status, '') = any (v_lost))),
        'order_value', coalesce(sum(order_amount) filter (where not (coalesce(status, '') = any (v_lost))), 0),
        'commission', coalesce(sum(gross_commission) filter (where not (coalesce(status, '') = any (v_lost))), 0),
        'reversed_orders', count(*) filter (where coalesce(status, '') = any (v_lost)),
        'reversed_commission', coalesce(sum(gross_commission) filter (where coalesce(status, '') = any (v_lost)), 0),
        'unattributed_orders', count(*) filter (
          where not (coalesce(status, '') = any (v_lost))
            and (member_sub_id is null
                 or not exists (select 1 from public.subscribers s where s.member_sub_id = t.member_sub_id))
        ),
        'commission_by_status', coalesce((
          select jsonb_object_agg(st, amt)
          from (
            select coalesce(nullif(status, ''), 'unknown') as st, coalesce(sum(gross_commission), 0) as amt
            from public.affiliate_transactions
            where event_date >= v_since
            group by 1
          ) x
        ), '{}'::jsonb)
      )
      from public.affiliate_transactions t
      where event_date >= v_since
    ),

    'by_drop', (
      select coalesce(jsonb_agg(to_jsonb(x) order by x.drop_date desc), '[]'::jsonb)
      from (
        select
          d.drop_date, d.drop_type, d.title, d.brand, d.merchant_name, d.category,
          d.current_price, d.typical_90d_price,
          (select count(*) from public.outbound_clicks c where c.drop_id = d.id) as clicks,
          (select count(*) from public.affiliate_transactions t
            where t.drop_slug = d.slug and not (coalesce(t.status, '') = any (v_lost))) as orders,
          (select coalesce(sum(t.order_amount), 0) from public.affiliate_transactions t
            where t.drop_slug = d.slug and not (coalesce(t.status, '') = any (v_lost))) as order_value,
          (select coalesce(sum(t.gross_commission), 0) from public.affiliate_transactions t
            where t.drop_slug = d.slug and not (coalesce(t.status, '') = any (v_lost))) as commission,
          (select coalesce(jsonb_object_agg(v.verdict, v.n), '{}'::jsonb)
             from (select verdict, count(*) as n from public.daily_verdicts dv
                   where dv.drop_id = d.id group by verdict) v) as verdicts
        from public.daily_drops d
        order by d.drop_date desc
        limit 30
      ) x
    ),

    'by_merchant', (
      select coalesce(jsonb_agg(to_jsonb(m) order by m.commission desc, m.clicks desc), '[]'::jsonb)
      from (
        select
          coalesce(c.merchant_name, t.merchant_name) as merchant,
          coalesce(c.clicks, 0) as clicks,
          coalesce(t.orders, 0) as orders,
          coalesce(t.commission, 0) as commission
        from (
          select merchant_name, count(*) as clicks
          from public.outbound_clicks where created_at >= v_since group by 1
        ) c
        full join (
          select merchant_name, count(*) as orders, sum(gross_commission) as commission
          from public.affiliate_transactions
          where event_date >= v_since and not (coalesce(status, '') = any (v_lost))
          group by 1
        ) t on t.merchant_name = c.merchant_name
      ) m
    ),

    'top_buyers', (
      select coalesce(jsonb_agg(to_jsonb(b) order by b.commission desc), '[]'::jsonb)
      from (
        select
          s.email, s.display_name, s.tier, s.referral_count,
          count(*) as orders,
          coalesce(sum(t.order_amount), 0) as order_value,
          coalesce(sum(t.gross_commission), 0) as commission,
          max(t.event_date) as last_order
        from public.affiliate_transactions t
        join public.subscribers s on s.member_sub_id = t.member_sub_id
        where not (coalesce(t.status, '') = any (v_lost))
        group by s.id
        order by commission desc
        limit 10
      ) b
    ),

    'top_referrers', (
      select coalesce(jsonb_agg(to_jsonb(r) order by r.referral_count desc), '[]'::jsonb)
      from (
        select email, display_name, referral_count
        from public.subscribers
        where coalesce(referral_count, 0) > 0
        order by referral_count desc
        limit 10
      ) r
    ),

    'email_sends', (
      select coalesce(jsonb_agg(to_jsonb(e) order by e.drop_date desc), '[]'::jsonb)
      from (
        select drop_date, status, recipients, error, finished_at
        from public.email_sends
        order by drop_date desc
        limit 14
      ) e
    ),

    'restock_waitlist', (select count(*) from public.restock_waitlist)
  ) into result;

  return result;
end;
$function$;

revoke all on function public.admin_dashboard_metrics(integer) from public, anon;
grant execute on function public.admin_dashboard_metrics(integer) to authenticated;
