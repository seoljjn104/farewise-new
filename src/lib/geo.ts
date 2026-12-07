import type { LatLng, Place } from "./types";

const NOMINATIM_HEADERS = {
  Accept: "application/json",
  "User-Agent": "FareWise/1.0 (https://farewise.example; contact@example.com)",
};

// In-memory cache for OSRM route results, keyed by rounded coordinate pairs.
// Prevents repeated OSRM calls when the user drags a pin back and forth.
const routeCache = new Map<string, { distanceKm: number; geometry: LatLng[] }>();
function routeCacheKey(a: LatLng, b: LatLng) {
  return `${a.lat.toFixed(3)},${a.lng.toFixed(3)}|${b.lat.toFixed(3)},${b.lng.toFixed(3)}`;
}

export async function searchPlaces(query: string): Promise<Place[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "6");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("countrycodes", "ph");
  // Restrict results to the Metro Cebu bounding box so users can't get fares
  // outside the app's coverage area.
  url.searchParams.set("viewbox", "123.75,10.20,124.10,10.55");
  url.searchParams.set("bounded", "1");
  const res = await fetch(url.toString(), { headers: NOMINATIM_HEADERS });
  if (!res.ok) throw new Error("Search failed");
  const data = (await res.json()) as Array<{ display_name: string; lat: string; lon: string; name?: string; address?: Record<string, string> }>;
  return data.map((d) => {
    const a = d.address || {};
    const road = a.road || a.amenity || a.building || d.name;
    const area = a.neighbourhood || a.suburb || a.village || a.city_district || a.city || a.town || a.municipality;
    const label = road ? (area ? `${road}, ${area}` : road) : d.display_name.split(",").slice(0, 2).join(",").trim();
    return { label, detail: d.display_name, lat: Number(d.lat), lng: Number(d.lon) };
  });
}

export async function reverseGeocode(point: LatLng): Promise<string> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("lat", String(point.lat));
  url.searchParams.set("lon", String(point.lng));
  url.searchParams.set("zoom", "18");
  url.searchParams.set("addressdetails", "1");
  const res = await fetch(url.toString(), { headers: NOMINATIM_HEADERS });
  if (!res.ok) return `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;
  const data = (await res.json()) as { display_name?: string; name?: string; address?: Record<string, string> };
  const a = data.address || {};
  const road = a.road || a.amenity || a.building || data.name;
  const area = a.neighbourhood || a.suburb || a.village || a.city_district || a.city || a.town || a.municipality;
  if (road && area) return `${road}, ${area}`;
  if (road) return road;
  return data.display_name?.split(",").slice(0, 2).join(",").trim() || `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;
}

export async function routeOsrm(a: LatLng, b: LatLng): Promise<{ distanceKm: number; geometry: LatLng[] }> {
  const key = routeCacheKey(a, b);
  const cached = routeCache.get(key);
  if (cached) return cached;

  const url = `https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Routing failed");
  const data = (await res.json()) as { code: string; routes?: Array<{ distance: number; geometry: { coordinates: [number, number][] } }> };
  if (data.code !== "Ok" || !data.routes?.length) throw new Error("No route found");
  const r = data.routes[0];
  const result = { distanceKm: r.distance / 1000, geometry: r.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })) };
  routeCache.set(key, result);
  return result;
}
