-- Awin programmes Zopli has a relationship with, synced from the Awin
-- Publisher API. Server-only: the /go redirect reads it with the service key
-- to turn a store link into an Awin tracking link when that store has
-- approved Zopli.
create table if not exists public.awin_programmes (
  advertiser_id bigint primary key,
  name text not null,
  display_url text,
  domains text[] not null default '{}',
  relationship text not null,
  primary_region text,
  currency text,
  logo_url text,
  synced_at timestamptz not null default now()
);
alter table public.awin_programmes enable row level security;
revoke all on public.awin_programmes from anon, authenticated;

-- One row per outside integration: when it last synced and how it went.
create table if not exists public.integration_syncs (
  name text primary key,
  synced_at timestamptz not null default now(),
  ok boolean not null,
  detail jsonb not null default '{}'::jsonb
);
alter table public.integration_syncs enable row level security;
revoke all on public.integration_syncs from anon, authenticated;
