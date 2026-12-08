-- FareWise security + data tables (apply in the FareWise Supabase project)
-- Review before running. Uses service role / SQL editor.

create table if not exists public.otp_rate_limits (
  key text primary key,
  count integer not null default 0,
  reset_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.otp_jti (
  jti text primary key,
  purpose text not null,
  email text not null,
  used_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists otp_jti_expires_at_idx on public.otp_jti (expires_at);

alter table public.otp_rate_limits enable row level security;
alter table public.otp_jti enable row level security;

-- No policies: only service role (server-side) should access these tables.

-- Expected app tables (create if missing). Adjust types as needed.
create table if not exists public.trips (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  origin text not null,
  destination text not null,
  distance_km numeric not null default 0,
  vehicle_type text not null,
  passenger_type text not null,
  fare numeric not null default 0,
  amount_paid numeric not null default 0,
  route_code text,
  route_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.budgets (
  user_id uuid not null references auth.users(id) on delete cascade,
  period text not null check (period in ('daily','weekly','monthly')),
  amount numeric not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, period)
);

alter table public.trips enable row level security;
alter table public.budgets enable row level security;

-- Least-privilege RLS: users can access only their own rows.
drop policy if exists "trips_select_own" on public.trips;
create policy "trips_select_own" on public.trips for select to authenticated using (user_id = auth.uid());
drop policy if exists "trips_insert_own" on public.trips;
create policy "trips_insert_own" on public.trips for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "trips_update_own" on public.trips;
create policy "trips_update_own" on public.trips for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "trips_delete_own" on public.trips;
create policy "trips_delete_own" on public.trips for delete to authenticated using (user_id = auth.uid());

drop policy if exists "budgets_select_own" on public.budgets;
create policy "budgets_select_own" on public.budgets for select to authenticated using (user_id = auth.uid());
drop policy if exists "budgets_insert_own" on public.budgets;
create policy "budgets_insert_own" on public.budgets for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "budgets_update_own" on public.budgets;
create policy "budgets_update_own" on public.budgets for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "budgets_delete_own" on public.budgets;
create policy "budgets_delete_own" on public.budgets for delete to authenticated using (user_id = auth.uid());


-- Grants (required for PostgREST/Supabase client access)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.trips to authenticated;
grant select, insert, update, delete on public.budgets to authenticated;
