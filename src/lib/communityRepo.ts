import { supabase, isSupabaseConfigured } from "./supabase";
import type { CommunityReport } from "./community";
import { isActivePublicReport } from "./community";

type ReportRow = {
  id: string; type: CommunityReport["type"]; status: CommunityReport["status"]; title: string; description: string;
  lat: number; lng: number; location_label: string; area: string; route_id: string | null; direction: CommunityReport["direction"];
  suggested_draw_points: any; suggested_snapped_geometry: any; created_at: string; updated_at: string; resolved_at: string | null; expires_at: string | null;
};

function mapRow(r: ReportRow): CommunityReport {
  return {
    id: r.id, type: r.type, status: r.status, title: r.title ?? "", description: r.description ?? "", lat: r.lat, lng: r.lng,
    locationLabel: r.location_label ?? "", area: r.area ?? "", routeId: r.route_id, direction: r.direction,
    suggestedDrawPoints: r.suggested_draw_points ?? null, suggestedSnappedGeometry: r.suggested_snapped_geometry ?? null,
    createdAt: r.created_at, updatedAt: r.updated_at, resolvedAt: r.resolved_at, expiresAt: r.expires_at,
  };
}

export async function loadPublicReports(): Promise<CommunityReport[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase.from("community_reports_public").select("*").order("created_at", { ascending: false }).limit(200);
  if (error || !data) return [];
  return (data as ReportRow[]).map(mapRow).filter(isActivePublicReport);
}

export async function loadRouteAlerts(routeId: string): Promise<CommunityReport[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase.from("community_reports_public").select("*").eq("route_id", routeId).order("created_at", { ascending: false }).limit(20);
  if (error || !data) return [];
  return (data as ReportRow[]).map(mapRow).filter(isActivePublicReport);
}

export async function loadAdminReports(): Promise<CommunityReport[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase.from("community_reports").select("*").order("created_at", { ascending: false }).limit(200);
  if (error || !data) return [];
  return (data as ReportRow[]).map(mapRow);
}

export async function createCommunityReport(input: {
  type: CommunityReport["type"]; description: string; lat: number; lng: number; locationLabel: string; area: string;
  routeId?: string | null; direction?: CommunityReport["direction"]; suggestedDrawPoints?: any; suggestedSnappedGeometry?: any;
}): Promise<void> {
  if (!isSupabaseConfigured) throw new Error("Supabase is not configured.");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Please sign in to submit a report.");
  const expiresAt = (input.type === "flood" || input.type === "congestion") ? new Date(Date.now() + 24*60*60*1000).toISOString() : null;
  const payload = {
    type: input.type,
    status: "unverified",
    title: "",
    description: input.description,
    lat: input.lat,
    lng: input.lng,
    location_label: input.locationLabel,
    area: input.area,
    route_id: input.routeId || null,
    direction: input.direction || "unknown",
    suggested_draw_points: input.suggestedDrawPoints ?? null,
    suggested_snapped_geometry: input.suggestedSnappedGeometry ?? null,
    reporter_user_id: user.id,
    expires_at: expiresAt,
  };
  const { error } = await supabase.from("community_reports").insert(payload);
  if (error) throw error;
}
