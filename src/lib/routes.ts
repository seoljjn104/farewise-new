export type RouteArea = "Mandaue City" | "North Cebu" | "Cebu City" | "Mactan Island";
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
};

export const ROUTE_SOURCES = {
  "mandaueNorth": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
  "cebuCity": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
  "mactan": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0"
} as const;

export const MANDAUE_NORTH_ROUTES: TransitRoute[] = [
  {
    "id": "mandaue-city-20a-odd-plate-",
    "code": "20A (Odd plate)",
    "name": "20A (Odd plate) — Ibabao to Ayala",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mandaue City",
    "keyStops": [
      "Ibabao",
      "Hi-way Maguikay",
      "Subangdaku",
      "Mabolo",
      "Ayala"
    ],
    "origin": "Ibabao",
    "destination": "Ayala",
    "notes": "Variant listed for odd plate number. Verify current plate-day rule before riding.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mandaue-city-20a-even-plate-",
    "code": "20A (Even plate)",
    "name": "20A (Even plate) — Ibabao to Ayala",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mandaue City",
    "keyStops": [
      "Ibabao",
      "Centro",
      "Mandaue Public Market",
      "Parkmall",
      "Subangdaku",
      "Mabolo",
      "Ayala"
    ],
    "origin": "Ibabao",
    "destination": "Ayala",
    "notes": "Variant listed for even plate number. Verify current plate-day rule before riding.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mandaue-city-20b",
    "code": "20B",
    "name": "20B — Ibabao to Ayala",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mandaue City",
    "keyStops": [
      "Ibabao",
      "Mandaue",
      "Ayala"
    ],
    "origin": "Ibabao",
    "destination": "Ayala",
    "notes": "Intermediate stops not fully listed by source. Needs verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mandaue-city-21a",
    "code": "21A",
    "name": "21A — Ibabao to Manalili",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mandaue City",
    "keyStops": [
      "Ibabao",
      "Mandaue",
      "Manalili"
    ],
    "origin": "Ibabao",
    "destination": "Manalili",
    "notes": "Intermediate stops not fully listed by source. Needs verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mandaue-city-21b",
    "code": "21B",
    "name": "21B — Ibabao to SM City Cebu",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mandaue City",
    "keyStops": [
      "Ibabao",
      "Mandaue",
      "Ayala",
      "Jones",
      "Colon",
      "SM City Cebu"
    ],
    "origin": "Ibabao",
    "destination": "SM City Cebu",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mandaue-city-21d",
    "code": "21D",
    "name": "21D — Mandaue to Cebu City",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mandaue City",
    "keyStops": [
      "Mandaue",
      "Manalili",
      "Cebu City"
    ],
    "origin": "Mandaue",
    "destination": "Cebu City",
    "notes": "Route endpoints/stops not fully detailed by source. Needs verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mandaue-city-21i",
    "code": "21I",
    "name": "21I — Ibabao to Gaisano Country Mall",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mandaue City",
    "keyStops": [
      "Ibabao",
      "Mandaue",
      "Ayala",
      "A.S. Fortuna",
      "Gaisano Country Mall"
    ],
    "origin": "Ibabao",
    "destination": "Gaisano Country Mall",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mandaue-city-21m",
    "code": "21M",
    "name": "21M — Ibabao to Talamban",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mandaue City",
    "keyStops": [
      "Ibabao",
      "Mandaue",
      "A.S. Fortuna",
      "Talamban"
    ],
    "origin": "Ibabao",
    "destination": "Talamban",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mandaue-city-21n",
    "code": "21N",
    "name": "21N — Mandaue to Talamban",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mandaue City",
    "keyStops": [
      "Mandaue",
      "Talamban"
    ],
    "origin": "Mandaue",
    "destination": "Talamban",
    "notes": "Origin point in Mandaue not fully specified by source. Needs verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mandaue-city-22a",
    "code": "22A",
    "name": "22A — Mandaue to Cebu City",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mandaue City",
    "keyStops": [
      "Mandaue",
      "Ouano",
      "Cebu City"
    ],
    "origin": "Mandaue",
    "destination": "Cebu City",
    "notes": "Destination in Cebu City not fully specified by source. Needs verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mandaue-city-22d",
    "code": "22D",
    "name": "22D — Mandaue to Cebu Metropolitan Cathedral",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mandaue City",
    "keyStops": [
      "Mandaue",
      "Cebu City",
      "Cebu Metropolitan Cathedral"
    ],
    "origin": "Mandaue",
    "destination": "Cebu Metropolitan Cathedral",
    "notes": "Intermediate stops not fully listed by source. Needs verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mandaue-city-22g",
    "code": "22G",
    "name": "22G — Ibabao to Gaisano Country Mall",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mandaue City",
    "keyStops": [
      "Ibabao",
      "Mandaue",
      "A.S. Fortuna",
      "Gaisano Country Mall"
    ],
    "origin": "Ibabao",
    "destination": "Gaisano Country Mall",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mandaue-city-22i",
    "code": "22I",
    "name": "22I — Mandaue Public Market to Gaisano Country Mall",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mandaue City",
    "keyStops": [
      "Mandaue Public Market",
      "A.S. Fortuna",
      "Gaisano Country Mall"
    ],
    "origin": "Mandaue Public Market",
    "destination": "Gaisano Country Mall",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mandaue-city-22k",
    "code": "22K",
    "name": "22K — Ibabao to Talamban",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mandaue City",
    "keyStops": [
      "Ibabao",
      "Mandaue",
      "Talamban"
    ],
    "origin": "Ibabao",
    "destination": "Talamban",
    "notes": "Intermediate stops not fully listed by source. Needs verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "north-cebu-24",
    "code": "24",
    "name": "24 — Consolacion to Foodland (Banilad Flyover)",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "North Cebu",
    "keyStops": [
      "Consolacion",
      "A.S. Fortuna",
      "Foodland (Banilad Flyover)"
    ],
    "origin": "Consolacion",
    "destination": "Foodland (Banilad Flyover)",
    "notes": "Intermediate stops not fully listed by source. Needs verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "north-cebu-24e",
    "code": "24E",
    "name": "24E — Consolacion to Cebu North Bus Terminal",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "North Cebu",
    "keyStops": [
      "Consolacion",
      "Cebu North Bus Terminal"
    ],
    "origin": "Consolacion",
    "destination": "Cebu North Bus Terminal",
    "notes": "Intermediate stops not fully listed by source. Needs verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "north-cebu-24f",
    "code": "24F",
    "name": "24F — Consolacion to Gaisano Country Mall",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "North Cebu",
    "keyStops": [
      "Consolacion",
      "A.S. Fortuna",
      "Gaisano Country Mall"
    ],
    "origin": "Consolacion",
    "destination": "Gaisano Country Mall",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "north-cebu-24g",
    "code": "24G",
    "name": "24G — Consolacion to Talamban",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "North Cebu",
    "keyStops": [
      "Consolacion",
      "Mandaue",
      "A.S. Fortuna",
      "Talamban"
    ],
    "origin": "Consolacion",
    "destination": "Talamban",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "north-cebu-24h",
    "code": "24H",
    "name": "24H — Consolacion to Ayala",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "North Cebu",
    "keyStops": [
      "Consolacion",
      "Ibabao",
      "Mandaue",
      "A.S. Fortuna",
      "Gaisano Country Mall",
      "Ayala"
    ],
    "origin": "Consolacion",
    "destination": "Ayala",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "north-cebu-24o",
    "code": "24O",
    "name": "24O — Consolacion to Pit-os",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "North Cebu",
    "keyStops": [
      "Consolacion",
      "Mandaue",
      "A.S. Fortuna",
      "Talamban",
      "Pit-os"
    ],
    "origin": "Consolacion",
    "destination": "Pit-os",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "north-cebu-25",
    "code": "25",
    "name": "25 — Liloan to Foodland (Banilad Flyover)",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "North Cebu",
    "keyStops": [
      "Liloan",
      "Cebu North Bus Terminal",
      "Makro",
      "Foodland (Banilad Flyover)"
    ],
    "origin": "Liloan",
    "destination": "Foodland (Banilad Flyover)",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "north-cebu-25b",
    "code": "25B",
    "name": "25B — Liloan to Foodland (Banilad Flyover)",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "North Cebu",
    "keyStops": [
      "Liloan",
      "A.S. Fortuna",
      "Talamban",
      "Foodland (Banilad Flyover)"
    ],
    "origin": "Liloan",
    "destination": "Foodland (Banilad Flyover)",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "north-cebu-25e",
    "code": "25E",
    "name": "25E — Liloan to Highway",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "North Cebu",
    "keyStops": [
      "Liloan",
      "Highway"
    ],
    "origin": "Liloan",
    "destination": "Highway",
    "notes": "Specific highway stops/endpoint not fully listed by source. Needs verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "north-cebu-26",
    "code": "26",
    "name": "26 — Compostela to Foodland (Banilad Flyover)",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "North Cebu",
    "keyStops": [
      "Compostela",
      "Makro",
      "Foodland (Banilad Flyover)"
    ],
    "origin": "Compostela",
    "destination": "Foodland (Banilad Flyover)",
    "notes": "Intermediate stops not fully listed by source. Needs verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "north-cebu-26b",
    "code": "26B",
    "name": "26B — Compostela to Foodland (Banilad Flyover)",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "North Cebu",
    "keyStops": [
      "Compostela",
      "Talamban",
      "Foodland (Banilad Flyover)"
    ],
    "origin": "Compostela",
    "destination": "Foodland (Banilad Flyover)",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "north-cebu-27",
    "code": "27",
    "name": "27 — Sabang / Danao to Makro",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "North Cebu",
    "keyStops": [
      "Sabang / Danao",
      "Makro"
    ],
    "origin": "Sabang / Danao",
    "destination": "Makro",
    "notes": "Route alignment/intermediate stops not fully listed by source. Needs verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "north-cebu-28",
    "code": "28",
    "name": "28 — Carmen to Cebu",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "North Cebu",
    "keyStops": [
      "Carmen",
      "Cebu"
    ],
    "origin": "Carmen",
    "destination": "Cebu",
    "notes": "Endpoint in Cebu and intermediate stops not fully listed by source. Needs verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mandaue-city-and-north-cebu-jeepney-routes?pli=1&authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-23",
    "code": "23",
    "name": "23 — Punta Engaño to Makro",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "Punta Engaño",
      "Marigondon",
      "Maribago",
      "MEPZ1",
      "Mandaue",
      "Makro"
    ],
    "origin": "Punta Engaño",
    "destination": "Makro",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-23c",
    "code": "23C",
    "name": "23C — Pusok to Mandaue City",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "Pusok",
      "MEPZ1",
      "MEPZ2",
      "Lapulapu City",
      "Mandaue City"
    ],
    "origin": "Pusok",
    "destination": "Mandaue City",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-23d",
    "code": "23D",
    "name": "23D — MEPZ to Cebu City",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "MEPZ",
      "Lapulapu City",
      "Cebu City"
    ],
    "origin": "MEPZ",
    "destination": "Cebu City",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-23g",
    "code": "23G",
    "name": "23G — MEPZ to Gaisano Country Mall",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "MEPZ",
      "Lapulapu City",
      "A.S. Fortuna",
      "Gaisano Country Mall"
    ],
    "origin": "MEPZ",
    "destination": "Gaisano Country Mall",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-23j",
    "code": "23J",
    "name": "23J — MEPZ to Gaisano Country Mall",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "MEPZ",
      "Lapulapu City",
      "A.S. Fortuna",
      "Gaisano Country Mall"
    ],
    "origin": "MEPZ",
    "destination": "Gaisano Country Mall",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-29",
    "code": "29",
    "name": "29 — Cordova to Mandaue",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "Cordova",
      "Marigondon",
      "Basak",
      "MEPZ1",
      "MEPZ2",
      "Mandaue"
    ],
    "origin": "Cordova",
    "destination": "Mandaue",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-mi-01a",
    "code": "MI-01A",
    "name": "MI-01A — Punta Engaño to MEPZ1",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "Punta Engaño",
      "Lapulapu City Public Market",
      "Mactan",
      "MEPZ1"
    ],
    "origin": "Punta Engaño",
    "destination": "MEPZ1",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-mi-01b",
    "code": "MI-01B",
    "name": "MI-01B — Punta Engaño to Mandaue",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "Punta Engaño",
      "Mandaue"
    ],
    "origin": "Punta Engaño",
    "destination": "Mandaue",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-mi-02a",
    "code": "MI-02A",
    "name": "MI-02A — Marigondon to Lapulapu City Public Market",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "Marigondon",
      "Lapulapu City Public Market"
    ],
    "origin": "Marigondon",
    "destination": "Lapulapu City Public Market",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-mi-02b",
    "code": "MI-02B",
    "name": "MI-02B — Marigondon to Parkmall",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "Marigondon",
      "MEPZ1",
      "1st Mactan Bridge",
      "Parkmall"
    ],
    "origin": "Marigondon",
    "destination": "Parkmall",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-mi-03a",
    "code": "MI-03A",
    "name": "MI-03A — Cordova to Lapulapu City Public Market",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "Cordova",
      "Babag",
      "Looc",
      "Lapulapu City Public Market"
    ],
    "origin": "Cordova",
    "destination": "Lapulapu City Public Market",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-mi-03b",
    "code": "MI-03B",
    "name": "MI-03B — Cordova to MEPZ1",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "Cordova",
      "Kinalumsan",
      "Looc",
      "Lapulapu City Public Market",
      "MEPZ1"
    ],
    "origin": "Cordova",
    "destination": "MEPZ1",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-mi-04a",
    "code": "MI-04A",
    "name": "MI-04A — MEPZ2 to Parkmall",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "MEPZ2",
      "M.V. Patalinghug Avenue",
      "1st Mactan Bridge",
      "Parkmall"
    ],
    "origin": "MEPZ2",
    "destination": "Parkmall",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-mi-04b",
    "code": "MI-04B",
    "name": "MI-04B — MEPZ2 to Tamiya",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "MEPZ2",
      "MEPZ1 via Pusok",
      "M.V. Patalinghug Avenue",
      "Tamiya"
    ],
    "origin": "MEPZ2",
    "destination": "Tamiya",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-mi-05a",
    "code": "MI-05A",
    "name": "MI-05A — Mactan Airport to Lapulapu City Public Market",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "Mactan Airport",
      "Marina Mall",
      "Pusok",
      "Opon",
      "Lapulapu City Public Market"
    ],
    "origin": "Mactan Airport",
    "destination": "Lapulapu City Public Market",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "mactan-island-mi-23a",
    "code": "MI-23A",
    "name": "MI-23A — Lapulapu City to Parkmall",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Mactan Island",
    "keyStops": [
      "Lapulapu City",
      "1st Mactan Bridge",
      "Mandaue",
      "Parkmall"
    ],
    "origin": "Lapulapu City",
    "destination": "Parkmall",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/mactan-island-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-01a",
    "code": "01A",
    "name": "01A — Urgello to Sanciangko",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Urgello",
      "Sikatuna",
      "Sanciangko"
    ],
    "origin": "Urgello",
    "destination": "Sanciangko",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-01b",
    "code": "01B",
    "name": "01B — Urgello to Pier",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Urgello",
      "Colon",
      "T. Padilla",
      "Pier"
    ],
    "origin": "Urgello",
    "destination": "Pier",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-01c",
    "code": "01C",
    "name": "01C — Private to Colon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Private",
      "Pier",
      "Colon"
    ],
    "origin": "Private",
    "destination": "Colon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-01e",
    "code": "01E",
    "name": "01E — Urgello to Pier",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Urgello",
      "Colon",
      "Pier"
    ],
    "origin": "Urgello",
    "destination": "Pier",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-01h",
    "code": "01H",
    "name": "01H — Urgello to SM City Cebu",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Urgello",
      "Sanciangko",
      "Colon",
      "SM City Cebu"
    ],
    "origin": "Urgello",
    "destination": "SM City Cebu",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-01k",
    "code": "01K",
    "name": "01K — Urgello to Parkmall",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Urgello",
      "Colon",
      "White Gold",
      "SM City Cebu",
      "Cebu Doctors University",
      "Parkmall"
    ],
    "origin": "Urgello",
    "destination": "Parkmall",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-02a",
    "code": "02A",
    "name": "02A — Cebu South Bus Terminal to Pier 1, 2, 3 and 4",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Cebu South Bus Terminal",
      "Carbon",
      "Pier 1, 2, 3 and 4"
    ],
    "origin": "Cebu South Bus Terminal",
    "destination": "Pier 1, 2, 3 and 4",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-02b",
    "code": "02B",
    "name": "02B — Cebu South Bus Terminal to Pier 1, 2, 3 and 4",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Cebu South Bus Terminal",
      "Colon",
      "Pier 1, 2, 3 and 4"
    ],
    "origin": "Cebu South Bus Terminal",
    "destination": "Pier 1, 2, 3 and 4",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-03a",
    "code": "03A",
    "name": "03A — Mabolo to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Mabolo",
      "Panagdait",
      "Manalili",
      "Carbon"
    ],
    "origin": "Mabolo",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-03b",
    "code": "03B",
    "name": "03B — Mabolo to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Mabolo",
      "Jones",
      "Carbon"
    ],
    "origin": "Mabolo",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-03g",
    "code": "03G",
    "name": "03G — Mabolo to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Mabolo",
      "Manalili",
      "Sindulan",
      "Carbon"
    ],
    "origin": "Mabolo",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-03q",
    "code": "03Q",
    "name": "03Q — Ayala to SM City Cebu",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Ayala",
      "SM City Cebu"
    ],
    "origin": "Ayala",
    "destination": "SM City Cebu",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-03l",
    "code": "03L",
    "name": "03L — Mabolo to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Mabolo",
      "Luyo",
      "Manalili",
      "Carbon"
    ],
    "origin": "Mabolo",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-04b",
    "code": "04B",
    "name": "04B — Camp Lapu-Lapu to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Camp Lapu-Lapu",
      "Lahug",
      "Escario",
      "Jones",
      "San Jose (USJ-R)",
      "Carbon"
    ],
    "origin": "Camp Lapu-Lapu",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-04c",
    "code": "04C",
    "name": "04C — Camp Lapu-Lapu to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Camp Lapu-Lapu",
      "Lahug",
      "General Maxilom Avenue",
      "Ramos",
      "Sanciangko",
      "Carbon"
    ],
    "origin": "Camp Lapu-Lapu",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-04d",
    "code": "04D",
    "name": "04D — Camp Lapu-Lapu to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Camp Lapu-Lapu",
      "Lahug",
      "Jones",
      "Sanciangko",
      "Panganiban",
      "Carbon"
    ],
    "origin": "Camp Lapu-Lapu",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-04h",
    "code": "04H",
    "name": "04H — Plaza Housing to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Plaza Housing",
      "Lahug",
      "Escario",
      "Jones",
      "Sanciangko",
      "Panganiban",
      "Carbon"
    ],
    "origin": "Plaza Housing",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-04i",
    "code": "04I",
    "name": "04I — Plaza Housing to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Plaza Housing",
      "Lahug",
      "General Maxilom Avenue",
      "Ramos",
      "Sanciangko",
      "Carbon"
    ],
    "origin": "Plaza Housing",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-04l",
    "code": "04L",
    "name": "04L — Lahug to SM City Cebu",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Lahug",
      "Ayala",
      "SM City Cebu"
    ],
    "origin": "Lahug",
    "destination": "SM City Cebu",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-04m",
    "code": "04M",
    "name": "04M — Ayala to SM City Cebu",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Ayala",
      "U.P Cebu",
      "Lahug",
      "I.T. Park",
      "SM City Cebu"
    ],
    "origin": "Ayala",
    "destination": "SM City Cebu",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-06a",
    "code": "06A",
    "name": "06A — Guadalupe to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Guadalupe",
      "V. Rama",
      "Tabo-an",
      "Carbon"
    ],
    "origin": "Guadalupe",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-06b",
    "code": "06B",
    "name": "06B — Guadalupe to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Guadalupe",
      "Capitol",
      "Jones",
      "Carbon"
    ],
    "origin": "Guadalupe",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-06c",
    "code": "06C",
    "name": "06C — Guadalupe to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Guadalupe",
      "B. Rodriguez",
      "Englis",
      "Jones",
      "Carbon"
    ],
    "origin": "Guadalupe",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-06d",
    "code": "06D",
    "name": "06D — Singson Compound to Magallanes",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Singson Compound",
      "Capitol",
      "Jones",
      "Magallanes"
    ],
    "origin": "Singson Compound",
    "destination": "Magallanes",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-06f",
    "code": "06F",
    "name": "06F — Guadalupe to Magallanes",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Guadalupe",
      "Capitol",
      "Jones",
      "Magallanes"
    ],
    "origin": "Guadalupe",
    "destination": "Magallanes",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-06g",
    "code": "06G",
    "name": "06G — Guadalupe to Pasil",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Guadalupe",
      "V. Rama",
      "Tabo-an",
      "Pasil"
    ],
    "origin": "Guadalupe",
    "destination": "Pasil",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-06h",
    "code": "06H",
    "name": "06H — Guadalupe to SM City Cebu",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Guadalupe",
      "Ayala",
      "SM City Cebu"
    ],
    "origin": "Guadalupe",
    "destination": "SM City Cebu",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-07b",
    "code": "07B",
    "name": "07B — Banawa to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Banawa",
      "Capitol",
      "Jones",
      "Carbon"
    ],
    "origin": "Banawa",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-07d",
    "code": "07D",
    "name": "07D — Banawa to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Banawa",
      "Capitol",
      "Jones",
      "Magallanes",
      "Carbon"
    ],
    "origin": "Banawa",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-08e",
    "code": "08E",
    "name": "08E — Pasil to Colon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Pasil",
      "Tupas",
      "C. Padilla",
      "Colon"
    ],
    "origin": "Pasil",
    "destination": "Colon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-08f",
    "code": "08F",
    "name": "08F — Alumnos to SM City Cebu",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Alumnos",
      "Colon",
      "SM City Cebu"
    ],
    "origin": "Alumnos",
    "destination": "SM City Cebu",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-08g",
    "code": "08G",
    "name": "08G — Alumnos to Colon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Alumnos",
      "Colon"
    ],
    "origin": "Alumnos",
    "destination": "Colon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-09c",
    "code": "09C",
    "name": "09C — Basak to Sto. Niño Church",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Basak",
      "Colon",
      "Sikatuna",
      "Sto. Niño Church"
    ],
    "origin": "Basak",
    "destination": "Sto. Niño Church",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-09f",
    "code": "09F",
    "name": "09F — Basak to Colon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Basak",
      "Zulueta",
      "Colon"
    ],
    "origin": "Basak",
    "destination": "Colon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-09g",
    "code": "09G",
    "name": "09G — Basak to Sto Niño Church",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Basak",
      "Ibabo",
      "Colon",
      "Sto Niño Church"
    ],
    "origin": "Basak",
    "destination": "Sto Niño Church",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-09h",
    "code": "09H",
    "name": "09H — Basak to Colon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Basak",
      "C. Padilla",
      "Tupas",
      "Colon"
    ],
    "origin": "Basak",
    "destination": "Colon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-09j",
    "code": "09J",
    "name": "09J — Quiot to SM City Cebu",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Quiot",
      "San Carlos (USC Downtown Campus)",
      "SM City Cebu"
    ],
    "origin": "Quiot",
    "destination": "SM City Cebu",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-10c",
    "code": "10C",
    "name": "10C — Bulacao to Sikatuna",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Bulacao",
      "Pardo",
      "Colon",
      "Sikatuna"
    ],
    "origin": "Bulacao",
    "destination": "Sikatuna",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-10d",
    "code": "10D",
    "name": "10D — Bulacao to Legaspi",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Bulacao",
      "Pardo",
      "Colon",
      "Zulueta",
      "Legaspi"
    ],
    "origin": "Bulacao",
    "destination": "Legaspi",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-10e",
    "code": "10E",
    "name": "10E — Bulacao to Cathedral",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Bulacao",
      "Pardo",
      "P. Del Rosario",
      "Colon",
      "Cathedral"
    ],
    "origin": "Bulacao",
    "destination": "Cathedral",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-10f",
    "code": "10F",
    "name": "10F — Bulacao to Colon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Bulacao",
      "Pardo",
      "Junquera",
      "Colon"
    ],
    "origin": "Bulacao",
    "destination": "Colon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-10g",
    "code": "10G",
    "name": "10G — Pardo to Sto. Niño Church",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Pardo",
      "C. Padilla",
      "Colon",
      "Sto. Niño Church"
    ],
    "origin": "Pardo",
    "destination": "Sto. Niño Church",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-10h",
    "code": "10H",
    "name": "10H — Bulacao to Cebu North Bus Terminal",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Bulacao",
      "Colon",
      "P. Del Rosario",
      "SM City Cebu",
      "Cebu North Bus Terminal"
    ],
    "origin": "Bulacao",
    "destination": "Cebu North Bus Terminal",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-10k",
    "code": "10K",
    "name": "10K — Bulacao to Colon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Bulacao",
      "Pardo",
      "C. Padilla",
      "Colon"
    ],
    "origin": "Bulacao",
    "destination": "Colon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-10m",
    "code": "10M",
    "name": "10M — Pardo to SM City Cebu",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Pardo",
      "Colon",
      "SM City Cebu"
    ],
    "origin": "Pardo",
    "destination": "SM City Cebu",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-11a",
    "code": "11A",
    "name": "11A — Laray to Colon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Laray",
      "Inayawan",
      "C. Padilla",
      "Colon"
    ],
    "origin": "Laray",
    "destination": "Colon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-11d",
    "code": "11D",
    "name": "11D — Laray to Colon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Laray",
      "Inayawan",
      "Colon"
    ],
    "origin": "Laray",
    "destination": "Colon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-12a",
    "code": "12A",
    "name": "12A — Labangon to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Labangon",
      "Tabo-an",
      "Pasil",
      "Carbon"
    ],
    "origin": "Labangon",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-12b",
    "code": "12B",
    "name": "12B — Labangon to Sikatuna",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Labangon",
      "Colon",
      "Sikatuna"
    ],
    "origin": "Labangon",
    "destination": "Sikatuna",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-12c",
    "code": "12C",
    "name": "12C — Labangon to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Labangon",
      "Manalili",
      "Colon",
      "Panganiban",
      "Carbon"
    ],
    "origin": "Labangon",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-12d",
    "code": "12D",
    "name": "12D — Labangon to Sto. Niño Church",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Labangon",
      "San Carlos (USC Downtown)",
      "Junquera",
      "Colon",
      "Sto. Niño Church"
    ],
    "origin": "Labangon",
    "destination": "Sto. Niño Church",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-12e",
    "code": "12E",
    "name": "12E — Labangon to Cebu North Bus Terminal",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Labangon",
      "Colon",
      "Sikatuna",
      "Pier",
      "SM City Cebu",
      "Cebu North Bus Terminal"
    ],
    "origin": "Labangon",
    "destination": "Cebu North Bus Terminal",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-12f",
    "code": "12F",
    "name": "12F — Labangon to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Labangon",
      "Tabo-an",
      "Colon",
      "Magallanes",
      "Panganiban",
      "Carbon"
    ],
    "origin": "Labangon",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-12g",
    "code": "12G",
    "name": "12G — Labangon to SM City Cebu",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Labangon",
      "Tabo-an via Tres De Abril",
      "Colon",
      "SM City Cebu"
    ],
    "origin": "Labangon",
    "destination": "SM City Cebu",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-12i",
    "code": "12I",
    "name": "12I — Labangon to SM City Cebu",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Labangon",
      "Colon",
      "Pier",
      "SM City Cebu"
    ],
    "origin": "Labangon",
    "destination": "SM City Cebu",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-12j",
    "code": "12J",
    "name": "12J — Labangon to SM City Cebu",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Labangon",
      "Colon",
      "Pier",
      "SM City Cebu"
    ],
    "origin": "Labangon",
    "destination": "SM City Cebu",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-12l",
    "code": "12L",
    "name": "12L — Labangon to Ayala",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Labangon",
      "Banawa",
      "Escario",
      "Ayala"
    ],
    "origin": "Labangon",
    "destination": "Ayala",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-12m",
    "code": "12M",
    "name": "12M — Labangon to Sikatuna",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Labangon",
      "Sikatuna"
    ],
    "origin": "Labangon",
    "destination": "Sikatuna",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-13b",
    "code": "13B",
    "name": "13B — Talamban to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Talamban",
      "Gaisano Country Mall",
      "Ayala",
      "Ramos",
      "Echavez",
      "Colon",
      "Carbon"
    ],
    "origin": "Talamban",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-13c",
    "code": "13C",
    "name": "13C — Talamban to Colon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Talamban",
      "Gaisano Country Mall",
      "Ayala",
      "Echavez",
      "Colon"
    ],
    "origin": "Talamban",
    "destination": "Colon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-13h",
    "code": "13H",
    "name": "13H — Talamban to Mandaue Public Market",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Talamban",
      "A.S. Fortuna",
      "Guizo",
      "Mandaue Public Market"
    ],
    "origin": "Talamban",
    "destination": "Mandaue Public Market",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-13i",
    "code": "13I",
    "name": "13I — Pit-os to Mandaue",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Pit-os",
      "Talamban",
      "A.S. Fortuna",
      "Ibabao",
      "Mandaue"
    ],
    "origin": "Pit-os",
    "destination": "Mandaue",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-14b",
    "code": "14B",
    "name": "14B — Martinez Compound to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Martinez Compound",
      "Jones",
      "Carbon"
    ],
    "origin": "Martinez Compound",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-14c",
    "code": "14C",
    "name": "14C — Martinez Compound to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Martinez Compound",
      "Ramos",
      "Carbon"
    ],
    "origin": "Martinez Compound",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-14d",
    "code": "14D",
    "name": "14D — Ayala to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Ayala",
      "Escario",
      "Capitol",
      "Ramos",
      "Carbon"
    ],
    "origin": "Ayala",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-15",
    "code": "15",
    "name": "15 — OPPRA to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "OPPRA",
      "Capitol",
      "Escario",
      "Jones",
      "Carbon"
    ],
    "origin": "OPPRA",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-15a",
    "code": "15A",
    "name": "15A — OPPRA to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "OPPRA",
      "Capitol",
      "Escario",
      "Jones",
      "Carbon"
    ],
    "origin": "OPPRA",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-17b",
    "code": "17B",
    "name": "17B — Apas to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Apas",
      "I.T. Park",
      "Lahug",
      "Escario",
      "Jones",
      "San Jose (USJ-R Main)",
      "Carbon"
    ],
    "origin": "Apas",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-17c",
    "code": "17C",
    "name": "17C — Apas to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Apas",
      "I.T. Park",
      "Lahug",
      "General Maxilom Avenue",
      "Ramos",
      "Sanciangko",
      "Carbon"
    ],
    "origin": "Apas",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-17d",
    "code": "17D",
    "name": "17D — Apas to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Apas",
      "I.T. Park",
      "Lahug",
      "Escario",
      "Jones",
      "Sanciangko",
      "Carbon"
    ],
    "origin": "Apas",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-51",
    "code": "51",
    "name": "51 — Pung-ol Sibugay to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Pung-ol Sibugay",
      "Busay",
      "Plaza Housing",
      "Lahug",
      "Escario",
      "Jones",
      "Carbon"
    ],
    "origin": "Pung-ol Sibugay",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-51e",
    "code": "51E",
    "name": "51E — Pung-ol Sibugay to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Pung-ol Sibugay",
      "Busay",
      "Plaza Housing",
      "Lahug",
      "Escario",
      "Jones",
      "Carbon"
    ],
    "origin": "Pung-ol Sibugay",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-62b",
    "code": "62B",
    "name": "62B — Pit-os to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Pit-os",
      "Talamban",
      "Ayala",
      "Carbon"
    ],
    "origin": "Pit-os",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-62c",
    "code": "62C",
    "name": "62C — Pit-os to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Pit-os",
      "Talamban",
      "Ayala",
      "Colon",
      "Carbon"
    ],
    "origin": "Pit-os",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  },
  {
    "id": "cebu-city-63b",
    "code": "63B",
    "name": "63B — Guba to Carbon",
    "routeKind": "jeepney",
    "vehicleType": "traditional_jeepney",
    "area": "Cebu City",
    "keyStops": [
      "Guba",
      "Pit-os",
      "Talamban",
      "Ayala",
      "Colon",
      "Carbon"
    ],
    "origin": "Guba",
    "destination": "Carbon",
    "notes": "Route details based on CBS Jeepney Route Guide listing; stop order/variant details may need verification.",
    "sourceUrl": "https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0",
    "active": "active_or_inactive"
  }
];

// Backward-compatible alias
export const ALL_ROUTES = MANDAUE_NORTH_ROUTES;


export type RouteSuggestion = {
  route: TransitRoute;
  rideOnStop: string;
  dropOffStop: string;
  transfers: 0;
  confidence: "name-match";
  reason: string;
};

function norm(s: string) { return s.toLowerCase().replace(/[^a-z0-9s]/g, " ").replace(/s+/g, " ").trim(); }
function scorePlace(stop: string, place: string) {
  const a = norm(stop); const b = norm(place);
  if (!a || !b) return 0;
  if (b.includes(a) || a.includes(b)) return 3;
  const at = new Set(a.split(" ").filter(w => w.length > 2));
  const bt = new Set(b.split(" ").filter(w => w.length > 2));
  let hit = 0; for (const t of at) if (bt.has(t)) hit++;
  return hit >= 2 ? 2 : hit === 1 ? 1 : 0;
}

export function suggestRoutes(routes: TransitRoute[], originLabel: string, destLabel: string, limit = 3): RouteSuggestion[] {
  const out: RouteSuggestion[] = [];
  for (const r of routes) {
    const stops = r.keyStops.length ? r.keyStops : [r.origin, r.destination];
    let bestO = -1; let bestOScore = 0;
    let bestD = -1; let bestDScore = 0;
    stops.forEach((stop, i) => {
      const os = scorePlace(stop, originLabel);
      const ds = scorePlace(stop, destLabel);
      if (os > bestOScore) { bestOScore = os; bestO = i; }
      if (ds > bestDScore) { bestDScore = ds; bestD = i; }
    });
    if (bestOScore > 0 && bestDScore > 0 && bestO !== bestD && bestO < bestD) {
      out.push({
        route: r,
        rideOnStop: stops[bestO],
        dropOffStop: stops[bestD],
        transfers: 0,
        confidence: "name-match",
        reason: "Matches your origin and destination stop names in route direction."
      });
    }
  }
  out.sort((a,b) => (b.route.keyStops.length - a.route.keyStops.length) || a.route.code.localeCompare(b.route.code));
  return out.slice(0, limit);
}
