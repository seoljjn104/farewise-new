import type { LatLng } from "./types";

export async function snapPathToRoads(points: LatLng[]): Promise<{ snapped: LatLng[]; status: "snapped" | "fallback_unsnapped" }> {
  if (points.length < 2) return { snapped: points, status: "fallback_unsnapped" };
  const token = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;
  if (!token) return { snapped: points, status: "fallback_unsnapped" };
  // Mapbox Map Matching expects "lng,lat;lng,lat"
  const coords = points.map((p) => `${p.lng},${p.lat}`).join(";");
  const radiuses = points.map(() => "25").join(";");
  const url = `https://api.mapbox.com/matching/v5/mapbox/driving/${coords}?geometries=geojson&overview=full&radiuses=${radiuses}&access_token=${token}`;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("match failed");
    const data = await res.json();
    const geom = data?.matchings?.[0]?.geometry?.coordinates as [number, number][] | undefined;
    if (!geom?.length) throw new Error("no geometry");
    return { snapped: geom.map(([lng, lat]) => ({ lat, lng })), status: "snapped" };
  } catch {
    // Fallback to unsnapped drawn line so the feature still works.
    return { snapped: points, status: "fallback_unsnapped" };
  }
}
