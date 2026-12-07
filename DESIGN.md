# FareWise Metro Cebu — Design System (DESIGN.md)

## Aesthetic direction
**Calm Editorial Transit** — trustworthy, warm, and clear. A civic utility that feels considered: editorial typography for key moments, quiet surfaces, a deep teal accent, and strong hierarchy without visual noise.

## Typography
- **Display / headings:** Fraunces (Google Fonts), used for brand marks, panel titles, hero numbers, and key stats.
- **Body / UI:** Outfit (Google Fonts), used for all interface copy, labels, tables, and controls.
- **Rules:** No Inter/Roboto/Arial as primary (avoided). Keep type scale consistent; prefer weight and size over extra styles.

## Color (light)
- Background: `#f7f6f3` (warm paper)
- Surfaces: `#ffffff`, `#fdfcfb`
- Ink: `#1a2321`, secondary `#2d3a38`
- Muted: `#5c6b68`
- Primary (teal): `#0f766e` (dark hover `#0d5f59`), tints `#e6f4f2` / `#ccf0eb`
- Accent warm: `#b86b2c` (sparingly)
- Success: `#1a7a5e`; Danger: `#c2413a`
- Borders: low-alpha ink (`rgba(26,35,33,0.08–0.14)`)

## Color (dark)
- Driven by `[data-theme="dark"]` tokens in `src/styles/app.css` (deep green-black surfaces, `#2dd4bf` teal accent).

## Layout & shape
- Max content width ~1400px for page wraps; generous padding (24–32px desktop).
- Radii: sm 8px, md 12px, lg 16px, xl 20px.
- Shadows: soft, layered (`--shadow-sm/md/lg`).
- Navbar: fixed, blurred surface (`rgba(253,252,251,0.85)`) with 72px height desktop / 64px mobile.

## Components (key)
- **Navbar:** brand (Fraunces), status pills, theme toggle, avatar/login.
- **Nav drawer:** slide-over panel, teal active state, coverage card in footer.
- **Fare Check:** gradient teal fare banner (Fraunces amount), map panel + desktop drawer / mobile bottom sheet, planner blocks.
- **Panels/KPIs:** white surfaces, Fraunces headings, tabular nums for figures.
- **Tables:** clean headers, hover rows, pill badges for passenger/diff.
- **Auth modal:** centered card, blurred backdrop, clear hierarchy.

## Motion
- Transitions use `--ease` (cubic-bezier 0.4,0,0.2,1), 150–280ms. Respect `prefers-reduced-motion`.

## Files of record
- Global styles: `src/styles/app.css`
- Font loading: `index.html` (Fraunces + Outfit)
- Theme toggle sets `data-theme` on `document.documentElement` (handled in `App.tsx`).

_Last updated: redesign pass (no functional changes)._
