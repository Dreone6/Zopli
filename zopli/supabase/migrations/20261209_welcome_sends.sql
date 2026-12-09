-- Welcome series tracking: one row per subscriber per welcome step.
-- Step 1 is the instant "You're in" email; steps 2 and 3 ride inside the
-- day-3 and day-7 morning drop emails. Server-only (service role).
create table if not exists public.welcome_sends (
  subscriber_id uuid not null references public.subscribers(id) on delete cascade,
  step smallint not null check (step between 1 and 3),
  channel text not null default 'email' check (channel in ('email', 'daily_block')),
  sent_at timestamptz not null default now(),
  primary key (subscriber_id, step)
);

alter table public.welcome_sends enable row level security;
revoke all on public.welcome_sends from anon, authenticated;

comment on table public.welcome_sends is
  'Welcome series log. Written by /api/welcome and the daily email cron with the service role key.';
