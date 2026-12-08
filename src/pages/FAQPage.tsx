import { useState } from "react";
import { formatPeso, round2 } from "../lib/fare";
import type { Tariff, VehicleType } from "../lib/types";

type Props = {
  tariffs: Record<VehicleType, Tariff>;
};

export function FAQPage({ tariffs }: Props) {
  const faqs = [
    { cat: "tariffs" as const, q: "What are the current jeepney fares in Metro Cebu?", a: (<p>FareWise uses the published LTFRB jeepney fare matrix. The current rates are shown in the reference cards above, including minimum fares, succeeding-kilometer rates, and discounted minimums.</p>) },
    { cat: "tariffs" as const, q: "How is my fare computed?", a: (<div className="faq-answer-stack"><p>The calculator uses road distance between points A and B, then applies the LTFRB matrix.</p><p><strong>Minimum fare</strong> covers the first 4 km. Distance beyond 4 km is charged per succeeding kilometer (rounded up), then the 20% discount is applied when eligible.</p><p className="muted">Example: 6.2 km on a traditional jeepney = ₱14.00 + 3 km × ₱2.00 = ₱20.00.</p></div>) },
    { cat: "discounts" as const, q: "Who gets the 20% discount?", a: <p>Students, senior citizens, and persons with disabilities (PWDs) get a 20% discount. Select the passenger type before calculating and carry a valid ID.</p> },
    { cat: "discounts" as const, q: "What if I was charged more than the official fare?", a: <p>Log the trip and enter the amount you actually paid. The Trip Log compares the official fare against what you paid and shows the difference clearly.</p> },
    { cat: "routing" as const, q: "Why do I need to pick specific streets?", a: <p>Fare depends on distance. Picking the exact street or landmark for A and B gives a more accurate road-distance estimate than broad place names.</p> },
    { cat: "routing" as const, q: "Is the distance exact?", a: <p>It's a road-distance estimate from OSRM. Real jeepney routes may differ slightly. You can manually adjust the kilometer value before logging.</p> },
    { cat: "budget" as const, q: "How does the budget planner work?", a: <p>Set a daily, weekly, or monthly fare allowance. FareWise shows how much you'll have left after a trip and tracks spending from logged trips.</p> },
    { cat: "tariffs" as const, q: "Where do the tariff rates come from?", a: (<p>Rates are based on published LTFRB fare matrix sources shown with effective dates. Verify against the latest official LTFRB matrix before official use.</p>) },
  ];

  const [faqQuery, setFaqQuery] = useState("");
  const [faqCat, setFaqCat] = useState<"all" | "tariffs" | "discounts" | "routing" | "budget">("all");
  const [openFaq, setOpenFaq] = useState<string | null>("What are the current jeepney fares in Metro Cebu?");

  const filteredFaqs = faqs.filter((f) => (faqCat === "all" || f.cat === faqCat) && (!faqQuery.trim() || (f.q + " " + f.cat).toLowerCase().includes(faqQuery.toLowerCase())));
  const cats = [{ id: "all", label: "All" }, { id: "tariffs", label: "Tariffs" }, { id: "discounts", label: "Discounts" }, { id: "routing", label: "Routing" }, { id: "budget", label: "Budget" }] as const;

  return (
    <div className="page-wrap">
      <header className="page-hero">
        <p className="page-kicker">Help &amp; reference</p>
        <h1 className="page-title">Fare FAQ and tariff reference</h1>
        <p className="page-sub">Answers about jeepney fares, discounts, routing, and how FareWise estimates trips in Metro Cebu. Need an estimate now? <a href="/" onClick={(e) => { e.preventDefault(); window.history.pushState({}, "", "/"); window.dispatchEvent(new PopStateEvent("popstate")); }}>Open the fare calculator</a>.</p>
      </header>
      <div className="faq-ref-grid">
        {(Object.keys(tariffs) as VehicleType[]).map((key) => {
          const t = tariffs[key];
          return (
            <div className="faq-ref-card" key={key}>
              <div className="faq-ref-top">
                <div>
                  <div className="faq-ref-kicker">Quick tariff reference</div>
                  <h3 className="faq-ref-title">{t.label}</h3>
                </div>
                <div className="faq-ref-date">Effective {t.effectiveDate}</div>
              </div>
              <div className="faq-ref-rates">
                <div className="faq-ref-rate"><span className="faq-ref-rate-label">First {t.baseKm} km</span><strong className="faq-ref-rate-value">{formatPeso(t.baseFare)}</strong></div>
                <div className="faq-ref-rate"><span className="faq-ref-rate-label">Per succeeding km</span><strong className="faq-ref-rate-value">{formatPeso(t.perKmRate)}</strong></div>
                <div className="faq-ref-rate"><span className="faq-ref-rate-label">Discounted minimum</span><strong className="faq-ref-rate-value">{formatPeso(round2(t.baseFare * (1 - t.discountRate)))}</strong></div>
              </div>
              <div className="faq-ref-note">20% discount for Student, Senior, and PWD passengers.</div>
            </div>
          );
        })}
      </div>

      <div className="panel">
        <div className="panel-head">
          <div>
            <h2>Frequently asked questions</h2>
            <p>Clear answers about fares, discounts, routing, and budgeting.</p>
          </div>
        </div>
        <div className="panel-body">
          <div className="faq-tools">
            <label className="search-field">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="6"/><path d="M20 20l-3.5-3.5"/></svg>
              <input aria-label="Search FAQs" value={faqQuery} onChange={(e) => setFaqQuery(e.target.value)} placeholder="Search FAQs..." />
            </label>
            <div className="faq-tabs">
              {cats.map((c) => <button key={c.id} type="button" aria-pressed={faqCat === c.id} className={"faq-tab " + (faqCat === c.id ? "active" : "")} onClick={() => setFaqCat(c.id as any)}>{c.label}</button>)}
            </div>
          </div>

          <div className="faq-list">
            {filteredFaqs.length === 0 ? <div className="empty-state">No FAQs match your search.</div> : filteredFaqs.map((item) => {
              const open = openFaq === item.q;
              return (
                <div key={item.q} className={"faq-item " + (open ? "open" : "")}>
                  <button type="button" className="faq-question" aria-expanded={open} onClick={() => setOpenFaq(open ? null : item.q)}>
                    <span className="faq-q-left">
                      <span className="faq-cat-pill">{item.cat}</span>
                      <span className="faq-q-label">{item.q}</span>
                    </span>
                    <span className={"faq-chevron " + (open ? "open" : "")} aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m6 9 6 6 6-6"/></svg></span>
                  </button>
                  {open && <div className="faq-answer">{item.a}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
