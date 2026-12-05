# Implementation status

Last updated: 2026-12-05 — MVP Build 01 (Foundation, application shell & visual identity).

Legend: **Operational** = implemented and tested locally · **Proposed** = designed and
documented, not active · **Simulated** = stand-in behaviour · **Not implemented** = future build.

## Operational (local)

| Area | Notes |
|---|---|
| App shell (React + Vite + TS) | Runs locally via `npm run dev`; production build succeeds |
| Fan routes | `/` Collection (home), `/marketplace`, `/player`, `/profile`; 404 page |
| Artist routes | `/artist`, `/artist/releases`, `/artist/upload`, `/artist/analytics`, `/artist/commerce`, `/artist/settings` |
| Navigation | Desktop header; mobile bottom tab bar; artist sidebar (desktop) / section strip (mobile); links between Fan and Artist |
| Design system | Tokens, Fraunces + Inter (self-hosted), Button, Typography, Icons, EmptyState, WoodShelf, RecordCrate, Turntable, page transitions |
| Empty states | All required copy, verbatim, in `src/app/copy.ts` |
| Browse the Marketplace | Navigates Collection → Marketplace |
| Tests | Vitest route/copy tests, repository guardrails; Playwright smoke script (mobile + desktop, zero console errors) |

## Proposed (documented, not active)

| Area | Where |
|---|---|
| Firestore schema (all 19 requested entities) | `src/models/`, `docs/DATA_MODEL.md` |
| Firestore security rules | `firestore.rules` — written, **not yet emulator-tested or deployed** |
| Storage security rules | `storage.rules` — written, **not yet emulator-tested or deployed** |
| Firebase Hosting config | `firebase.json` (SPA rewrite, security headers) — not deployed |
| Environment separation | `.env.example`, `VITE_APP_ENV`, emulator switch, `.firebaserc` defaults to `demo-vinylmode` (cannot reach live services) |
| Auth foundation | `AuthProvider` reads user + custom claims when Firebase is configured; no sign-in UI |
| Production workflow | Documented in CLAUDE.md, models and the Upload page; nothing executes |

## Simulated

None. No placeholder audio, mock releases, fake artists or simulated transactions exist.

## Not implemented

- Sign-in / account creation UI; artist-claim route guard (Build 02)
- Artist backend: release creation, metadata, master upload, processing-service integration (Build 02)
- Shelf with owned records, spines, search, wishlist (Build 03)
- Marketplace browse/discovery (Build 04); release detail (Build 05)
- Player: spinning record, tonearm, needle drop, Original ⇄ VinylMode toggle, mini-player (Build 06)
- Profile stats and settings (Build 07)
- Purchases, payments, payouts, pre-orders, resale, gifting, listening rooms, Luminate reporting, widgets, Shopify (Phase 2)
- Any audio processing — permanently out of scope for this repository

## Infrastructure status

| Item | Status |
|---|---|
| GitHub repository | `VincePavelock/VinylMode` — was empty; Build 01 committed on branch `claude/intelligent-bell-c7g0kt`, **not pushed** |
| Firebase project | Not connected from this environment (no CLI login, no web config). Project ID unverified |
| Firebase CLI | Not installed in the build environment |
| Hosting auto-deploy | Not configured from here |
| Cloud Run processing service | Separate private track; not referenced beyond data-model handles |
