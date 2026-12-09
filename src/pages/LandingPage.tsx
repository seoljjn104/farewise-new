import type { NavId } from "../components/Sidebar";
import { DEFAULT_TARIFFS } from "../lib/fare";

export function LandingPage(props: { onNavigate: (id: NavId) => void }) {
  const trad = DEFAULT_TARIFFS.traditional_jeepney;
  const mod = DEFAULT_TARIFFS.modern_jeepney;

  return (
    <div className="landing-page">
      <section className="landing-hero" aria-label="FareWise Metro Cebu">
        <div className="landing-hero-inner">
          <div className="landing-hero-copy">
            <p className="landing-kicker">Metro Cebu jeepney fares</p>
            <h1 className="landing-title">
              Know your fare
              <span className="landing-title-accent"> before you ride.</span>
            </h1>
            <p className="landing-lead">
              FareWise estimates jeepney fares in Metro Cebu using road distance and published LTFRB fare matrix rates.
              Pick your route, check the fare, and plan your commute budget.
            </p>
            <div className="landing-actions">
              <button type="button" className="hero-primary-btn landing-primary-btn" onClick={() => props.onNavigate("fare-check")}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                Calculate a fare
              </button>
              <button type="button" className="hero-secondary-link landing-secondary-btn" onClick={() => props.onNavigate("faq")}>
                See fare rates &amp; FAQ
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
              </button>
            </div>
            <div className="landing-trust" aria-label="Coverage">
              <span className="landing-trust-dot" aria-hidden="true"></span>
              <span>Cebu City, Mandaue, Lapu-Lapu, Consolacion, Talisay</span>
            </div>
          </div>

          <div className="landing-hero-preview" aria-label="Fare estimate example">
            <div className="landing-preview-card">
              <div className="landing-preview-top">
                <div>
                  <div className="landing-preview-label">Fare estimate</div>
                  <div className="landing-preview-sub">Road distance + LTFRB matrix</div>
                </div>
                <div className="landing-preview-badge">LTFRB rates</div>
              </div>

              <div className="landing-preview-map" aria-hidden="true">
                <svg viewBox="0 0 520 220" className="landing-preview-map-svg" xmlns="http://www.w3.org/2000/svg" role="presentation">
                  <defs>
                    <linearGradient id="lgRoad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#0f766e" stopOpacity="0.9" />
                      <stop offset="100%" stopColor="#b86b2c" stopOpacity="0.9" />
                    </linearGradient>
                  </defs>
                  <rect width="520" height="220" rx="18" fill="#eef5f3" />
                  <g stroke="#d7e5e2" strokeWidth="1">
                    <path d="M0 44H520M0 88H520M0 132H520M0 176H520" />
                    <path d="M72 0V220M144 0V220M216 0V220M288 0V220M360 0V220M432 0V220" />
                  </g>
                  <g stroke="#c7d9d5" strokeWidth="8" strokeLinecap="round" fill="none">
                    <path d="M40 150L120 132L180 146L250 110L330 96L420 70L486 56" />
                    <path d="M92 24L120 132L150 198" />
                    <path d="M250 24L250 110L286 196" />
                    <path d="M390 20L330 96L320 200" />
                  </g>
                  <g stroke="#f7fbfa" strokeWidth="2.5" strokeLinecap="round" fill="none">
                    <path d="M40 150L120 132L180 146L250 110L330 96L420 70L486 56" />
                    <path d="M92 24L120 132L150 198" />
                    <path d="M250 24L250 110L286 196" />
                    <path d="M390 20L330 96L320 200" />
                  </g>
                  <path d="M120 132C165 136 210 132 250 110C292 88 330 96 372 82C405 71 430 66 456 58" stroke="url(#lgRoad)" strokeWidth="5.5" strokeLinecap="round" fill="none" />
                  <g>
                    <circle cx="120" cy="132" r="13" fill="#0f766e" />
                    <circle cx="120" cy="132" r="17" fill="none" stroke="#0f766e" strokeOpacity="0.18" strokeWidth="8" />
                    <text x="120" y="136" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff" fontFamily="Outfit, sans-serif">A</text>
                  </g>
                  <g>
                    <circle cx="456" cy="58" r="13" fill="#b86b2c" />
                    <circle cx="456" cy="58" r="17" fill="none" stroke="#b86b2c" strokeOpacity="0.18" strokeWidth="8" />
                    <text x="456" y="62" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff" fontFamily="Outfit, sans-serif">B</text>
                  </g>
                </svg>
              </div>

              <div className="landing-preview-route">
                <div className="landing-preview-stop">
                  <span className="landing-preview-dot is-a" aria-hidden="true">A</span>
                  <div className="landing-preview-stop-text">
                    <span className="landing-preview-stop-label">From</span>
                    <span className="landing-preview-stop-name">Ayala Center Cebu</span>
                  </div>
                </div>
                <div className="landing-preview-line" aria-hidden="true"></div>
                <div className="landing-preview-stop">
                  <span className="landing-preview-dot is-b" aria-hidden="true">B</span>
                  <div className="landing-preview-stop-text">
                    <span className="landing-preview-stop-label">To</span>
                    <span className="landing-preview-stop-name">SM City Cebu</span>
                  </div>
                </div>
              </div>

              <div className="landing-preview-fare">
                <div>
                  <div className="landing-preview-fare-label">Estimated fare</div>
                  <div className="landing-preview-fare-amount">₱15.00</div>
                </div>
                <div className="landing-preview-fare-meta">
                  <span>2.4 km</span>
                  <span className="landing-preview-meta-dot" aria-hidden="true"></span>
                  <span>Regular</span>
                </div>
              </div>

              <div className="landing-preview-breakdown">
                <div className="landing-preview-row">
                  <span>Traditional jeepney</span>
                  <span>₱{trad.baseFare.toFixed(2)} base</span>
                </div>
                <div className="landing-preview-row">
                  <span>Student / Senior / PWD</span>
                  <span className="landing-preview-discount">20% discount</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-facts" aria-label="Fare basics">
        <div className="landing-facts-inner">
          <div className="landing-fact">
            <div className="landing-fact-value">₱{trad.baseFare.toFixed(0)}</div>
            <div className="landing-fact-label">Traditional base fare</div>
            <div className="landing-fact-note">First {trad.baseKm} km</div>
          </div>
          <div className="landing-fact">
            <div className="landing-fact-value">₱{mod.baseFare.toFixed(0)}</div>
            <div className="landing-fact-label">Modern base fare</div>
            <div className="landing-fact-note">First {mod.baseKm} km</div>
          </div>
          <div className="landing-fact">
            <div className="landing-fact-value">20%</div>
            <div className="landing-fact-label">Eligible discount</div>
            <div className="landing-fact-note">Student, Senior, PWD</div>
          </div>
          <div className="landing-fact">
            <div className="landing-fact-value">5</div>
            <div className="landing-fact-label">Metro Cebu areas</div>
            <div className="landing-fact-note">Coverage in one tool</div>
          </div>
        </div>
      </section>

      <section className="landing-info" aria-label="About FareWise">
        <div className="landing-info-inner">
          <div className="landing-info-head">
            <p className="landing-section-kicker">What it is</p>
            <h2 className="landing-section-title">FareWise Metro Cebu</h2>
            <p className="landing-section-lead">FareWise is a commuter tool for Metro Cebu. It helps you estimate jeepney fares and understand how much a trip may cost before you ride.</p>
          </div>

          <div className="landing-cards">
            <article className="landing-card">
              <div className="landing-card-icon" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 6h7a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h7"/></svg>
              </div>
              <p className="landing-card-kicker">How it works</p>
              <h3 className="landing-card-title">Distance + LTFRB rates</h3>
              <p className="landing-card-text">Choose an origin and destination on the map or by search. FareWise estimates road distance, then applies the selected jeepney fare matrix and any eligible discount.</p>
            </article>

            <article className="landing-card">
              <div className="landing-card-icon" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              </div>
              <p className="landing-card-kicker">What you need</p>
              <h3 className="landing-card-title">Route and passenger type</h3>
              <p className="landing-card-text">Enter where you're coming from and where you're going. Select Traditional or Modern jeepney, then choose Regular, Student, Senior, or PWD passenger type.</p>
            </article>

            <article className="landing-card">
              <div className="landing-card-icon" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
              </div>
              <p className="landing-card-kicker">Good to know</p>
              <h3 className="landing-card-title">Estimate, not an official receipt</h3>
              <p className="landing-card-text">FareWise is an independent tool and is not affiliated with LTFRB. Actual fares can differ due to route changes, detours, or updated fare boards. Verify with the latest official LTFRB matrix.</p>
            </article>
          </div>

          <p className="landing-coverage-note">
            Coverage includes Metro Cebu areas such as Cebu City, Mandaue, Lapu-Lapu, Consolacion, and Talisay. Map and place results depend on available OpenStreetMap and routing data.
          </p>
        </div>
      </section>

      <section className="landing-cta" aria-label="Start calculating">
        <div className="landing-cta-inner">
          <div>
            <p className="landing-section-kicker">Ready to check a fare?</p>
            <h2 className="landing-cta-title">Plan your next ride with a clear estimate.</h2>
            <p className="landing-cta-text">Pick your route, choose your passenger type, and see the fare before you board.</p>
          </div>
          <button type="button" className="hero-primary-btn landing-primary-btn" onClick={() => props.onNavigate("fare-check")}>
            Calculate a fare
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </button>
        </div>
      </section>
    </div>
  );
}
