import { supabase, isSupabaseConfigured } from "./supabase";
import { ALL_ROUTES, type TransitRoute } from "./routes";

type RouteRow = {
  id: string; code: string; name: string; area: TransitRoute["area"]; route_kind: TransitRoute["routeKind"]; vehicle_type: TransitRoute["vehicleType"]; is_active: boolean; one_way: boolean; notes: string; source_url: string;
};

export async function loadRoutes(): Promise<TransitRoute[]> {
  if (!isSupabaseConfigured) return ALL_ROUTES;
  const { data, error } = await supabase.from("routes").select("id,code,name,area,route_kind,vehicle_type,is_active,one_way,notes,source_url").eq("is_active", true).order("code");
  if (error || !data?.length) return ALL_ROUTES;
  return (data as RouteRow[]).map((r) => ({
    id: r.id,
    code: r.code,
    name: r.name,
    routeKind: r.route_kind,
    vehicleType: r.vehicle_type,
    area: r.area,
    keyStops: [],
    origin: "",
    destination: "",
    notes: r.notes ?? "",
    sourceUrl: r.source_url ?? "",
    active: r.is_active ? "active_or_inactive" : "unknown",
    oneWay: !!r.one_way,
  }));
}


export type RoutePathRow = { route_id: string; direction: "outbound" | "inbound"; draw_points: any; snapped_geometry: any; snap_status: "snapped"|"fallback_unsnapped" };

export async function loadAdminRoutes(): Promise<TransitRoute[]> {
  if (!isSupabaseConfigured) return ALL_ROUTES;
  const { data, error } = await supabase.from("routes").select("id,code,name,area,route_kind,vehicle_type,is_active,one_way,notes,source_url").order("code");
  if (error || !data) return ALL_ROUTES;
  return (data as RouteRow[]).map((r) => ({
    id: r.id, code: r.code, name: r.name, routeKind: r.route_kind, vehicleType: r.vehicle_type, area: r.area,
    keyStops: [], origin: "", destination: "", notes: r.notes ?? "", sourceUrl: r.source_url ?? "", active: r.is_active ? "active_or_inactive" : "unknown", oneWay: !!r.one_way,
  }));
}

export async function saveRoute(input: { id?: string; code: string; name: string; area: TransitRoute["area"]; vehicleType: TransitRoute["vehicleType"]; notes: string; sourceUrl: string; oneWay: boolean; isActive: boolean; }, userId: string): Promise<string> {
  if (!isSupabaseConfigured) throw new Error("Supabase is not configured.");
  const payload = { code: input.code.trim(), name: input.name.trim(), area: input.area, route_kind: "jeepney", vehicle_type: input.vehicleType, notes: input.notes, source_url: input.sourceUrl, one_way: input.oneWay, is_active: input.isActive, updated_by: userId, updated_at: new Date().toISOString() };
  if (input.id) {
    const { error } = await supabase.from("routes").update(payload).eq("id", input.id);
    if (error) throw error;
    return input.id;
  }
  const { data, error } = await supabase.from("routes").insert({ ...payload, created_by: userId }).select("id").single();
  if (error || !data) throw error || new Error("Failed to create route");
  return data.id as string;
}

export async function saveRoutePath(routeId: string, direction: "outbound"|"inbound", drawPoints: {lat:number;lng:number}[], snapped: {lat:number;lng:number}[], snapStatus: "snapped"|"fallback_unsnapped") {
  if (!isSupabaseConfigured) throw new Error("Supabase is not configured.");
  const payload = {
    route_id: routeId,
    direction,
    draw_points: drawPoints,
    snapped_geometry: { type: "LineString", coordinates: snapped.map(p => [p.lng, p.lat]) },
    snap_status: snapStatus,
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from("route_paths").upsert(payload, { onConflict: "route_id,direction" });
  if (error) throw error;
}

export async function loadRoutePaths(routeId: string): Promise<RoutePathRow[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase.from("route_paths").select("route_id,direction,draw_points,snapped_geometry,snap_status").eq("route_id", routeId);
  if (error || !data) return [];
  return data as RoutePathRow[];
}

export async function deleteRoute(routeId: string): Promise<void> {
  if (!isSupabaseConfigured) throw new Error("Supabase is not configured.");
  const { error } = await supabase.from("routes").delete().eq("id", routeId);
  if (error) throw error;
}
