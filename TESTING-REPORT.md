# FareWise — Pro Testing Report

**System under test:** FareWise Metro Cebu — jeepney fare calculator (Vite + React + Leaflet/OSRM + Supabase auth)
**Repo:** `C:\Proj\farewise-new`
**Date:** Mon Dec 07 2026
**Testers:** 10 pro testers (build, fare engine, break-ui, auth, gating, routing, a11y, mobile, data, deployment)

---

## Executive summary

| Area | Tester | Status |
|------|--------|--------|
| Build & compilation | 1 | PASS |
| Fare calculation engine | 2 | PASS (32/32 assertions) |
| Break-ui worst-case data | 3 | 6 findings (1 Broken, 2 Fragile, 3 Info) |
| Auth / OTP flow | 4 | Code-verified (no live Supabase env) |
| Protected-page gating | 5 | PASS |
| Map / routing (OSRM) | 6 | 3 findings (2 Fragile, 1 Info) |
| Accessibility | 7 | PASS with notes |
| Mobile / responsive | 8 | PASS |
| Data persistence | 9 | 3 findings (1 High, 2 Medium) |
| Deployment / config | 10 | 3 findings (1 High, 2 Medium) |

**No show-stoppers.** The app builds cleanly, TypeScript compiles with zero errors, and the fare engine is correct across boundaries, discounts, and multi-leg trips. The items below are real defects or risks to fix before production.

---

## Tester 1 — Build & compilation (PASS)

**Method:** `npm run build`, `npx tsc --noEmit`, `npm run test:fare`.

**Result:**
- `vite build` succeeds in ~2.9s. `dist/index.html` + CSS + JS emitted.
- TypeScript: zero errors.
- Existing fare unit tests: 10/10 pass.
- Build warning only: main chunk is 664 kB (>500 kB). Consider `rollupOptions.output.manualChunks` or lazy-loading the admin/auth routes.

---

## Tester 2 — Fare calculation engine (PASS — 32/32 assertions)

**Method:** Ran the committed `src/lib/fare.test.ts` (10 cases) plus a temporary edge-case suite (22 cases), then removed the temp file.

**All pass, including:**
- Boundaries: 0 km, exactly 4 km, 4.0001 km (ceil → 1 succeeding km = PHP 16), 3.9999 km (still minimum = PHP 14)
- Negative distance clamps to 0 → base fare
- All discount types: student/senior/pwd 20% off (traditional 5 km = 12.80; modern 5 km = 15.52)
- Discounted minimums: traditional 11.20, modern 13.60
- Large distances: 100 km → traditional 206, modern 247.40
- Empty legs throws; missing tariff throws
- `round2`, `formatPeso` correct
- Multi-leg mixed vehicles: 12.80 + 13.60 = 26.40, discount 6.60

**Verdict:** The LTFRB matrix math (base 4 km, per-succeeding-km rounded up, 20% discount) is correct.

---

## Tester 3 — Break-ui worst-case data

**Method:** Mapped every rendered value across `App.tsx`, `FareBanner`, `FareSummaryCard`, `RoutePlanner`, `RouteSelector`, `BottomSheet`, `OTPVerify`, `TopBar`, `Sidebar` and applied the break-ui catalog (long names/emails, empty states, single item, counts of 1, missing values, zero trips, large lists, non-Latin text, geolocation denial, service failure).

| # | Severity | Field | Worst-case value | What happens | Fix |
|---|----------|-------|------------------|--------------|-----|
| 1 | Broken | Reverse geocode / search | Nominatim returns 403 (no `User-Agent` header) | `searchPlaces`/`reverseGeocode` throw; origin/label falls back to raw `lat,lng`; route calc still works via OSRM but labels are ugly coords | Add `User-Agent: FareWise/1.0` header to Nominatim fetches (`src/lib/geo.ts`) |
| 2 | Fragile | Place name (Nominatim `display_name`) | Very long name, e.g. "Jose Rizal Memorial State University Main Campus, ..." | `place-selected-text` uses `white-space: nowrap; text-overflow: ellipsis` — truncated, no way to read full value | Add `title` tooltip or detail view; consider wrapping |
| 3 | Fragile | Email in OTP helper text | `bartholomew.fitzgerald@northwind-industries-holdings.example.com` | Already handled: `overflow-wrap: anywhere` exists on `.otp-helper`. Holds up. | — |
| 4 | Info | Trip count | Exactly 1 trip | `trip-log` subtitle says "1 logged trip" (correct plural via ternary). Holds up. | — |
| 5 | Info | Empty trip log | Zero trips | Empty state renders correctly. Holds up. | — |
| 6 | Info | Distance input | User types negative or huge number | `computeLegFare` clamps negatives to 0; `<input min="0">` blocks negative in UI but not via dev console. Holds up. | — |

**Decisions for you:**
- Long place names: truncate-with-tooltip (start carries meaning: street + area).
- Nominatim `User-Agent`: required by their usage policy; add it.

---

## Tester 4 — Auth / OTP flow (code-verified)

**Method:** Static review of `App.tsx`, `LoginForm.tsx`, `ForgotPassword.tsx`, `OTPVerify.tsx`, `src/lib/supabase.ts`. No live Supabase project is configured (no `.env`), so live sign-in/signup/OTP could not be exercised end-to-end.

**Verified in code:**
- `isSupabaseConfigured` guard: when env vars missing, login shows a graceful notice ("Auth is not configured in this demo build…") and fare check/budget still work without login. ✅
- Login (password), signup (`signUp`), forgot-password (`signInWithOtp`), OTP verify (`verifyOtp` type `email`/`signup`) all wired. ✅
- Signup auto-routes to OTP page when `!confirmed_at`. ✅
- OTP inputs: paste distributes 6 digits, non-digits rejected, `maxLength={1}`, auto-advance, backspace moves focus back, focus ring, `autoComplete="one-time-code"`, `inputMode="numeric"`. ✅
- Auth modal uses `role="dialog" aria-modal="true"`, Escape closes, focus trapped to close button. ✅

**Finding (Medium):**
- `src/components/auth/LoginForm.tsx` exists but is **dead code** — `App.tsx` renders its own inline login form; `LoginForm` is imported nowhere. Remove or wire it in.

---

## Tester 5 — Protected-page gating (PASS)

**Method:** Reviewed `navigateTo`/`requireAuth` and `PROTECTED_PAGES = ["budget-planner", "trip-log"]`.

- Budget Planner and Trip Log show a sign-in banner when `!user`; navigating there opens the auth modal with `authMode="login"`. ✅
- Fare Check and FAQ remain fully usable without login. ✅
- `handleLogTrip` calls `requireAuth` — logging a trip requires sign-in, trips written to Supabase with RLS scoped to `auth.uid()`. ✅
- Logout clears local user/trips/budget and signs out of Supabase. ✅

---

## Tester 6 — Map / routing (OSRM)

**Method:** Reviewed `src/lib/geo.ts` (`searchPlaces`, `reverseGeocode`, `routeOsrm`) and `src/components/CommuteMap.tsx`.

| # | Severity | Area | Finding |
|---|----------|------|---------|
| 1 | Fragile | OSRM routing | Calls public demo server `router.project-osrm.org` with no API key. Rate-limited; under load `routeOsrm` throws → user sees "No road route found." Acceptable fallback, but not production-reliable. |
| 2 | Fragile | Nominatim | `searchPlaces`/`reverseGeocode` send no `User-Agent` header. Nominatim blocks or rate-limits agentless requests (403). Add `User-Agent: FareWise/1.0 (+contact)`. |
| 3 | Info | Search bounding | `bounded=0` means results are *biased* to the Cebu viewbox, not restricted — a search can return non-Cebu places. Low risk; acceptable for a demo. |

**Map UX holds up:** click-to-place, draggable pins, `fitBounds` padding, scroll preservation on drag/zoom, `ResizeObserver` invalidation, "My location" geolocation with deny fallback, swap/clear controls, loading states.

---

## Tester 7 — Accessibility (PASS with notes)

**Method:** Reviewed ARIA, keyboard, focus, color, reduced motion, touch targets.

**Holds up:**
- `role="radiogroup" aria-label` on passenger chips, `aria-checked`, `aria-live="polite"` status/inline notes, `aria-describedby` on OTP inputs, `aria-modal` dialog, Escape closes, `:focus-visible` teal rings, 44 px touch targets enforced in CSS, `prefers-reduced-motion` kills transitions/animations, dark-mode parity via `data-theme`, `aria-label` on all icon buttons.

**Notes (Low):**
- OTP Verify button contains a literal `✓` (U+2713 checkmark). PLAN.md mandates "no emojis (SVG icons only)". Replace with an SVG checkmark to stay compliant.
- `TopBar` avatar uses `user.name.slice(0,1)` — if `name` is empty, shows blank. Minor.
- `navbar-search` CSS exists (`.navbar-search`, `.navbar-search-toggle`) but no search control is rendered in `TopBar` — dead CSS / missing feature, harmless.

---

## Tester 8 — Mobile / responsive (PASS)

**Method:** Reviewed media queries (@640, @760, @860, @980, @1100, @1180), BottomSheet snaps, viewport units.

- Mobile (<980px): workspace stacks to 1 column, map above controls, BottomSheet appears (collapsed/half/expanded), nav becomes a drawer with overlay, `navbar-search` hidden.
- Touch targets ≥44 px (`min-height` on buttons/inputs/selects).
- `100dvh` used for mobile viewport; `viewport-fit=cover` in meta.
- Pointer events on sheet handle; `touch-action: none`.

---

## Tester 9 — Data persistence (3 findings)

**Method:** Reviewed `loadState`/`saveTrip`/`saveBudget`/localStorage/`supabase/schema.sql`/RLS.

| # | Severity | Finding |
|---|----------|---------|
| 1 | High | **Misleading copy in `src/AdminApp.tsx`:** card text says "Changes are saved through Supabase with row-level security," but the admin page actually persists tariffs to **localStorage** (`farewise_v2`), not Supabase. The main app never reads admin tariffs either (it uses `DEFAULT_TARIFFS` / `saved.tariffs`). Fix the copy or wire Supabase. |
| 2 | Medium | Trip log "Clear log" only clears local `trips` state; comment acknowledges server-side delete is not implemented. With Supabase + RLS, users could expect cloud delete. Add `DELETE FROM trips WHERE user_id = ...` or update the notice. |
| 3 | Medium | `savedPlaces` and `tariffs` are localStorage-only; `loadUserData` on login syncs trips + budget to Supabase but **not** saved places. Cross-device saved places are lost. |

**Holds up:** Budgets upsert with `onConflict(user_id, period)`; trips inserted with `user_id`; RLS policies restrict rows to `auth.uid()`; profiles auto-created via `handle_new_user` trigger.

---

## Tester 10 — Deployment / config (3 findings)

**Method:** Reviewed `vercel.json`, `Dockerfile`, `nginx.conf`, `docker-compose.yml`, `.env.example`, `vite.config.ts`.

| # | Severity | Finding |
|---|----------|---------|
| 1 | High | **No `.env` present** and none committed (correct). `.env.example` requires `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`. Until these are set, auth is gracefully degraded (demo mode) — expected, but must be documented for deployers. PLAN.md step 1–2 covers this manually. |
| 2 | Medium | `docker-compose.yml` hardcodes `VITE_ADMIN_PASS: admin123` as a build arg — a default password baked into the image. Change to a secret/empty default and inject at runtime. |
| 3 | Medium | `vercel.json` SPA fallback routes all `/(.*)` to `index.html` — correct for client-side routing. `nginx.conf` `try_files` equivalent. Both fine. |

**Manual steps still needed from user (per PLAN.md):**
1. Create Supabase project, run `supabase/schema.sql` in SQL Editor.
2. Copy `.env.example` → `.env`, fill Supabase URL + anon key.
3. Connect repo to Vercel, add env vars, deploy.
4. Optional: set `VITE_ADMIN_PASS` for tariff admin page.

---

## Consolidated fix list

**Fix now (recommended):**
1. `src/lib/geo.ts` — add `User-Agent` header to Nominatim requests (breaks under Nominatim policy otherwise).
2. `src/AdminApp.tsx` — correct the "saved through Supabase" copy (it's localStorage) OR wire Supabase tariff writes.
3. Remove dead code: `src/components/auth/LoginForm.tsx` and `src/components/LegList.tsx` (unused).
4. `src/components/auth/OTPVerify.tsx` — replace `✓` with SVG icon (no-emoji rule).
5. Trip log "Clear log" — implement server-side delete or clarify the notice.

**Fix before production:**
6. Set `VITE_ADMIN_PASS` via secret, not the `docker-compose.yml` default `admin123`.
7. Consider code-splitting the 664 kB chunk (admin/auth routes).
8. Sync `savedPlaces` to Supabase on login if cross-device saved places matter.

---

## What held up (the app is solid here)

- Fare engine math across every boundary/discount/multi-leg case (32/32).
- Build + TypeScript clean.
- OTP input robustness (paste, non-digits, auto-advance, backspace, focus rings).
- Auth gating; graceful demo-mode degradation when Supabase env is missing.
- Accessibility: ARIA, focus, 44 px targets, reduced motion, dark mode.
- Mobile layout and bottom-sheet snaps.
- RLS + profile trigger in schema.
- OSRM/geolocation fallback behavior (route failure shows a clear error, app doesn't crash).

**Bottom line:** FareWise demo is functionally sound and builds cleanly. The highest-risk items are the Nominatim `User-Agent` header (can break geocoding in production) and the AdminApp localStorage-vs-Supabase copy mismatch. Everything else is polish or deployment configuration.
