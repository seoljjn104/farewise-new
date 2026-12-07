  return (
    <div className="app-shell">
      <header className="app-navbar">
        <div className="app-navbar-left">
          <button className="shell-icon-btn mobile-only" aria-label="Open menu" onClick={() => setSidebarOpen(v => !v)}>
            <Icon name="menu" />
          </button>
          <div className="shell-brand">
            <span className="shell-logo-mark">FW</span>
            <span className="shell-brand-name">FareWise</span>
          </div>
        </div>

        <div className="shell-search">
          <span className="shell-search-icon"><Icon name="search" /></span>
          <input type="text" placeholder="Search saved place..." aria-label="Search saved place" value={placeSearch} onChange={(e) => setPlaceSearch(e.target.value)} />
        </div>

        <div className="app-navbar-right">
          <button className="shell-btn-primary" onClick={() => { document.getElementById('fare-check')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); setActiveSection('fare-check'); }}>
            <span className="shell-btn-icon"><Icon name="plus" /></span><span>New fare check</span>
          </button>
          <button className="shell-icon-btn" aria-label="Notifications" title={over ? "Budget over limit" : "No alerts"}>
            <Icon name="bell" />
          </button>
          {user ? <button className="shell-avatar" aria-label="User profile" title={user.name}>{user.name.slice(0, 1).toUpperCase()}</button> : <button className="shell-avatar" aria-label="Guest">G</button>}
          {user
            ? <button className="shell-logout" onClick={() => setUser(null)}>Log out</button>
            : <a className="shell-logout" href="#budget-planner" onClick={(e) => { e.preventDefault(); setActiveSection('budget-planner'); document.getElementById('budget-planner')?.scrollIntoView({ behavior: 'smooth' }); }}>Log in</a>}
        </div>
      </header>

      <div className="app-shell-body">
        <aside className={"app-sidebar " + (sidebarOpen ? "open" : "")}>
          <nav className="shell-nav" aria-label="Primary">
            {([
              { id: 'fare-check', label: 'Fare check', icon: 'route' as const },
              { id: 'budget-planner', label: 'Budget planner', icon: 'wallet' as const },
              { id: 'trip-log', label: 'Trip log', icon: 'list' as const, badge: trips.length || undefined },
              { id: 'fare-matrix', label: 'Fare matrix', icon: 'table' as const },
            ]).map(item => (
              <button key={item.id} className={"shell-nav-item " + (activeSection === item.id ? "active" : "")} onClick={() => { setActiveSection(item.id); setSidebarOpen(false); document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
                <span className="shell-nav-leading"><Icon name={item.icon} /></span>
                <span className="shell-nav-label">{item.label}</span>
                {item.badge ? <span className="shell-badge">{item.badge}</span> : null}
              </button>
            ))}
          </nav>
          <div className="shell-nav-secondary">
            <a className="shell-nav-item" href="/admin" style={{ textDecoration: 'none' }}>
              <span className="shell-nav-leading"><Icon name="settings" /></span>
              <span className="shell-nav-label">Admin</span>
            </a>
            <button className="shell-nav-item" onClick={() => { setActiveSection('fare-matrix'); setSidebarOpen(false); document.getElementById('fare-matrix')?.scrollIntoView({ behavior: 'smooth' }); }}>
              <span className="shell-nav-leading"><Icon name="help" /></span>
              <span className="shell-nav-label">Help</span>
            </button>
          </div>
        </aside>
        {sidebarOpen && <button className="shell-overlay mobile-only" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}

        <main className="app-main">
          <div className="shell-content">
            <div className="fw-page-head">
              <div>
                <div className="eyebrow">Metro Cebu commute tool</div>
                <h1 className="fw-page-title">Plan your fare before you ride.</h1>
                <p className="fw-page-sub">Check the official fare, log what you paid, and keep your commute money under control.</p>
              </div>
              {user && <div className="fw-head-stat"><span className="fw-head-stat-label">Left to spend</span><span className={"fw-head-stat-value " + (over ? "bad" : "")}>{formatPeso(remaining)}</span></div>}
            </div>

            <div className="shell-grid">
              <section className="card shell-span-8" id="fare-check">
                <div className="card-head">
                  <div>
                    <h2>Route and fare</h2>
                    <p>Pick exact streets, confirm the distance, then see the official fare.</p>
                  </div>
                  <div className="section-tag">Fare check</div>
                </div>
                <div className="card-body">
                  <div className="point-grid">
                    <PointCard
                      which="origin" label="A" title="Origin" active={activePick === "origin"}
                      place={origin} query={originQuery} suggestions={originSug}
                      onQuery={(v) => { setOriginQuery(v); if (origin && v !== origin.label) setOrigin(null); }}
                      onFocus={() => setActivePick("origin")}
                      onPickSuggestion={async (s) => { setOrigin(s); setOriginQuery(s.label); setOriginSug([]); if (dest) await computeRoute(s, dest); else setActivePick("dest"); }}
                      onPickMap={() => setActivePick("origin")}
                      onUseMyLocation={useMyLocation} locating={locating}
                      onClear={() => { setOrigin(null); setOriginQuery(""); setRouteLine([]); setRouteDistanceKm(null); setBreakdown(null); }}
                      onSave={() => addSavedPlace("origin")}
                    />
                    <div className="swap-col">
                      <button type="button" className="swap-btn" onClick={swapPoints} aria-label="Swap origin and destination" title="Swap A and B">⇄</button>
                    </div>
                    <PointCard
                      which="dest" label="B" title="Destination" active={activePick === "dest"}
                      place={dest} query={destQuery} suggestions={destSug}
                      onQuery={(v) => { setDestQuery(v); if (dest && v !== dest.label) setDest(null); }}
                      onFocus={() => setActivePick("dest")}
                      onPickSuggestion={async (s) => { setDest(s); setDestQuery(s.label); setDestSug([]); if (origin) await computeRoute(origin, s); else setActivePick("origin"); }}
                      onPickMap={() => setActivePick("dest")}
                      onClear={() => { setDest(null); setDestQuery(""); setRouteLine([]); setRouteDistanceKm(null); setBreakdown(null); }}
                      onSave={() => addSavedPlace("dest")}
                    />
                  </div>

                  <div style={{ marginTop: 12 }}>
                    <div className="small-label">Quick places (tap to set {activePick === "origin" ? "A" : "B"})</div>
                    <div className="chip-row">
                      {["Home", "School", "Work"].map((name) => {
                        const sp = savedPlaces.find(p => p.name.toLowerCase() === name.toLowerCase());
                        return (
                          <button key={name} className="place-chip" onClick={() => {
                            if (sp) useSavedPlace(sp, activePick);
                            else { const p = activePick === "origin" ? origin : dest; if (!p) { setStatus(`Pick ${activePick === "origin" ? "A" : "B"} on the map first, then save it as ${name}.`); return; } setSavedPlaces(prev => [{ id: uid(), name, label: p.label, lat: p.lat, lng: p.lng }, ...prev]); }
                          }}>
                            {name} <span>{sp ? "saved" : "save current"}</span>
                          </button>
                        );
                      })}
                      {savedPlaces.filter(sp => !["home", "school", "work"].includes(sp.name.toLowerCase())).filter(sp => sp.name.toLowerCase().includes(placeSearch.toLowerCase())).map((sp) => (
                        <button key={sp.id} className="place-chip" onClick={() => useSavedPlace(sp, activePick)} title={`Set as ${activePick}`}>
                          {sp.name} <span>→ {activePick === "origin" ? "A" : "B"}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pick-hint">
                    <span className={"pick-indicator " + activePick}>{activePick === "origin" ? "Click the map to place point A" : "Click the map to place point B"}</span>
                    <span className="muted">Pins are draggable. Reverse geocode confirms the street.</span>
                  </div>

                  <div className="map-wrap">
                    <MapContainer center={[CEBU_CENTER.lat, CEBU_CENTER.lng]} zoom={13} scrollWheelZoom={true}>
                      <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                      <ClickSetter onPick={(p) => void applyPoint(activePick, p)} />
                      {origin && <Marker position={[origin.lat, origin.lng]} icon={originIcon} draggable={true} eventHandlers={{ dragend: (e) => { const ll = e.target.getLatLng(); void applyPoint("origin", { lat: ll.lat, lng: ll.lng }); } }} />}
                      {dest && <Marker position={[dest.lat, dest.lng]} icon={destIcon} draggable={true} eventHandlers={{ dragend: (e) => { const ll = e.target.getLatLng(); void applyPoint("dest", { lat: ll.lat, lng: ll.lng }); } }} />}
                      {routeLine.length > 0 && <Polyline positions={routeLine.map(p => [p.lat, p.lng])} pathOptions={{ color: "#0d6a59", weight: 5, opacity: 0.82 }} />}
                      {pointsForMap.length > 0 && <FitBounds points={pointsForMap} />}
                    </MapContainer>
                  </div>

                  <div className="route-bar">
                    <span className="route-chip"><strong>Road distance estimate:</strong> {routeDistanceKm ? `${routeDistanceKm.toFixed(2)} km (OSRM)` : "not calculated"}</span>
                    <span className="route-chip"><strong>Total:</strong> {totalDistance.toFixed(2)} km</span>
                    {legs.length > 1 && <span className="route-chip"><strong>Legs:</strong> {legs.length}</span>}
                  </div>

                  <div style={{ marginTop: 18 }}>
                    <div className="field-row" style={{ alignItems: "end" }}>
                      <div className="field">
                        <label htmlFor="ptype">Passenger type</label>
                        <select id="ptype" value={passengerType} onChange={(e) => setPassengerType(e.target.value as PassengerType)}>
                          <option value="regular">Regular</option>
                          <option value="student">Student (20% discount)</option>
                          <option value="senior">Senior citizen (20% discount)</option>
                          <option value="pwd">PWD (20% discount)</option>
                        </select>
                      </div>
                      <div className="field">
                        <label>Need a transfer?</label>
                        <button type="button" className="mini-btn" onClick={addLeg}>+ Add transfer leg</button>
                      </div>
                    </div>

                    <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
                      {legs.map((leg, i) => (
                        <div key={leg.id} style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr) 140px auto", gap: 10, alignItems: "end", padding: "12px", border: "1px solid #e3e3dc", borderRadius: 10, background: "#fcfcfa" }}>
                          <div style={{ fontWeight: 700, fontSize: 13, color: "var(--muted)", paddingBottom: 12 }}>Leg {i + 1}</div>
                          <div className="field">
                            <label>Vehicle</label>
                            <select value={leg.vehicleType} onChange={(e) => updateLeg(leg.id, { vehicleType: e.target.value as VehicleType })}>
                              <option value="traditional_jeepney">Traditional Jeepney</option>
                              <option value="modern_jeepney">Modern Jeepney</option>
                            </select>
                          </div>
                          <div className="field">
                            <label>Distance (km)</label>
                            <input type="number" min="0" step="0.1" value={leg.distanceKm || ""} onChange={(e) => updateLeg(leg.id, { distanceKm: Number(e.target.value) })} />
                          </div>
                          <div style={{ paddingBottom: 2 }}>
                            {legs.length > 1 && <button type="button" className="mini-btn ghost" onClick={() => removeLeg(leg.id)}>Remove</button>}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="hint" style={{ marginTop: 8 }}>Leg 1 uses the A→B road distance estimate. Adjust it if the real jeepney route differs. Add a leg only for transfers.</div>
                  </div>

                  <div className="actions">
                    <button className="btn" onClick={() => { if (origin && dest) void computeRoute(origin, dest); else setError("Pick both point A and point B first."); }} disabled={loadingRoute}>{loadingRoute ? "Calculating..." : (breakdown ? "Recalculate route" : "Calculate fare")}</button>
                    <button className="btn ghost" onClick={() => { setOrigin(null); setDest(null); setOriginQuery(""); setDestQuery(""); setRouteLine([]); setRouteDistanceKm(null); setBreakdown(null); setLegs([{ id: uid(), vehicleType: "traditional_jeepney", distanceKm: 0 }]); setError(""); setStatus(""); setActivePick("origin"); }}>Clear all</button>
                  </div>

                  {status && <div className="notice">{status}</div>}
                  {error && <div className="notice error">{error}</div>}

                  {breakdown && (
                    <div className="result" aria-live="polite">
                      <div className="fare-total">
                        <div>
                          <div className="label">Official fare estimate</div>
                          <div className="amount">{formatPeso(breakdown.total)}</div>
                        </div>
                        <div className="meta">
                          <div><strong>{totalDistance.toFixed(2)} km</strong> total</div>
                          <div>{legs.length} leg{legs.length > 1 ? "s" : ""}</div>
                          {breakdown.totalDiscount > 0 && <div style={{ marginTop: 8 }}><span className="badge">20% discount applied</span></div>}
                        </div>
                      </div>
                      <div className="breakdown">
                        {breakdown.legs.map((l, i) => {
                          const t = tariffs[l.vehicleType];
                          const overMin = Math.max(0, l.distanceKm - t.baseKm);
                          return (
                            <div key={i} style={{ display: "grid", gap: 6, padding: "8px 0", borderBottom: "1px solid #eceae5" }}>
                              <div className="breakdown-row">
                                <span>Leg {i + 1}: {vehicleLabel(l.vehicleType)} ({l.distanceKm.toFixed(2)} km)</span>
                                <span>{formatPeso(l.netFare)}</span>
                              </div>
                              <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6 }}>
                                {formatPeso(t.baseFare)} for first {t.baseKm} km + {l.succeedingKm} km x {formatPeso(t.perKmRate)} = {formatPeso(l.grossFare)}
                                {l.discount > 0 ? ` · discount -${formatPeso(l.discount)}` : ""}
                                {overMin > 0 ? ` · ${overMin.toFixed(2)} km above minimum band` : " · within minimum band"}
                              </div>
                            </div>
                          );
                        })}
                        <div className="breakdown-row"><span>Gross</span><span>{formatPeso(breakdown.totalGross)}</span></div>
                        <div className="breakdown-row"><span>Discount</span><span>-{formatPeso(breakdown.totalDiscount)}</span></div>
                        <div className="breakdown-row" style={{ fontWeight: 700 }}><span>Total due</span><span>{formatPeso(breakdown.total)}</span></div>
                      </div>
                      <div className="source-link">
                        <div><strong style={{ color: "var(--ink)" }}>How this was computed:</strong> road distance estimate ({totalDistance.toFixed(2)} km) x LTFRB tariff. The first {breakdown.legs[0].baseKm} km are charged as a flat minimum; only distance beyond that is multiplied by the per-km rate (rounded up to the next km).</div>
                        <div style={{ marginTop: 6 }}>Sources: {Object.values(tariffs).map(t => <span key={t.id}><a href={t.sourceUrl} target="_blank" rel="noreferrer">{t.label}</a> (effective {t.effectiveDate}) </span>)}</div>
                        <div style={{ marginTop: 6 }}>Fare is an estimate from the published matrix. The fare board/official matrix is the final reference.</div>
                      </div>

                      <div style={{ marginTop: 18, borderTop: "1px solid #e3e4de", paddingTop: 16 }}>
                        <div className="field-row" style={{ alignItems: "end" }}>
                          <div className="field">
                            <label htmlFor="paid">Amount you actually paid (PHP)</label>
                            <input id="paid" type="number" min="0" step="0.25" value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} />
                            <div className="hint">Compare official fare vs what the driver charged.</div>
                          </div>
                          <div>
                            <button className="btn secondary" onClick={handleLogTrip} disabled={!breakdown}>Log trip to budget</button>
                          </div>
                        </div>
                        {amountPaid !== "" && breakdown && Number(amountPaid) > breakdown.total && (
                          <div className="notice error" style={{ marginTop: 10 }}>You paid {formatPeso(round2(Number(amountPaid) - breakdown.total))} more than the computed official fare. Keep this log for your budget record.</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <section className="card shell-span-4" id="budget-planner">
                <div className="card-head">
                  <div>
                    <h2>Budget planner</h2>
                    <p>Set your fare allowance and see what each trip costs you.</p>
                  </div>
                  {user && <span className="section-tag">{periodLabel(budget.period)}</span>}
                </div>
                <div className="card-body budget-box">
                  {!user ? (
                    <form onSubmit={handleLogin} className="stack" style={{ display: "grid", gap: 12 }}>
                      <div className="notice">Log in to save your budget and trip history. Demo login is local; Supabase auth replaces it in production.</div>
                      <div className="field"><label htmlFor="name">Name</label><input id="name" value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="Your name" /></div>
                      <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="you@example.com" /></div>
                      <div><button className="btn" type="submit">Log in</button></div>
                    </form>
                  ) : (
                    <>
                      <div className="budget-hero">
                        <div>
                          <div className="budget-hero-label">Left to spend</div>
                          <div className={"budget-hero-amount " + (over ? "bad" : "")}>{formatPeso(remaining)}</div>
                          <div className="budget-hero-sub">
                            {over
                              ? `Over by ${formatPeso(round2(spent - budget.amount))} this ${budget.period} period`
                              : budget.period === "weekly"
                                ? `About ${formatPeso(round2(remaining / 7))} per day for the rest of the week`
                                : budget.period === "monthly"
                                  ? `About ${formatPeso(round2(remaining / 30))} per day for the rest of the month`
                                  : "Available for fares today"}
                          </div>
                        </div>
                        <div className="budget-ring-wrap" aria-hidden="true">
                          <div className="budget-ring" style={{ background: `conic-gradient(${over ? "var(--red)" : "var(--green)"} ${Math.min(100, progress) * 3.6}deg, #e6e5df 0deg)` }}>
                            <div className="budget-ring-inner"><span>{Math.min(999, Math.round(progress))}%</span></div>
                          </div>
                        </div>
                      </div>

                      <div className="budget-stats">
                        <div className="stat"><div className="k">Spent</div><div className="v">{formatPeso(round2(spent))}</div></div>
                        <div className="stat"><div className="k">Budget</div><div className="v">{formatPeso(budget.amount)}</div></div>
                        <div className="stat"><div className="k">Trips logged</div><div className="v">{trips.length}</div></div>
                      </div>

                      <div className="field-row">
                        <div className="field">
                          <label htmlFor="period">Budget period</label>
                          <select id="period" value={budget.period} onChange={(e) => setBudget({ ...budget, period: e.target.value as Budget["period"] })}>
                            <option value="daily">Daily</option>
                            <option value="weekly">Weekly</option>
                            <option value="monthly">Monthly</option>
                          </select>
                        </div>
                        <div className="field">
                          <label htmlFor="amount">Budget amount (PHP)</label>
                          <input id="amount" type="number" min="0" step="1" value={budget.amount} onChange={(e) => setBudget({ ...budget, amount: Number(e.target.value) })} />
                        </div>
                      </div>

                      <div className="preset-row">
                        {[100, 150, 200, 300].map((amt) => (
                          <button key={amt} type="button" className={"preset-btn " + (budget.amount === amt ? "active" : "")} onClick={() => setBudget({ ...budget, amount: amt })}>PHP {amt}</button>
                        ))}
                      </div>

                      <div className="impact-card">
                        <div className="impact-label">After this trip</div>
                        <div className="impact-value">
                          {breakdown
                            ? formatPeso(round2(Math.max(0, budget.amount - spent - Number(amountPaid || breakdown.total))))
                            : "No fare calculated"}
                        </div>
                        <div className="impact-sub">
                          {breakdown
                            ? `Left if you log ${formatPeso(Number(amountPaid || breakdown.total))}. ${!over && Number(amountPaid || breakdown.total) > 0 ? `About ${Math.floor(remaining / Number(amountPaid || breakdown.total))} more rides like this fit your budget.` : ""}`
                            : "Calculate a fare to see the impact on your budget."}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </section>

              <section className="card shell-span-8" id="trip-log">
                <div className="card-head">
                  <div><h2>Trip log</h2><p>Official fare vs what you paid.</p></div>
                  {trips.length > 0 && <button className="pill" onClick={() => setTrips([])}>Clear log</button>}
                </div>
                <div className="card-body">
                  {trips.length === 0 ? (
                    <div className="empty">No trips logged yet. Calculate a fare, then log it to start tracking.</div>
                  ) : (
                    <ul className="trip-list">
                      {trips.slice(0, 8).map((t) => {
                        const diff = round2(t.amountPaid - t.fare);
                        return (
                          <li key={t.id} className="trip-item">
                            <div>
                              <div className="route">{t.origin} → {t.destination}</div>
                              <div className="sub">{new Date(t.at).toLocaleString()} · {t.distanceKm.toFixed(2)} km · {t.vehicleType} · {t.passengerType}</div>
                              <div className="sub">Official {formatPeso(t.fare)} · Paid {formatPeso(t.amountPaid)}</div>
                              {diff !== 0 && <div className={"delta " + (diff > 0 ? "over" : "under")}>{diff > 0 ? `Paid ${formatPeso(diff)} over official fare` : `Paid ${formatPeso(Math.abs(diff))} under official fare`}</div>}
                            </div>
                            <div className="fare">{formatPeso(t.amountPaid)}</div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>

              <section className="card shell-span-4" id="fare-matrix">
                <div className="card-head">
                  <div><h2>Fare matrix</h2><p>Published rates used by the calculator. Read-only.</p></div>
                </div>
                <div className="card-body" style={{ display: "grid", gap: 14 }}>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                      <thead>
                        <tr style={{ textAlign: "left", borderBottom: "1px solid #d8d8d0" }}>
                          <th style={{ padding: "8px 6px" }}>Mode</th>
                          <th style={{ padding: "8px 6px" }}>Minimum</th>
                          <th style={{ padding: "8px 6px" }}>Per km</th>
                          <th style={{ padding: "8px 6px" }}>Student/PWD/Senior</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(Object.keys(tariffs) as VehicleType[]).map((key) => {
                          const t = tariffs[key];
                          return (
                            <tr key={key} style={{ borderBottom: "1px solid #eceae5" }}>
                              <td style={{ padding: "10px 6px", fontWeight: 600, color: "var(--ink)" }}>{t.label}</td>
                              <td style={{ padding: "10px 6px" }}>{formatPeso(t.baseFare)} <span style={{ color: "var(--muted)" }}>first {t.baseKm} km</span></td>
                              <td style={{ padding: "10px 6px" }}>{formatPeso(t.perKmRate)}</td>
                              <td style={{ padding: "10px 6px" }}>{formatPeso(round2(t.baseFare * (1 - t.discountRate)))} <span style={{ color: "var(--muted)" }}>min</span></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.7 }}>
                    <div><strong style={{ color: "var(--ink)" }}>20% discount.</strong> Students, senior citizens, and PWDs pay 20% less. Carry a valid ID.</div>
                    <div style={{ marginTop: 8 }}><strong style={{ color: "var(--ink)" }}>How it’s computed.</strong> Minimum covers the first 4 km. Distance beyond that is charged per succeeding km (rounded up), then discount is applied when eligible.</div>
                    <div style={{ marginTop: 8 }}><strong style={{ color: "var(--ink)" }}>If charged more.</strong> Log the official fare and the amount you paid. The difference helps you track overcharges; the fare board/official matrix is the final reference.</div>
                    <div style={{ marginTop: 8 }}>Sources: {Object.values(tariffs).map(t => <span key={t.id}><a href={t.sourceUrl} target="_blank" rel="noreferrer">{t.label}</a> (effective {t.effectiveDate}) </span>)}</div>
                  </div>
                </div>
              </section>
            </div>

            <p className="footer-note">FareWise prototype. Verify tariff values against the latest LTFRB matrix before official use.</p>
          </div>
        </main>
      </div>
    </div>
  );
}

function Icon({ name }: { name: "menu" | "search" | "plus" | "bell" | "route" | "wallet" | "list" | "table" | "settings" | "help" }) {
  const common = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "menu": return <svg {...common}><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
    case "search": return <svg {...common}><circle cx="11" cy="11" r="6" /><path d="M20 20l-3.5-3.5" /></svg>;
    case "plus": return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
    case "bell": return <svg {...common}><path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" /><path d="M9 17a3 3 0 0 0 6 0" /></svg>;
    case "route": return <svg {...common}><circle cx="6" cy="6" r="2" /><circle cx="18" cy="18" r="2" /><path d="M8 6h7a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h7" /></svg>;
    case "wallet": return <svg {...common}><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5z" /><path d="M16 12h5" /></svg>;
    case "list": return <svg {...common}><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3 6h.01M3 12h.01M3 18h.01" /></svg>;
    case "table": return <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M9 10v9" /></svg>;
    case "settings": return <svg {...common}><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 1-2 .06l-.16-.09a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.2a2 2 0 0 1-1 1.72l-.15.1a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.16-.1a2 2 0 0 1 2 .07l.15.08a2 2 0 0 1 1 1.74V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 1 2-.06l.16.09a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.2a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.16.1a2 2 0 0 1-2-.07l-.15-.08a2 2 0 0 1-1-1.74V4a2 2 0 0 0-2-2Z" /><circle cx="12" cy="12" r="3" /></svg>;
    case "help": return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2-3 4" /><path d="M12 17h.01" /></svg>;
  }
}


