import type { LatLng, Place } from "./types";

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;
const CEBU_BBOX = "123.75,10.20,124.10,10.55";

function requireToken() {
  if (!MAPBOX_TOKEN) throw new Error("Missing VITE_MAPBOX_TOKEN");
  return MAPBOX_TOKEN;
}

// In-memory cache for route results, keyed by rounded coordinate pairs.
const routeCache = new Map<string, { distanceKm: number; geometry: LatLng[] }>();
function routeCacheKey(a: LatLng, b: LatLng) {
  return `${a.lat.toFixed(3)},${a.lng.toFixed(3)}|${b.lat.toFixed(3)},${b.lng.toFixed(3)}`;
}

type MapboxFeature = {
  place_name?: string;
  text?: string;
  center?: [number, number];
  place_type?: string[];
  context?: Array<{ id: string; text?: string }>;
  properties?: { address?: string };
};

function labelFromFeature(f: MapboxFeature): { label: string; detail: string } {
  const detail = f.place_name || f.text || "";
  const text = f.text || "";
  const ctx = f.context || [];
  const get = (prefix: string) => ctx.find((c) => c.id?.startsWith(prefix))?.text;
  const area = get("neighborhood") || get("locality") || get("place") || get("district") || get("region");
  const road = f.properties?.address ? `${text} ${f.properties.address}` : text;
  const label = road && area ? `${road}, ${area}` : (road || detail.split(",").slice(0, 2).join(",").trim());
  return { label, detail };
}

export async function searchPlaces(query: string): Promise<Place[]> {
  const token = requireToken();
  const url = new URL(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json`);
  url.searchParams.set("access_token", token);
  url.searchParams.set("limit", "6");
  url.searchParams.set("country", "ph");
  url.searchParams.set("bbox", CEBU_BBOX);
  url.searchParams.set("proximity", "123.8854,10.3157");
  url.searchParams.set("language", "en");
  url.searchParams.set("types", "poi,address");
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error("Search failed");
  const data = (await res.json()) as { features?: MapboxFeature[] };
  return (data.features || []).map((f) => {
    const { label, detail } = labelFromFeature(f);
    const [lng, lat] = f.center || [0, 0];
    return { label, detail, lat: Number(lat), lng: Number(lng) };
  });
}

export async function reverseGeocode(point: LatLng): Promise<string> {
  const token = MAPBOX_TOKEN;
  if (!token) return `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;
  const url = new URL(`https://api.mapbox.com/geocoding/v5/mapbox.places/${point.lng},${point.lat}.json`);
  url.searchParams.set("access_token", token);
  url.searchParams.set("limit", "1");
  url.searchParams.set("language", "en");
  // no types filter: allow POI/address/neighborhood results
  const res = await fetch(url.toString());
  if (!res.ok) return `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;
  const data = (await res.json()) as { features?: MapboxFeature[] };
  const f = data.features?.[0];
  if (!f) return `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;
  return labelFromFeature(f).label || `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;
}

export async function routeOsrm(a: LatLng, b: LatLng): Promise<{ distanceKm: number; geometry: LatLng[] }> {
  const key = routeCacheKey(a, b);
  const cached = routeCache.get(key);
  if (cached) return cached;

  const token = requireToken();
  const url = new URL(`https://api.mapbox.com/directions/v5/mapbox/driving/${a.lng},${a.lat};${b.lng},${b.lat}`);
  url.searchParams.set("access_token", token);
  url.searchParams.set("overview", "full");
  url.searchParams.set("geometries", "geojson");
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error("Routing failed");
  const data = (await res.json()) as { code: string; routes?: Array<{ distance: number; geometry: { coordinates: [number, number][] } }> };
  if (data.code !== "Ok" || !data.routes?.length) throw new Error("No route found");
  const r = data.routes[0];
  const result = { distanceKm: r.distance / 1000, geometry: r.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })) };
  routeCache.set(key, result);
  return result;
}
