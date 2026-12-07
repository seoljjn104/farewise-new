import type { LatLng, Place } from "./types";

export async function searchPlaces(query: string): Promise<Place[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "6");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("countrycodes", "ph");
  // Metro Cebu-ish bounding box
  url.searchParams.set("viewbox", "123.75,10.20,124.10,10.55");
  url.searchParams.set("bounded", "0");
  const res = await fetch(url.toString(), { headers: { Accept: "application/json" } });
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
  const res = await fetch(url.toString(), { headers: { Accept: "application/json" } });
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
  const url = `https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Routing failed");
  const data = (await res.json()) as { code: string; routes?: Array<{ distance: number; geometry: { coordinates: [number, number][] } }> };
  if (data.code !== "Ok" || !data.routes?.length) throw new Error("No route found");
  const r = data.routes[0];
  return { distanceKm: r.distance / 1000, geometry: r.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })) };
}
