-- Daily drop reels: one 9:16 MP4 link per staged candidate. Server-only.
create table if not exists public.drop_reels (
  candidate_id uuid primary key references public.drop_candidates(id) on delete cascade,
  drop_date date not null,
  reel_url text not null,
  method text not null check (method in ('ai_motion', 'photo_push_in')),
  ai_job_id text,
  created_at timestamptz not null default now()
);
alter table public.drop_reels enable row level security;
revoke all on public.drop_reels from anon, authenticated;
