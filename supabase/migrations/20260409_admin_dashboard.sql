-- Admin dashboard foundation (FareWise)
-- Run in Supabase SQL editor if not applied automatically.

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','user')),
  created_at timestamptz not null default now()
);

create table if not exists public.fare_rates (
  id uuid primary key default gen_random_uuid(),
  vehicle_type text not null unique,
  base_fare numeric not null check (base_fare >= 0),
  included_km numeric not null check (included_km >= 0),
  per_km numeric not null check (per_km >= 0),
  discount_percent numeric not null default 0 check (discount_percent >= 0 and discount_percent <= 100),
  is_active boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

create table if not exists public.admin_audit_logs (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id),
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;
alter table public.fare_rates enable row level security;
alter table public.admin_audit_logs enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = auth.uid() and ur.role = 'admin'
  );
$$;

-- user_roles: users can read their own role; admins can read all
drop policy if exists "user_roles_read_own" on public.user_roles;
create policy "user_roles_read_own" on public.user_roles
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

-- no client-side inserts/updates/deletes for roles (manage via SQL/dashboard)

-- fare_rates: readable by anyone (public fare info), writable by admins only
drop policy if exists "fare_rates_read_all" on public.fare_rates;
create policy "fare_rates_read_all" on public.fare_rates
for select to anon, authenticated
using (true);

drop policy if exists "fare_rates_admin_insert" on public.fare_rates;
create policy "fare_rates_admin_insert" on public.fare_rates
for insert to authenticated
with check (public.is_admin());

drop policy if exists "fare_rates_admin_update" on public.fare_rates;
create policy "fare_rates_admin_update" on public.fare_rates
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "fare_rates_admin_delete" on public.fare_rates;
create policy "fare_rates_admin_delete" on public.fare_rates
for delete to authenticated
using (public.is_admin());

-- audit logs: admins can read; admins can insert their own actions
drop policy if exists "admin_audit_logs_read_admin" on public.admin_audit_logs;
create policy "admin_audit_logs_read_admin" on public.admin_audit_logs
for select to authenticated
using (public.is_admin());

drop policy if exists "admin_audit_logs_insert_admin" on public.admin_audit_logs;
create policy "admin_audit_logs_insert_admin" on public.admin_audit_logs
for insert to authenticated
with check (public.is_admin() and actor_user_id = auth.uid());

grant select on public.user_roles to authenticated;
grant select on public.fare_rates to anon, authenticated;
grant insert, update, delete on public.fare_rates to authenticated;
grant select, insert on public.admin_audit_logs to authenticated;

-- Seed default jeepney rate if missing
insert into public.fare_rates (vehicle_type, base_fare, included_km, per_km, discount_percent, is_active)
values ('jeepney', 13, 4, 1.8, 20, true)
on conflict (vehicle_type) do nothing;
