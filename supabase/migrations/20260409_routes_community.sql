-- Routes + community reports (FareWise capstone)
-- Admin-mapped jeepney routes (inbound/outbound paths) and commuter community reports.

create extension if not exists "pgcrypto";

-- Routes (admin-managed)
create table if not exists public.routes (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  name text not null,
  area text not null check (area in ('Cebu City', 'Mandaue City', 'Mactan Island')),
  route_kind text not null default 'jeepney',
  vehicle_type text not null default 'traditional_jeepney',
  is_active boolean not null default true,
  one_way boolean not null default false,
  notes text not null default '',
  source_url text not null default '',
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists routes_code_area_uidx on public.routes (code, area);
create index if not exists routes_active_area_code_idx on public.routes (is_active, area, code);

-- Drawn/snapped path per direction
create table if not exists public.route_paths (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes(id) on delete cascade,
  direction text not null check (direction in ('outbound', 'inbound')),
  draw_points jsonb not null default '[]'::jsonb,
  snapped_geometry jsonb not null default '{"type":"LineString","coordinates":[]}'::jsonb,
  snap_status text not null default 'fallback_unsnapped' check (snap_status in ('snapped', 'fallback_unsnapped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (route_id, direction)
);

create index if not exists route_paths_route_id_idx on public.route_paths (route_id);

-- Community reports (flood/congestion/route suggestions & corrections)
create table if not exists public.community_reports (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('flood', 'congestion', 'route_suggestion', 'route_correction')),
  status text not null default 'unverified' check (status in ('unverified', 'verified', 'resolved', 'dismissed', 'applied', 'hidden', 'expired')),
  title text not null default '',
  description text not null,
  lat double precision not null,
  lng double precision not null,
  location_label text not null default '',
  area text not null default '',
  route_id uuid references public.routes(id) on delete set null,
  direction text check (direction in ('outbound', 'inbound', 'unknown')),
  suggested_draw_points jsonb,
  suggested_snapped_geometry jsonb,
  reporter_user_id uuid not null references auth.users(id) on delete cascade,
  admin_note text not null default '',
  dismiss_reason text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  expires_at timestamptz
);

create index if not exists community_reports_status_type_created_idx on public.community_reports (status, type, created_at desc);
create index if not exists community_reports_route_idx on public.community_reports (route_id);
create index if not exists community_reports_expires_idx on public.community_reports (expires_at);

alter table public.routes enable row level security;
alter table public.route_paths enable row level security;
alter table public.community_reports enable row level security;

-- routes: public can read active routes; admins can manage
DROP POLICY IF EXISTS "routes_read_public" ON public.routes;
CREATE POLICY "routes_read_public" ON public.routes
FOR SELECT TO anon, authenticated
USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "routes_admin_insert" ON public.routes;
CREATE POLICY "routes_admin_insert" ON public.routes
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "routes_admin_update" ON public.routes;
CREATE POLICY "routes_admin_update" ON public.routes
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "routes_admin_delete" ON public.routes;
CREATE POLICY "routes_admin_delete" ON public.routes
FOR DELETE TO authenticated
USING (public.is_admin());

-- route_paths: public can read paths for visible routes; admins manage
DROP POLICY IF EXISTS "route_paths_read_public" ON public.route_paths;
CREATE POLICY "route_paths_read_public" ON public.route_paths
FOR SELECT TO anon, authenticated
USING (
  exists (
    select 1 from public.routes r
    where r.id = route_id and (r.is_active = true or public.is_admin())
  )
);

DROP POLICY IF EXISTS "route_paths_admin_insert" ON public.route_paths;
CREATE POLICY "route_paths_admin_insert" ON public.route_paths
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "route_paths_admin_update" ON public.route_paths;
CREATE POLICY "route_paths_admin_update" ON public.route_paths
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "route_paths_admin_delete" ON public.route_paths;
CREATE POLICY "route_paths_admin_delete" ON public.route_paths
FOR DELETE TO authenticated
USING (public.is_admin());

-- community_reports: reporter inserts own; admin reads/updates all.
-- Public reads should use the safe view below (no reporter_user_id).
DROP POLICY IF EXISTS "community_reports_insert_own" ON public.community_reports;
CREATE POLICY "community_reports_insert_own" ON public.community_reports
FOR INSERT TO authenticated
WITH CHECK (reporter_user_id = auth.uid());

DROP POLICY IF EXISTS "community_reports_select_admin" ON public.community_reports;
CREATE POLICY "community_reports_select_admin" ON public.community_reports
FOR SELECT TO authenticated
USING (public.is_admin() OR reporter_user_id = auth.uid());

DROP POLICY IF EXISTS "community_reports_update_admin" ON public.community_reports;
CREATE POLICY "community_reports_update_admin" ON public.community_reports
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "community_reports_delete_admin" ON public.community_reports;
CREATE POLICY "community_reports_delete_admin" ON public.community_reports
FOR DELETE TO authenticated
USING (public.is_admin());

-- Public-safe view (anonymous labels only, no reporter_user_id)
create or replace view public.community_reports_public as
select
  id, type, status, title, description, lat, lng, location_label, area,
  route_id, direction, suggested_draw_points, suggested_snapped_geometry,
  created_at, updated_at, resolved_at, expires_at
from public.community_reports
where status in ('unverified', 'verified', 'resolved', 'applied', 'expired');

grant select on public.routes to anon, authenticated;
grant insert, update, delete on public.routes to authenticated;
grant select on public.route_paths to anon, authenticated;
grant insert, update, delete on public.route_paths to authenticated;
grant insert on public.community_reports to authenticated;
grant select, update, delete on public.community_reports to authenticated;
grant select on public.community_reports_public to anon, authenticated;

-- Seed the 3 known routes (no paths yet; admin draws in Route Editor)
insert into public.routes (code, name, area, route_kind, vehicle_type, is_active, one_way, notes, source_url)
values
  ('25', '25 - Liloan to Foodland (Banilad Flyover)', 'Mandaue City', 'jeepney', 'traditional_jeepney', true, false, 'Well-known Mandaue route. Draw inbound/outbound path in Admin Route Editor.', 'https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0'),
  ('04L', '04L - Lahug to SM City Cebu', 'Cebu City', 'jeepney', 'traditional_jeepney', true, false, 'Well-known Cebu City route. Draw inbound/outbound path in Admin Route Editor.', 'https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0'),
  ('23', '23 - Punta Engano to Parkmall', 'Mactan Island', 'jeepney', 'traditional_jeepney', true, false, 'Well-known Mactan route. Endpoint/variant may need verification. Draw inbound/outbound path in Admin Route Editor.', 'https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0')
on conflict (code, area) do nothing;
