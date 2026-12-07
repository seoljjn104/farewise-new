const fs=require('fs');
let s=fs.readFileSync('src/App.tsx','utf8');

s=s.replace(
`  const [legs, setLegs] = useState<Leg[]>([{ id: uid(), vehicleType: "traditional_jeepney", distanceKm: 0 }]);`,
`  const [distanceKm, setDistanceKm] = useState(0);
  const [vehicleType, setVehicleType] = useState<VehicleType>("traditional_jeepney");`
);

s=s.replace(`function syncFirstLegDistance(km: number) {
    setLegs((prev) => prev.map((l, i) => i === 0 ? { ...l, distanceKm: round2(km) } : l));
  }`,
`function syncDistance(km: number) {
    setDistanceKm(round2(km));
  }`);

s=s.replace(/syncFirstLegDistance\(/g,'syncDistance(');

s=s.replace(
`  function clearAll() {
    setOrigin(null); setDest(null); setOriginQuery(""); setDestQuery(""); setOriginSug([]); setDestSug([]);
    setRouteLine([]); setRouteDistanceKm(null); setBreakdown(null); setLegs([{ id: uid(), vehicleType: "traditional_jeepney", distanceKm: 0 }]);
    setError(""); setStatus(""); setActivePick("origin");
  }`,
`  function clearAll() {
    setOrigin(null); setDest(null); setOriginQuery(""); setDestQuery(""); setOriginSug([]); setDestSug([]);
    setRouteLine([]); setRouteDistanceKm(null); setBreakdown(null); setDistanceKm(0); setVehicleType("traditional_jeepney");
    setError(""); setStatus(""); setActivePick("origin"); setSelectedRoute(null); setRideOnStop(""); setDropOffStop("");
  }`
);

s=s.replace(`  function updateLeg(id: string, patch: Partial<Leg>) { setLegs((prev) => prev.map((l) => l.id === id ? { ...l, ...patch } : l)); }
  function addLeg() { setLegs((prev) => [...prev, { id: uid(), vehicleType: "traditional_jeepney", distanceKm: 0 }]); }
  function removeLeg(id: string) { setLegs((prev) => prev.length > 1 ? prev.filter((l) => l.id !== id) : prev); }
`,'');

s=s.replace(`  // live fare calculation
  useEffect(() => {
    const validLegs = legs.filter((l) => l.distanceKm > 0);
    if (validLegs.length === 0) { setBreakdown(null); return; }
    setBreakdown(computeFare({ legs: validLegs.map((l) => ({ vehicleType: l.vehicleType, distanceKm: l.distanceKm })), passengerType, tariffs }));
  }, [legs, passengerType, tariffs]);`,
`  // live fare calculation
  useEffect(() => {
    if (distanceKm <= 0) { setBreakdown(null); return; }
    setBreakdown(computeFare({ legs: [{ vehicleType, distanceKm }], passengerType, tariffs }));
  }, [distanceKm, vehicleType, passengerType, tariffs]);`);

s=s.replace(`  const totalDistance = useMemo(() => legs.reduce((a, l) => a + (Number(l.distanceKm) || 0), 0), [legs]);`,
`  const totalDistance = distanceKm;`);

s=s.replace(`      distanceKm: totalDistance, vehicleType: legs[0]?.vehicleType ?? "traditional_jeepney", passengerType,`,
`      distanceKm: totalDistance, vehicleType, passengerType,`);

s=s.replace(`  function handleRouteSelect(route: TransitRoute | null) {
    setSelectedRoute(route);
    setRouteVehicleLocked(false);
  }`,
`  function handleRouteSelect(route: TransitRoute | null) {
    setSelectedRoute(route);
    setRouteVehicleLocked(false);
    setRideOnStop("");
    setDropOffStop("");
  }`);

s=s.replace(`              <LegList legs={legs} onChange={updateLeg} onAdd={addLeg} onRemove={removeLeg} routeLocked={!!selectedRoute && routeVehicleLocked} onUnlockRouteVehicle={() => setRouteVehicleLocked(false)} />`,'');
s=s.replace(`import { LegList } from "./components/LegList";\n`,'');

fs.writeFileSync('src/App.tsx',s); console.log('ok');
