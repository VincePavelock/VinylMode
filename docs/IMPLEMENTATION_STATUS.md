# Implementation status

Last updated: 2026-12-11. Build 02 iteration (prototype + shared Fan nav), VinylMode 3.0 private demonstration, interactive prototype, MVP Build 01, Build 01.5 (visual review & preview tooling), plus Architectural Addendum 001 (Engineer
environment, Artist Intelligence) and Addendum 002 (First Press, ownership-based
artist connections).

Legend: **Operational** = implemented and tested locally · **Foundation** = designed,
typed, secured and documented, not active · **Simulated** = stand-in behaviour ·
**Not implemented** = future build.

## Operational (local)

| Area | Notes |
|---|---|
| App shell (React + Vite + TS) | Runs locally via `npm run dev`; production build succeeds |
| Fan routes | `/` Collection (home), `/marketplace`, `/player`, `/profile`; 404 page |
| Artist routes | `/artist`, `/artist/releases`, `/artist/upload`, `/artist/analytics`, `/artist/commerce`, `/artist/settings` |
| Engineer routes (local preview only) | `/engineer`, `/engineer/{queue,reviews,releases,engine,audit}` via `npm run dev:engineer`; compiled out of production builds (verified by `scripts/check-bundle.mjs`) |
| Navigation | Fan: header plus a floating glass tab bar on all sizes (Now Playing · Collection · Marketplace · Profile), drag along the bar or swipe the page to change section, directional transitions. Artist/Engineer: shared `ConsoleLayout` (sidebar on desktop, section strip on mobile). Engineer is never linked from Fan or Artist |
| Design system | Tokens, Fraunces + Inter (self-hosted), Button, Typography, Icons, EmptyState, WoodShelf, RecordCrate, Disc, light/dark themes (system), glass tokens for floating chrome, page transitions. Turntable removed (Build 02) |
| Empty states | All required copy, verbatim, in `src/app/copy.ts` |
| Browse the Marketplace | Navigates Collection → Marketplace |
| Firestore & Storage security rules | Written and **tested against the local emulator** (`npm run test:rules`, 24 tests). Not deployed |
| Permission helpers | `src/lib/permissions.ts`, unit-tested |
| Publication gate | `isClearedForPublication()` enforces both approvals, the matching presentation and release authorization; unit-tested |
| Preview tooling | `npm run preview:deploy` — guarded Firebase Hosting preview-channel deploy (refuses `live`, demo project, >30d; verifies no source maps/audio/docs/Engineer code; `noindex`). Dry-run tested; **never deployed** (no project access yet). See `docs/REVIEW.md` |
| VinylMode 3.0.1 private demonstration | `npm run showcase`: upload-first artist onboarding (drag and drop or choose WAV/AIFF/FLAC; embedded tags and artwork read; artist confirms details; artist pack is an optional Engineering utility), rights confirmation, real master (fingerprinted), live engine gateway client **and** manual transfer, technical review with synchronised loudness-matched A/B, Ruby Red 30-second audition, independent approvals bound to a presentation hash, authentic-edition recommendation and PRYSM Edition Studio, release authorization, invited-listener acquisition and playback. Local only. See `docs/SHOWCASE.md` |
| Shared record renderer & models | `Disc` (7/10/12-inch, 33⅓/45/78 RPM, PRYSM, solid, translucent, marble, splatter, split), `models/edition.ts`, `models/engine.ts`, `models/catalogIntelligence.ts` |
| Interactive prototype | `npm run demo` / `demo:engineer` / `build:demo`; Fan, Artist, Analytics and (local-only) Engineer experiences with fictional data. Build 02 iteration + visual pass (swipeable record, simplified screens): full-screen shelf with one-tap play, 3D record object, record-filling Now Playing (sides, artist-provided lyrics, Up Next from the shelf), Marketplace bins, artist socials and updates switch, listening history. See `docs/DEMO.md` |
| Tests | Vitest (61), rules (24), Playwright smoke (default and engineer preview, mobile + desktop, zero console errors), bundle check |

## Foundation (documented and typed, not active)

| Area | Where |
|---|---|
| Shared data model: catalogue, production, ownership, events, analytics, connections | `src/models/`, `docs/DATA_MODEL.md` |
| Three-environment architecture, permission matrix, production state machine, provenance | `docs/ARCHITECTURE.md` |
| Engineering roles (`qc_reviewer`, `engineer`, `production_manager`) | `src/models/identity.ts`, rules |
| Artist Intelligence: event families and rollup model | `src/models/events.ts`; Artist Analytics page lists areas, shows no figures |
| First Press: copy mark, purchaser sequence, policy version | `src/models/ownership.ts`, rules |
| Ownership-based connections, mutes, consent, deduplicated notifications | `src/models/ownership.ts`, rules |
| Firebase Hosting config | `firebase.json` (SPA rewrite, security headers), not deployed |
| Environment separation | `.env.example`, `VITE_APP_ENV`, emulator switch, `.firebaserc` defaults to `demo-vinylmode` (cannot reach live services) |
| Auth foundation | `AuthProvider` reads user and custom claims when Firebase is configured; no sign-in UI |

## Simulated

**Only inside the interactive prototype** (`src/demo/`, `VITE_DEMO=true` builds; see
`docs/DEMO.md`): fictional artists and releases, generated artwork and music, a demo
collection, simulated purchases, pre-orders, First Press, notifications, production
states, approvals and illustrative analytics, all in browser localStorage. The product
build contains none of it (bundle check + guardrail test).

The product itself has no placeholder audio and no mock releases, artists, engineering
approvals, analytics, First Press records, collectors, notifications or transactions.
Rules-test fixtures exist only inside the ephemeral emulator during a test run.

## Not implemented

- Sign-in / account creation UI; claim-gated Artist access (02A); claim-based Engineer access and deployment (02B)
- Artist backend, master ingestion, Core-service integration (02A)
- Engineering queue, QC, review and approval actions (02B)
- Event capture and analytics rollups (02C)
- Collection shelves, First Press presentation, Artists in Your Collection (03)
- Marketplace (04), release detail (05), player (06), profile/settings (07)
- First Press qualification and connection changes (08), share cards (09), gifting/resale (10), listening rooms (11), payments, notification delivery and campaigns (12), widget/Shopify (13)
- Any audio processing. This is permanently out of scope for this repository.

## Infrastructure status

| Item | Status |
|---|---|
| GitHub repository | `VincePavelock/VinylMode` was empty; branch `claude/intelligent-bell-c7g0kt` pushed (currently GitHub's default branch; no `main` yet) |
| Firebase project | Not connected from this environment (no CLI login, no web config). Project ID unverified |
| Firebase CLI | Installed as a dev dependency (`firebase-tools`) for emulators; not logged in |
| Hosting auto-deploy | None, by design. No GitHub workflows; Firebase GitHub integration must not be enabled |
| Repository visibility | **Public (temporary, founder-authorised).** High-priority task to make private: `docs/DEVELOPMENT_CHECKLIST.md` |
| Cloud Run processing service | Separate private track; referenced only through data-model handles |
