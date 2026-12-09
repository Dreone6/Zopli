-- ============================================================================
-- ZOPLI — Unified Production PostgreSQL Schema (Supabase Free Tier: $0/mo)
-- Covers: Daily Drops, Zero-Login Email, Member Portal (Free & Legacy),
--         SubID Purchase Tracking, Affiliate Commissions/Reversals,
--         AI Support Concierge Inbox, and Phase 2 Tomorrow's Toss-Up.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. DAILY DROPS & AUTO-FAILOVER QUEUE
-- ----------------------------------------------------------------------------
create table if not exists public.daily_drops (
  id uuid primary key default gen_random_uuid(),
  drop_number integer unique not null,
  drop_date date unique not null,
  slug text unique not null,
  status text not null default 'draft' check (status in ('draft', 'approved', 'live', 'sold_out_failover', 'archived')),
  category text not null check (category in (
    'EDC & Multi-Tools',
    'Smart Tech & Charging',
    'Kitchen & Coffee',
    'Outdoor & Travel',
    'Workspace & Hobby'
  )),

  -- Product & Strict Hard Quality Gate (>= 4.0 rating & >= 100 verified reviews)
  title text not null,
  brand text not null,
  merchant_name text not null,
  merchant_returns_url text,
  affiliate_network text not null,
  affiliate_url text not null,
  image_url text not null,
  rating numeric(2,1) not null check (rating >= 4.0 and rating <= 5.0),
  review_count integer not null check (review_count >= 100),

  -- Verified Pricing & History
  current_price numeric(10,2) not null,
  typical_90d_price numeric(10,2) not null,
  list_msrp numeric(10,2) not null,
  msrp_days_held_180d integer not null default 0,
  discount_vs_90d_pct numeric(5,2) not null check (discount_vs_90d_pct >= 20.0),
  promo_code text,
  promo_code_type text default 'None' check (promo_code_type in ('None', 'Exclusive', 'Qualified', 'Public')),
  price_badge text not null default '90-Day Low',
  merchant_sale_type text not null check (merchant_sale_type in ('verified_24h_flash', 'ongoing_clearance')),
  merchant_sale_note text not null,

  -- Vendor-Disclosed Details & Structured Payloads
  z_score numeric(5,2) not null,
  vendor_description text not null,
  vendor_specs jsonb not null default '[]'::jsonb,
  in_the_box jsonb not null default '[]'::jsonb,
  price_history_90d jsonb not null default '[]'::jsonb,
  landed_comparisons jsonb not null default '[]'::jsonb,
  internal_audit_receipt jsonb not null default '{}'::jsonb,
  editorial_markdown text not null,
  backup_drop_payload jsonb,
  last_verified_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. MEMBER PROFILES & SUBSCRIBERS (Zero-Login Email + Optional Portal)
-- ----------------------------------------------------------------------------
create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  display_name text,
  member_sub_id text unique not null default ('zpl_' || encode(gen_random_bytes(6), 'hex')),
  tier text not null default 'free' check (tier in ('free', 'founding_legacy', 'standard_legacy')),
  source text not null default 'homepage',
  referral_code text unique not null default encode(gen_random_bytes(5), 'hex'),
  referred_by text,
  referral_count integer not null default 0,
  streak_days integer not null default 1,
  umbrella_tokens integer not null default 1,
  total_dollars_saved numeric(10,2) not null default 0.00,
  status text not null default 'active' check (status in ('active', 'unsubscribed')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. MEMBER PORTAL: SAVED/INTERESTED QUEUE, PASSED DEALS & TRACKED PURCHASES
-- ----------------------------------------------------------------------------
create table if not exists public.member_item_actions (
  id uuid primary key default gen_random_uuid(),
  subscriber_id uuid references public.subscribers(id) on delete cascade,
  drop_id uuid references public.daily_drops(id) on delete cascade,
  action_type text not null check (action_type in ('saved_queue', 'passed', 'clicked_buy', 'verified_purchase', 'manual_bought', 'returned')),
  price_at_action numeric(10,2),
  dollars_saved numeric(10,2) default 0.00,
  network_transaction_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(subscriber_id, drop_id, action_type)
);

-- ----------------------------------------------------------------------------
-- 4. OUTBOUND CLICKS, POLLS & RESTOCK WAITLIST
-- ----------------------------------------------------------------------------
create table if not exists public.outbound_clicks (
  id uuid primary key default gen_random_uuid(),
  drop_id uuid references public.daily_drops(id) on delete cascade,
  drop_slug text not null,
  merchant_name text not null,
  affiliate_network text not null,
  member_sub_id text,
  cta_slot text not null default 'buy_it_now',
  created_at timestamptz not null default now()
);

create table if not exists public.daily_verdicts (
  id uuid primary key default gen_random_uuid(),
  drop_id uuid references public.daily_drops(id) on delete cascade,
  visitor_fingerprint text not null,
  verdict text not null check (verdict in ('cop', 'tempted', 'pass')),
  created_at timestamptz not null default now(),
  unique(drop_id, visitor_fingerprint)
);

create table if not exists public.restock_waitlist (
  id uuid primary key default gen_random_uuid(),
  drop_id uuid references public.daily_drops(id) on delete cascade,
  email text not null,
  category text not null,
  created_at timestamptz not null default now(),
  unique(drop_id, email)
);

-- ----------------------------------------------------------------------------
-- 5. AFFILIATE COMMISSIONS, RETURNS & REVERSALS LEDGER (/admin)
-- ----------------------------------------------------------------------------
create table if not exists public.affiliate_transactions (
  id uuid primary key default gen_random_uuid(),
  network text not null check (network in ('AvantLink', 'Impact', 'Awin', 'CJ', 'Rakuten', 'Amazon', 'Direct')),
  external_tx_id text unique not null,
  merchant_name text not null,
  drop_slug text,
  member_sub_id text,
  order_amount numeric(10,2) not null,
  gross_commission numeric(10,2) not null,
  status text not null check (status in ('pending', 'approved', 'paid', 'reversed_return')),
  reversal_reason text,
  event_date timestamptz not null,
  payout_date timestamptz,
  synced_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 6. AI OPS & CUSTOMER SUPPORT CONCIERGE INBOX (/admin)
-- ----------------------------------------------------------------------------
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  sender_email text not null,
  subject text not null,
  message_body text not null,
  category text not null check (category in (
    'merchant_return_refund',
    'legacy_billing_cancel',
    'broken_deal_price_report',
    'brand_partnership_pitch',
    'general_question'
  )),
  ai_auto_reply text not null,
  status text not null default 'auto_resolved' check (status in ('auto_resolved', 'needs_founder_review', 'closed')),
  related_drop_slug text,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 7. STRIPE LEGACY MEMBERSHIPS & PHASE 2 TOMORROW'S TOSS-UP
-- ----------------------------------------------------------------------------
create table if not exists public.legacy_memberships (
  id uuid primary key default gen_random_uuid(),
  subscriber_id uuid unique references public.subscribers(id) on delete cascade,
  tier text not null default 'waitlist' check (tier in ('waitlist', 'founding_legacy', 'standard_legacy', 'canceled')),
  billing_interval text check (billing_interval in ('annual_39', 'monthly_499', 'annual_59', 'monthly_699')),
  locked_rate_cents integer,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  locked_forever boolean not null default true,
  current_period_end timestamptz,
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.toss_up_ballots (
  id uuid primary key default gen_random_uuid(),
  target_drop_date date not null,
  candidate_slot smallint not null check (candidate_slot in (1, 2, 3)),
  title text not null,
  category text not null,
  brand text not null,
  estimated_discount_pct numeric(5,2) not null,
  rating numeric(2,1) not null check (rating >= 4.0),
  review_count integer not null check (review_count >= 100),
  teaser_blurb text not null,
  vote_count integer not null default 0,
  unique(target_drop_date, candidate_slot)
);

-- Row Level Security policies
alter table public.daily_drops enable row level security;
alter table public.subscribers enable row level security;
alter table public.member_item_actions enable row level security;
alter table public.outbound_clicks enable row level security;
alter table public.daily_verdicts enable row level security;
alter table public.restock_waitlist enable row level security;

create policy "Public read live and archived drops" on public.daily_drops
  for select using (status in ('live', 'sold_out_failover', 'archived'));

create policy "Anon insert subscribers" on public.subscribers for insert with check (true);
create policy "Anon insert clicks" on public.outbound_clicks for insert with check (true);
create policy "Anon insert verdicts" on public.daily_verdicts for insert with check (true);
create policy "Anon insert waitlist" on public.restock_waitlist for insert with check (true);

-- Preview security baseline: sensitive tables remain service-role only until policies are audited.
alter table public.affiliate_transactions enable row level security;
alter table public.support_tickets enable row level security;
alter table public.legacy_memberships enable row level security;
alter table public.toss_up_ballots enable row level security;
