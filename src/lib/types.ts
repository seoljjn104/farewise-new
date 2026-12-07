import type { FareBreakdown, PassengerType, Tariff, VehicleType } from "./fare";

export type LatLng = { lat: number; lng: number };
export type Place = { label: string; detail?: string; lat: number; lng: number };
export type SavedPlace = { id: string; name: string; label: string; lat: number; lng: number };
export type Leg = { id: string; vehicleType: VehicleType; distanceKm: number };

export type Trip = {
  id: string;
  at: string;
  origin: string;
  destination: string;
  distanceKm: number;
  vehicleType: string;
  passengerType: PassengerType;
  fare: number;
  amountPaid: number;
  routeCode?: string;
  routeName?: string;
};

export type User = { name: string; email: string };
export type Budget = { period: "daily" | "weekly" | "monthly"; amount: number };

export type AppState = {
  user?: User | null;
  budget?: Budget;
  trips?: Trip[];
  savedPlaces?: SavedPlace[];
  tariffs?: Record<VehicleType, Tariff>;
};

export type { FareBreakdown, PassengerType, Tariff, VehicleType };
