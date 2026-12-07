-- FareWise Metro Cebu — Supabase schema
-- Run this in the Supabase SQL Editor, then set RLS as shown.

-- Enable uuid extension if needed
create extension if not exists "uuid-ossp";

-- Profiles: one row per authenticated user, keyed on auth.users.id
create table if not exists public.profiles (
  id uuid references auth.users not null primary key,
  name text,
  email text,
  created_at timestamptz default now()
);

-- Trips: logged commute trips (fare check -> log trip)
create table if not exists public.trips (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  created_at timestamptz default now(),
  origin text not null,
  destination text not null,
  distance_km double precision not null,
  vehicle_type text not null,
  passenger_type text not null,
  fare double precision not null,
  amount_paid double precision not null,
  route_code text,
  route_name text
);

-- Budgets: one budget row per user per period type
create table if not exists public.budgets (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  period text not null default 'daily',
  amount double precision not null default 150,
  updated_at timestamptz default now(),
  unique (user_id, period)
);

-- Indexes for common queries
create index if not exists trips_user_id_idx on public.trips(user_id);
create index if not exists trips_created_at_idx on public.trips(created_at desc);
create index if not exists budgets_user_id_idx on public.budgets(user_id);

-- Row Level Security: users can only see/modify their own rows
alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.budgets enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

create policy "trips_select_own" on public.trips
  for select using (auth.uid() = user_id);
create policy "trips_insert_own" on public.trips
  for insert with check (auth.uid() = user_id);
create policy "trips_update_own" on public.trips
  for update using (auth.uid() = user_id);
create policy "trips_delete_own" on public.trips
  for delete using (auth.uid() = user_id);

create policy "budgets_select_own" on public.budgets
  for select using (auth.uid() = user_id);
create policy "budgets_insert_own" on public.budgets
  for insert with check (auth.uid() = user_id);
create policy "budgets_update_own" on public.budgets
  for update using (auth.uid() = user_id);
create policy "budgets_delete_own" on public.budgets
  for delete using (auth.uid() = user_id);

-- Helper: create a profile row whenever a new user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, email)
  values (new.id, new.raw_user_meta_data->>'name', new.email);
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();
