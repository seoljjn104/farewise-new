-- FareWise Metro Cebu — Tariff management migration
-- Creates a tariffs table so fare matrices can be managed without code deploys,
-- and an audit_log table to track changes to trips, budgets, and tariffs.

create extension if not exists "uuid-ossp";

-- Tariffs: one row per vehicle type, versioned by effective date.
create table if not exists public.tariffs (
  id uuid default uuid_generate_v4() primary key,
  vehicle_type text not null check (vehicle_type in ('traditional_jeepney', 'modern_jeepney')),
  label text not null,
  base_km double precision not null default 4,
  base_fare double precision not null default 14,
  per_km_rate double precision not null default 2.0,
  discount_rate double precision not null default 0.2,
  source_url text,
  effective_date date,
  note text,
  is_active boolean not null default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (vehicle_type, is_active) -- only one active tariff per vehicle type
);

-- Index for fast lookup by vehicle type.
create index if not exists tariffs_vehicle_type_idx on public.tariffs(vehicle_type);
create index if not exists tariffs_active_idx on public.tariffs(is_active);

-- Row Level Security: public can read, only admins write.
alter table public.tariffs enable row level security;

create policy "tariffs_select_public" on public.tariffs
  for select using (true);
create policy "tariffs_insert_admin" on public.tariffs
  for insert with check (auth.jwt() ->> 'role' = 'admin');
create policy "tariffs_update_admin" on public.tariffs
  for update using (auth.jwt() ->> 'role' = 'admin');
create policy "tariffs_delete_admin" on public.tariffs
  for delete using (auth.jwt() ->> 'role' = 'admin');

-- Seed default tariffs matching DEFAULT_TARIFFS in src/lib/fare.ts.
insert into public.tariffs (id, vehicle_type, label, base_km, base_fare, per_km_rate, discount_rate, source_url, effective_date, note, is_active)
values
  ('00000000-0000-0000-0000-000000000001', 'traditional_jeepney', 'Traditional Jeepney', 4, 14, 2.0, 0.2,
   'https://www.pna.gov.ph/articles/1284951', '2026-03-20', 'Seed values from reported LTFRB 2026 matrix. Verify in admin before production use. Succeeding km rounded up.', true)
on conflict (vehicle_type, is_active) do nothing;

insert into public.tariffs (id, vehicle_type, label, base_km, base_fare, per_km_rate, discount_rate, source_url, effective_date, note, is_active)
values
  ('00000000-0000-0000-0000-000000000002', 'modern_jeepney', 'Modern Jeepney', 4, 17, 2.4, 0.2,
   'https://www.rappler.com/newsbreak/iq/fare-increase-jeepneys-buses-ride-hailing-philippines-march-19-2026/', '2026-03-20', 'Seed values from reported LTFRB 2026 matrix. Verify in admin before production use. Succeeding km rounded up.', true)
on conflict (vehicle_type, is_active) do nothing;

-- Audit log: track changes to trips, budgets, and tariffs for accountability.
create table if not exists public.audit_log (
  id uuid default uuid_generate_v4() primary key,
  action text not null, -- 'create' | 'update' | 'delete'
  entity_type text not null, -- 'trip' | 'budget' | 'tariff'
  entity_id text not null,
  user_id uuid references auth.users,
  old_values jsonb,
  new_values jsonb,
  created_at timestamptz default now()
);

create index if not exists audit_log_entity_idx on public.audit_log(entity_type, entity_id);
create index if not exists audit_log_created_at_idx on public.audit_log(created_at desc);

alter table public.audit_log enable row level security;

create policy "audit_log_select_own" on public.audit_log
  for select using (auth.uid() = user_id);
create policy "audit_log_insert_own" on public.audit_log
  for insert with check (auth.uid() = user_id);
