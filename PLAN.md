# FareWise — Supabase + Vercel + OTP implementation plan (COMPLETE)

## Status: DONE — build passes (`npm run build` clean)

### Done
1. **Supabase integration** — `src/lib/supabase.ts` (client), `supabase/schema.sql` (profiles/trips/budgets + RLS + trigger for auto profile creation).
2. **Vercel deployment** — `vercel.json` (SPA fallback to index.html, asset routes), `.env.example` (required env vars).
3. **Demo removal** — Deleted `src/ShellDemo.tsx` (dead Acme demo shell). Removed "demo mode"/"local demo profile" copy from TopBar, App, AdminApp. Renamed `auth-demo-note` → `auth-note`.
4. **Login gating** — `handleLogTrip` requires auth; budget-planner and trip-log show sign-in wall when not authenticated and full Supabase-backed data when signed in.
5. **Forgot-password OTP** — `ForgotPassword.tsx` (email → `signInWithOtp`) → `OTPVerify.tsx` (6-digit code → `verifyOtp` type `email`), wired through `authPage` state in App.tsx.
6. **OTP confirmation UI** — matches spec exactly: full-width section bg, vertically centered stack (brand mark → name → heading → instruction → label → 6 square digit inputs → helper → Verify w/ checkmark → back link). Narrow-viewport scaling, dark mode, focus rings, reduced motion.
7. **break-ui robustness** — paste distributes 6 digits across fields, non-digits rejected, max 1 char/field, auto-advance on entry, backspace moves focus back, focus ring on focused field, long helper email wraps (`overflow-wrap: anywhere`).
8. **taste-skill compliance** — no emojis (SVG icons only), extends existing FareWise tokens (teal, DM Sans), one accent color, dark-mode parity, 44px touch targets, accessible labels/aria.

### Files created
- `src/lib/supabase.ts`
- `src/lib/supabase.ts` + `src/vite-env.d.ts`
- `src/components/auth/OTPVerify.tsx`
- `src/components/auth/ForgotPassword.tsx`
- `src/components/auth/LoginForm.tsx` (reusable, not yet wired into modal)
- `supabase/schema.sql`
- `.env.example`
- `vercel.json`
- `PLAN.md`

### Files modified
- `src/App.tsx` — Supabase session, authUserId, gating, OTP/forgot pages, removed demo
- `src/components/TopBar.tsx` — removed "demo profile" wording
- `src/components/auth/*.tsx` (new)
- `src/styles/app.css` — OTP page styles + dark mode
- `src/AdminApp.tsx` — demo copy → Supabase/RLS wording

### Still needed from user (manual steps)
1. Create a Supabase project, run `supabase/schema.sql` in its SQL Editor.
2. Copy `.env.example` → `.env` and fill in `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` (from Supabase Settings → API).
3. Connect the repo to Vercel, add the same env vars, deploy. `vercel.json` handles SPA routing.
4. Optional: set `VITE_ADMIN_PASS` for the tariff admin page.
