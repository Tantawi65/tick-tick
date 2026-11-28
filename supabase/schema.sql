-- Study League PostgreSQL Schema for Supabase
-- Run this once in the Supabase SQL Editor before deploying to Vercel.

create table if not exists public.league_settings (
  id text primary key default 'default',
  league_name text not null default 'Study League',
  week_start_day smallint not null default 1 check (week_start_day between 0 and 6),
  timezone text not null default 'Africa/Cairo',
  scoring_mode text not null default 'auto' check (scoring_mode in ('auto', 'custom')),
  custom_points jsonb not null default '[8, 5, 3, 1, 0]'::jsonb,
  demo_mode boolean not null default false,
  reigning_champion_id text,
  last_synced_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.players (
  id text primary key,
  name text not null,
  initials text not null,
  color text not null,
  ticktick_token text,
  token_status text not null default 'none' check (token_status in ('none', 'connected', 'error', 'demo')),
  token_error text,
  all_time_trophies integer not null default 0,
  career_focus_seconds integer not null default 0,
  career_hat_tricks integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.seasons (
  id text primary key,
  week_number integer not null unique,
  starts_date text not null,
  ends_date text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null check (status in ('active', 'completed')),
  champion_player_id text,
  champion_name text,
  winning_points integer not null default 0,
  winning_focus_seconds integer not null default 0,
  finalized_standings jsonb not null default '[]'::jsonb,
  daily_breakdown jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_snapshots (
  season_id text not null references public.seasons(id) on delete cascade,
  player_id text not null references public.players(id) on delete cascade,
  date_key text not null,
  pomodoro_seconds integer not null default 0,
  timing_seconds integer not null default 0,
  net_focus_seconds integer not null default 0,
  daily_rank integer not null default 1,
  base_points integer not null default 0,
  hat_trick_bonus integer not null default 0,
  streak_bonus integer not null default 0,
  streak_days integer not null default 0,
  total_points integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (season_id, player_id, date_key)
);

-- Keep RLS enabled with no public anon policies: all reads/writes go securely through Next.js server routes using SUPABASE_SERVICE_ROLE_KEY so TickTick API tokens never touch the client.
alter table public.league_settings enable row level security;
alter table public.players enable row level security;
alter table public.seasons enable row level security;
alter table public.daily_snapshots enable row level security;

grant usage on schema public to service_role;
grant all on table public.league_settings to service_role;
grant all on table public.players to service_role;
grant all on table public.seasons to service_role;
grant all on table public.daily_snapshots to service_role;
