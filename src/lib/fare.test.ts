import { computeFare, computeLegFare, DEFAULT_TARIFFS } from "./fare.ts";

function assert(name: string, cond: boolean, detail?: string) {
  if (!cond) { console.error(`FAIL: ${name}${detail ? " - " + detail : ""}`); process.exitCode = 1; }
  else console.log(`ok: ${name}`);
}

const t = DEFAULT_TARIFFS.traditional_jeepney;
const m = DEFAULT_TARIFFS.modern_jeepney;

// Traditional: first 4km = 14
assert("traditional 1km regular", computeLegFare(1, t, "regular").netFare === 14);
assert("traditional 4km regular", computeLegFare(4, t, "regular").netFare === 14);
// 4.1km -> ceil(0.1)=1 succeeding km => 14+2=16
assert("traditional 4.1km regular", computeLegFare(4.1, t, "regular").netFare === 16, String(computeLegFare(4.1, t, "regular").netFare));
// 5km => 14+2=16
assert("traditional 5km regular", computeLegFare(5, t, "regular").netFare === 16);
// 5km student 20% off 16 = 12.8
assert("traditional 5km student", computeLegFare(5, t, "student").netFare === 12.8, String(computeLegFare(5, t, "student").netFare));
// Modern 4km = 17
assert("modern 4km regular", computeLegFare(4, m, "regular").netFare === 17);
// Modern 5km = 17 + 2.4 = 19.4
assert("modern 5km regular", computeLegFare(5, m, "regular").netFare === 19.4, String(computeLegFare(5, m, "regular").netFare));
// Discount modern 5km = 19.4 * 0.8 = 15.52
assert("modern 5km student", computeLegFare(5, m, "student").netFare === 15.52, String(computeLegFare(5, m, "student").netFare));
// Multi-leg
const multi = computeFare({
  passengerType: "student",
  tariffs: DEFAULT_TARIFFS,
  legs: [
    { distanceKm: 5, vehicleType: "traditional_jeepney" },
    { distanceKm: 3, vehicleType: "modern_jeepney" },
  ],
});
assert("multi-leg total", multi.total === 26.4, String(multi.total)); // 12.8 + 13.6
assert("multi-leg discount", multi.totalDiscount === 6.6, String(multi.totalDiscount));

console.log("done");
