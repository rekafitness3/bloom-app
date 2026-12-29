-- BLOOM: 75-day challenge tracker
-- Run this once in Supabase SQL Editor for the BLOOM project.

create table if not exists public.challenge_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  start_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.challenge_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_date date not null,
  diet_completed boolean not null default false,
  workout_one_completed boolean not null default false,
  workout_two_completed boolean not null default false,
  outdoor_workout_completed boolean not null default false,
  water_completed boolean not null default false,
  reading_completed boolean not null default false,
  progress_photo_completed boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, challenge_date)
);

alter table public.challenge_settings enable row level security;
alter table public.challenge_days enable row level security;

drop policy if exists "Users can view their own challenge settings" on public.challenge_settings;
create policy "Users can view their own challenge settings"
  on public.challenge_settings for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own challenge settings" on public.challenge_settings;
create policy "Users can insert their own challenge settings"
  on public.challenge_settings for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own challenge settings" on public.challenge_settings;
create policy "Users can update their own challenge settings"
  on public.challenge_settings for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can view their own challenge days" on public.challenge_days;
create policy "Users can view their own challenge days"
  on public.challenge_days for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own challenge days" on public.challenge_days;
create policy "Users can insert their own challenge days"
  on public.challenge_days for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own challenge days" on public.challenge_days;
create policy "Users can update their own challenge days"
  on public.challenge_days for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own challenge days" on public.challenge_days;
create policy "Users can delete their own challenge days"
  on public.challenge_days for delete
  using (auth.uid() = user_id);

create index if not exists challenge_days_user_date_idx
  on public.challenge_days (user_id, challenge_date desc);
