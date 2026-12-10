export type RouteArea = "Mandaue City" | "Cebu City" | "Mactan Island";
export type RouteKind = "jeepney" | "bus";

export type TransitRoute = {
  id: string;
  code: string;
  name: string;
  routeKind: RouteKind;
  vehicleType: "bus" | "traditional_jeepney" | "modern_jeepney";
  area: RouteArea;
  keyStops: string[];
  origin: string;
  destination: string;
  notes: string;
  sourceUrl: string;
  active: "active_or_inactive" | "unknown";
  oneWay?: boolean;
};

export const ROUTE_SOURCES = {
  "mandaue": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
  "cebuCity": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
  "mactan": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0"
} as const;

export const MANDAUE_ROUTES: TransitRoute[] = [
  {
    id: "mandaue-city-25",
    code: "25",
    name: "25 - Liloan to Foodland (Banilad Flyover)",
    routeKind: "jeepney",
    vehicleType: "traditional_jeepney",
    area: "Mandaue City",
    keyStops: [],
    origin: "Liloan",
    destination: "Foodland (Banilad Flyover)",
    notes: "Well-known Mandaue/North Cebu route kept for now. Stops/variant details may need verification.",
    sourceUrl: ROUTE_SOURCES.mandaue,
    active: "active_or_inactive"
  }
];

export const CEBU_CITY_ROUTES: TransitRoute[] = [
  {
    id: "cebu-city-04l",
    code: "04L",
    name: "04L - Lahug to SM City Cebu",
    routeKind: "jeepney",
    vehicleType: "traditional_jeepney",
    area: "Cebu City",
    keyStops: [],
    origin: "Lahug",
    destination: "SM City Cebu",
    notes: "Well-known Cebu City route kept for now. Stops/variant details may need verification.",
    sourceUrl: ROUTE_SOURCES.cebuCity,
    active: "active_or_inactive"
  }
];

export const MACTAN_ROUTES: TransitRoute[] = [
  {
    id: "mactan-island-23",
    code: "23",
    name: "23 - Punta Engaño to Parkmall",
    routeKind: "jeepney",
    vehicleType: "traditional_jeepney",
    area: "Mactan Island",
    keyStops: [],
    origin: "Punta Engaño",
    destination: "Parkmall",
    notes: "Well-known Mactan route kept for now. Endpoint/variant details may need verification (CBS lists Makro).",
    sourceUrl: ROUTE_SOURCES.mactan,
    active: "active_or_inactive"
  }
];

export const ALL_ROUTES: TransitRoute[] = [
  ...MANDAUE_ROUTES,
  ...CEBU_CITY_ROUTES,
  ...MACTAN_ROUTES,
];

export function suggestRoutes(routes: TransitRoute[], origin: string, destination: string, limit = 3): TransitRoute[] {
  const hay = (s: string) => s.toLowerCase();
  const o = hay(origin);
  const d = hay(destination);
  const tokens = (s: string) => hay(s).split(/[^a-z0-9]+/).filter(Boolean);
  const oTokens = tokens(origin);
  const dTokens = tokens(destination);

  function score(route: TransitRoute): number {
    let s = 0;
    const name = hay(route.name);
    const stops = route.keyStops.map(hay);
    const all = [name, ...stops];

    if (o && all.some((x) => x.includes(o))) s += 3;
    if (d && all.some((x) => x.includes(d))) s += 3;
    for (const t of oTokens) if (t.length > 2 && all.some((x) => x.includes(t))) s += 1;
    for (const t of dTokens) if (t.length > 2 && all.some((x) => x.includes(t))) s += 1;
    if (o && d && all.some((x) => x.includes(o)) && all.some((x) => x.includes(d))) s += 4;
    if (route.active === "active_or_inactive") s += 0.2;
    return s;
  }

  return routes
    .map((r) => ({ r, s: score(r) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.r.code.localeCompare(b.r.code))
    .slice(0, limit)
    .map((x) => x.r);
}
