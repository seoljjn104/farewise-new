export type VehicleType = "traditional_jeepney" | "modern_jeepney";
export type PassengerType = "regular" | "student" | "senior" | "pwd";

export interface Tariff {
  id: string;
  vehicleType: VehicleType;
  label: string;
  baseKm: number;
  baseFare: number;
  perKmRate: number;
  discountRate: number; // 0.2
  sourceUrl: string;
  effectiveDate: string;
  note: string;
}

export interface FareLegInput {
  distanceKm: number;
  vehicleType: VehicleType;
}

export interface FareInput {
  legs: FareLegInput[];
  passengerType: PassengerType;
  tariffs: Record<VehicleType, Tariff>;
}

export interface LegBreakdown {
  vehicleType: VehicleType;
  distanceKm: number;
  baseFare: number;
  baseKm: number;
  succeedingKm: number;
  perKmRate: number;
  grossFare: number;
  discount: number;
  netFare: number;
}

export interface FareBreakdown {
  legs: LegBreakdown[];
  passengerType: PassengerType;
  discountRate: number;
  totalGross: number;
  totalDiscount: number;
  total: number;
  currency: "PHP";
}

function roundPeso(amount: number): number {
  // Keep to centavos; display can round to nearest 0.25/1 if desired.
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function computeLegFare(
  distanceKm: number,
  tariff: Tariff,
  passengerType: PassengerType
): LegBreakdown {
  const d = Math.max(0, distanceKm);
  const succeedingKm = d <= tariff.baseKm ? 0 : Math.ceil(d - tariff.baseKm);
  const grossFare = roundPeso(tariff.baseFare + succeedingKm * tariff.perKmRate);
  const discountRate = passengerType === "regular" ? 0 : tariff.discountRate;
  const discount = roundPeso(grossFare * discountRate);
  const netFare = roundPeso(grossFare - discount);
  return {
    vehicleType: tariff.vehicleType,
    distanceKm: roundPeso(d),
    baseFare: tariff.baseFare,
    baseKm: tariff.baseKm,
    succeedingKm,
    perKmRate: tariff.perKmRate,
    grossFare,
    discount,
    netFare,
  };
}

export function computeFare(input: FareInput): FareBreakdown {
  if (!input.legs.length) throw new Error("At least one leg is required");
  const legs = input.legs.map((leg) => {
    const tariff = input.tariffs[leg.vehicleType];
    if (!tariff) throw new Error(`Missing tariff for ${leg.vehicleType}`);
    return computeLegFare(leg.distanceKm, tariff, input.passengerType);
  });
  const totalGross = roundPeso(legs.reduce((s, l) => s + l.grossFare, 0));
  const totalDiscount = roundPeso(legs.reduce((s, l) => s + l.discount, 0));
  const total = roundPeso(legs.reduce((s, l) => s + l.netFare, 0));
  const discountRate =
    input.passengerType === "regular" ? 0 : input.tariffs[input.legs[0].vehicleType].discountRate;
  return { legs, passengerType: input.passengerType, discountRate, totalGross, totalDiscount, total, currency: "PHP" };
}

export const DEFAULT_TARIFFS: Record<VehicleType, Tariff> = {
  traditional_jeepney: {
    id: "ltfrb-traditional-2026",
    vehicleType: "traditional_jeepney",
    label: "Traditional Jeepney",
    baseKm: 4,
    baseFare: 14,
    perKmRate: 2.0,
    discountRate: 0.2,
    sourceUrl: "https://www.pna.gov.ph/articles/1284951",
    effectiveDate: "2026-03-20",
    note: "Seed values from reported LTFRB 2026 matrix. Verify in admin before production use. Succeeding km rounded up.",
  },
  modern_jeepney: {
    id: "ltfrb-modern-2026",
    vehicleType: "modern_jeepney",
    label: "Modern Jeepney",
    baseKm: 4,
    baseFare: 17,
    perKmRate: 2.4,
    discountRate: 0.2,
    sourceUrl: "https://www.rappler.com/newsbreak/iq/fare-increase-jeepneys-buses-ride-hailing-philippines-march-19-2026/",
    effectiveDate: "2026-03-20",
    note: "Seed values from reported LTFRB 2026 matrix. Verify in admin before production use. Succeeding km rounded up.",
  },
};

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatPeso(amount: number): string {
  return `PHP ${amount.toFixed(2)}`;
}
