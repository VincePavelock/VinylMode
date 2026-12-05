# CLAUDE.md — VinylMode commercial application

Persistent instructions for every Claude Code session in this repository. Read this
file fully before changing anything. If an instruction here conflicts with a task
prompt, stop and ask.

## 1. Product mission

VinylMode is a proprietary music-technology and direct-to-fan commercial platform
that brings the emotional, musical, visual and collecting experience of physical
vinyl into a digital environment. It is **not** a conventional streaming service.

Two experiences share one platform:

- **VinylMode Fan** — discover, purchase, collect, play and share digital vinyl
  records. Releases are sold whole (single / EP / album), never as individual tracks.
  Each owned copy is an individually numbered edition with provenance.
- **VinylMode Artist** — upload original masters, approve the VinylMode presentation,
  manage releases and editions, sell direct to fans, see analytics.

Public launch target: Q3 2027, anchored by Devin Kennedy's album release.

## 2. Private audio technology boundary — NON-NEGOTIABLE

The VinylMode Technology Platform (vinyl acoustic modelling, Sound & Surface,
recording-specific adaptive intelligence, material-sensitive DSP — VinylMode 4.5,
4.6 Experimental and related work) is developed **separately and privately**.

In this repository you must **never**:

- recreate, approximate or independently implement vinyl processing;
- add generic vinyl effects, EQ, saturation, crackle, noise, convolution, or any
  audio "enhancement" (no `AudioWorklet`, `OfflineAudioContext`, `ConvolverNode`,
  `BiquadFilterNode`, `WaveShaperNode` processing chains);
- import engine source, impulse responses, calibration data, or confidential
  reference recordings;
- add the engine as a dependency.

Physical vinyl playback is the scientific reference; the goal is fidelity to it, not
"better than vinyl". The app receives **finished audio files** (original + VinylMode
renders) produced by a separate, versioned processing service on Google Cloud Run,
and only plays them. Every processed asset records its `engineVersion`.

`src/test/guardrails.test.ts` enforces part of this automatically. Do not weaken it.

## 3. Architecture

```
React + Vite + TypeScript SPA (mobile-first, responsive)
 ├─ Fan experience      /, /marketplace, /player, /profile
 ├─ Artist experience   /artist, /artist/{releases,upload,analytics,commerce,settings}
 └─ Shared: auth, models, design system
Firebase: Auth · Firestore · Storage · Hosting
Google Cloud Run: versioned VinylMode processing service (separate repo, private)
```

- `src/app/` — router, layouts, navigation config (`navigation.ts` holds nav order),
  approved copy (`copy.ts`).
- `src/components/` — shared design-system components (Brand, Icons, Button,
  Typography, EmptyState, WoodShelf, RecordCrate, Turntable, nav, transitions).
- `src/pages/fan/`, `src/pages/artist/` — route screens.
- `src/models/` — shared TypeScript data models; `collections.ts` holds Firestore paths.
- `src/lib/` — env config, lazy Firebase client, auth provider.
- `firestore.rules`, `storage.rules` — security rules (deny by default).
- `docs/DATA_MODEL.md` — Firestore schema. `docs/IMPLEMENTATION_STATUS.md` — what is
  real vs. proposed. **Update both whenever you change the corresponding code.**

Future native apps: keep business logic and models framework-agnostic (`src/models`,
future `src/domain`), so they can be shared with React Native or server code.

### Artist production workflow (architectural requirement)

Original master upload → technical validation → full-song analysis →
recording-specific adaptive processing → dynamically selected 30-second audition
(chorus / bridge / instrumental climax / other revealing passage, chosen per
recording) → synchronised, loudness-matched Original vs VinylMode comparison →
**explicit artist approval** → production packaging → scheduled publication.

Every recording receives material-appropriate processing, never a universal preset.
Albums keep a coherent sonic identity without erasing individual track character.
Nothing is published without a recorded artist approval.

## 4. Technology stack

React 19, Vite, TypeScript (strict), React Router 7, Firebase JS SDK (Auth,
Firestore, Storage — loaded lazily only when configured), Firebase Hosting,
Vitest + Testing Library, Playwright (smoke script). Self-hosted fonts via
@fontsource (no third-party font CDN).

## 5. Design system

The Fan app is a premium wooden-shelf record collection — an exceptional
independent record store, not a SaaS dashboard or a streaming-app clone.

| Token | Value |
|---|---|
| Background | `--vm-bg` #171310 deep warm charcoal (never blue-black, never pure black) |
| Text | `--vm-text` #F2EDE4 warm cream; `--vm-text-muted` warm gray |
| Accent | `--vm-accent` #C9973F — the **only** accent colour |
| Wood | walnut `--vm-walnut*` with SVG-noise grain `--vm-wood-grain` / `--vm-wood-figure` |
| Display type | Fraunces (variable, optical size) — headings, empty-state lines |
| UI type | Inter (variable) — navigation, body, controls |

All tokens live in `src/styles/tokens.css`; use them, never raw values in components.

Rules: no glassmorphism, no neon, no decorative gradients (a single soft light pool
on the wall is the only allowance), no cartoon illustration, no clutter. Every section
inherits the shelf language: wood, spines, sleeves, discs. Spine width follows format
(7" single narrowest, 10" EP, 12" album widest); spine colour follows variant
colourway with a muted default.

Empty-state copy is approved verbatim and lives in `src/app/copy.ts`. Do not edit
without approval. **Never** seed mock releases, fake artists, placeholder covers or
fictional data — real releases enter only through the artist backend.

## 6. Security requirements

- Roles (`artist`, `admin`, `artistIds`) come **only** from Firebase Auth custom
  claims set server-side. Users can never grant themselves roles; the `role` field
  on `/users` is display-only and rules lock it to `fan` on create.
- Ownership, copies, sales, entitlements, processing jobs, approvals and redemptions
  are **server-authoritative**: no client writes.
- Original masters are never client-readable (Storage rules). Renders are served via
  server-issued signed URLs only.
- Simulated/test transactions must never create genuine ownership records or
  reportable sales (`Sale.reportable = false`, `environment = 'development'`).
- Never commit secrets: `.env*` (except `.env.example`), service-account JSON, keys.
  Never print secrets in output.
- Use emulators or the approved development project. Never modify live production data.
- No public deployment, cloud-permission changes or billable services without
  explicit approval from Vincent/Devin.

## 7. Industry metadata

Preserve ISRC per recording, UPC/EAN per release or eligible edition, release dates
and territories, street date, engine version, edition size, serial numbers,
ownership history and artist authorisation. Architecture must allow future
Luminate reporting. **Never claim chart eligibility** anywhere in UI or copy —
VinylMode has no confirmed approval for its reporting/redemption model. No
download/export of audio files.

## 8. Development conventions

- TypeScript strict; no `any` without a comment explaining why.
- Components: one component per file, colocated CSS file, class prefix `vm-`.
- Collection names from `COLLECTIONS` in `src/models/collections.ts`, never literals.
- Accessibility: semantic landmarks, visible focus (amber outline), labelled nav,
  `prefers-reduced-motion` respected, tap targets ≥ 44px.
- Mobile-first CSS; desktop breakpoints at 860px (fan) and 900px (artist).
- Keep `navigation.ts` the single source of nav order.

## 9. Testing requirements

Before declaring any build step done:

```bash
npm run typecheck
npm test                       # Vitest: routes, copy, guardrails
npm run build
npm run dev                    # then, in another shell:
npm run smoke                  # Playwright: every route, mobile + desktop, zero console errors
```

Report actual results. Never skip, disable or weaken a test to get green. When
Firestore/Storage rules change, test them against the Firebase emulator
(`firebase emulators:exec`) once the Firebase CLI is available.

## 10. Git workflow

- Work on the assigned feature branch; never push to `main` without approval.
- Commit only after a step's acceptance checklist passes. Small, descriptive commits.
- Never push, deploy, or open a PR unless explicitly asked.
- Never commit secrets, audio files, engine code or `dist/`.

## 11. Phased roadmap

MVP (one build at a time, each reviewed and approved before the next):

1. **01 — Foundation, application shell & design system** ← complete, awaiting review
2. 02 — Artist backend, metadata & ingestion integration
3. 03 — Collection & digital record shelves
4. 04 — Marketplace & discovery
5. 05 — Release detail & digital record presentation
6. 06 — VinylMode Player (placeholder audio until real renders exist)
7. 07 — Profile & Settings

Later phases: purchases, collector recaps, gifting, resale, listening rooms,
payments & payouts, chart-reporting infrastructure, embeddable widgets, Shopify.

**Do not skip ahead.** Do not start the next build until the current one is approved.
