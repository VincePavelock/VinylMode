# CLAUDE.md — VinylMode commercial application

Persistent instructions for every Claude Code session in this repository. Read this
file fully before changing anything. If an instruction here conflicts with a task
prompt, stop and ask.

## 0. Starting a session

Read in this order, then check `git log` and `git status`:
`CLAUDE.md` → `docs/DEVELOPMENT_CHECKLIST.md` (current position, next step, owed
decisions) → `docs/IMPLEMENTATION_STATUS.md` → `docs/ARCHITECTURE.md` →
`docs/DATA_MODEL.md` → `docs/REVIEW.md` (routes, previews). These documents and the
committed branch are sufficient to resume; earlier conversations are not needed.
Do not begin a new build unless the founders have approved it.

**Repository confidentiality:** the GitHub repo is *temporarily public* by founder
authorization. Until the checklist shows it private, add **no** further confidential
material: credentials, financial or partner terms, label/partner names,
unreleased-music details, engine/DSP specifics, Luminate correspondence, private
artist data or screenshots of the Engineer environment.

Specification sources: Dec 4, 2026 Build Spec; MVP Build 01 directive; Architectural
Addendum 001 (Engineer environment, Artist Intelligence); Architectural Addendum 002
(First Press, ownership-based artist connections). The consolidated architecture is in
`docs/ARCHITECTURE.md`.

## 1. Product mission

VinylMode is a proprietary music-technology and direct-to-fan commercial platform
that brings the emotional, musical, visual and collecting experience of physical
vinyl into a digital environment. It is **not** a conventional streaming service.

Three environments share one platform (one Firebase project, one data model, one rule set):

- **VinylMode Fan** (consumer): discover, purchase, collect, play, gift, resell and share
  digital vinyl records. Releases are sold whole (single / EP / album), never as
  individual tracks. Each copy is individually numbered, with provenance.
- **VinylMode Artist** (artist-facing): upload masters, intelligent audition, artist
  approval, releases, commerce, analytics, fan engagement.
- **VinylMode Engineer** (private, internal): ingestion, processing oversight, QC,
  engineering approval, production management, release authorization.

Signature product ideas:

- **First Press:** a permanent collectible mark on a copy whose original buyer
  purchased within 24 h of release or was among the first 100 distinct owners.
- **Ownership is the connection:** no follow button and no follower counts. Owning an
  artist's record connects a fan to that artist's future releases.

Public launch target: Q3 2027, anchored by Devin Kennedy's album release.

## 2. Private audio technology boundary — NON-NEGOTIABLE

The VinylMode Technology Platform (vinyl acoustic modelling, Sound & Surface,
recording-specific adaptive intelligence, material-sensitive DSP — VinylMode 4.5,
4.6 Experimental, the Digital Master / VinylMode Converter and related work) is
developed **separately and privately** (internally named **VinylCode**). The private **VinylMode Core** service on Cloud
Run is the sole authority for audio analysis, processing and rendering.

In this repository you must **never**:

- recreate, approximate or independently implement vinyl processing or analysis;
- add generic vinyl effects, EQ, saturation, crackle, noise, convolution, or any
  audio "enhancement" (no `AudioWorklet`, `OfflineAudioContext`, `ConvolverNode`,
  `BiquadFilterNode`, `WaveShaperNode` processing chains);
- duplicate the 4.5/4.6 engineering player or its DSP;
- import engine source, impulse responses, coefficients, calibration data, or
  confidential reference recordings; or store processing parameters (profiles are
  opaque handles only);
- add the engine as a dependency.

Physical vinyl playback is the scientific reference; the goal is fidelity to it, not
"better than vinyl". The app receives **finished audio files** and only plays them.
Every processed asset records its `engineVersion`. Original masters are never modified.

`src/test/guardrails.test.ts` enforces part of this automatically. Do not weaken it.

## 3. Architecture

```
React + Vite + TypeScript SPA (mobile-first, responsive)
 ├─ Fan        /player, /, /marketplace, /profile   (tab order: Now Playing, Collection, Marketplace, Profile)
 ├─ Artist     /artist/{,releases,upload,analytics,commerce,settings}
 ├─ Engineer   /engineer/{,queue,reviews,releases,engine,audit}   (local preview only; see §6)
 └─ Shared: auth, permissions, models, design system
Firebase: Auth · Firestore · Storage · Hosting
Google Cloud Run: VinylMode Core processing service (separate private repo)
```

- `src/app/` — router, `FanLayout`, `ConsoleLayout` (Artist and Engineer shells),
  `navigation.ts` (single source of nav order), approved copy (`copy.ts`).
- `src/components/` — design-system components.
- `src/pages/{fan,artist,engineer}/` — route screens.
- `src/models/` — shared TypeScript models: `identity`, `catalogue`, `production`,
  `ownership`, `events`, `collections` (Firestore paths).
- `src/lib/` — env, lazy Firebase client, `AuthProvider`, `permissions.ts`, `engineerAccess.ts`.
- `firestore.rules`, `storage.rules` — deny by default; tested in `tests/rules/`.
- `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/IMPLEMENTATION_STATUS.md`:
  **update them whenever you change the corresponding code.**

Future native apps: keep business logic and models framework-agnostic.

### Production workflow and two independent approvals

13 stages (`PRODUCTION_STAGES`): master uploaded → validated → analysed → profile
established → processed → engineering QC → **engineering approval** → intelligent
30-second audition → **artist approval** → assets verified → .vynl packaged → release
authorized → scheduled/published. Every stage supports failed, rejected, paused, retry
and revision states.

- Engineering approval (technical/sonic standards) and artist approval (the artist
  authorises their presentation) are separate records. **Neither substitutes for the
  other.** Both bind to the same `presentationHash`; publication also needs a release
  authorization (`isClearedForPublication`).
- Processing completion never triggers publication.
- Engine updates never silently change approved recordings: re-processing creates a new
  Production; material changes invalidate approvals and trigger renewed review.
- The audition is chosen per recording from complete-song analysis (chorus, bridge,
  climax…), with identical boundaries, synchronised and loudness-matched.
- Each recording gets material-appropriate processing, never a universal preset;
  albums keep a coherent identity without erasing track character.
- Manual engineering approval first; automated policies later, with exceptions routed
  to humans.

### Events and analytics

Analytics derive from immutable, timestamped, server-written events (listening incl.
playback mode, commercial, collector/ownership, campaign, partner link, audit,
redemption) — never cumulative counters alone. Artists read only their own aggregate
rollups (`artistAnalytics`), with small cohorts suppressed. Never fictional figures.
VinylMode-vs-Original choice is observational, **never** presented as controlled
preference testing.

### First Press

- Eligibility (OR): qualifying primary purchase within 24 h of official release, or
  original purchaser among the first 100 distinct qualifying owners of the release.
- Awarded **once, server-side, inside the atomic purchase transaction**, from
  authoritative sale records (`releasePurchasers` assigns distinct-buyer sequences).
  Never from client timestamps, simulated purchases or transfers.
- Permanent: survives gifting and resale; resale never creates another mark or counts
  as a qualifying primary sale. Recorded in provenance and the audit trail.
- Rendered as a restrained editorial mark on the copy's **digital sleeve**, never on the
  artist's artwork. No gamified badges and no claims of future value. Not chart eligibility.
- Pre-orders, variants, promo copies, refunds and territories are open decisions
  (ARCHITECTURE.md §9); `policyVersion` records the rules applied.

### Ownership-based artist connections

- No follow button, no follower counts. `artistConnections` is a server-maintained
  projection of the copies ledger (the ledger stays the source of truth): one per fan
  and artist, ending when the last qualifying copy leaves and restored on reacquisition.
- Buying a record turns on in-app updates from that artist. Fans turn an artist off on
  that **artist's page** (never toggles on the Collection), and have a global setting.
  Mutes persist without ownership and always win. Push and email require explicit,
  recorded consent (asked once, at the first purchase); never auto-enrol.
- One notification per fan per announcement (doc id = announcement id).
- Fan surfaces: **Artists in Your Collection** (not a following list) and
  **From Your Artists** (not a social newsfeed).
- Artists see aggregates only, never fan contact details or individual preferences.

## 4. Technology stack

React 19, Vite, TypeScript (strict), React Router 7, Firebase JS SDK (loaded lazily
only when configured), Firebase Hosting, Vitest + Testing Library,
`@firebase/rules-unit-testing` + `firebase-tools` emulators, Playwright (smoke
script). Fonts self-hosted via @fontsource.

## 5. Design system

The Fan app is a premium wooden-shelf record collection — an exceptional
independent record store, not a SaaS dashboard or a streaming-app clone.

| Token | Value |
|---|---|
| Background | `--vm-bg` #171310 deep warm charcoal (never blue-black, never pure black) |
| Text | `--vm-text` #F2EDE4 warm cream; `--vm-text-muted` warm gray |
| Accent | `--vm-accent` #C9973F, the **only** accent colour |
| Wood | walnut `--vm-walnut*` with SVG-noise grain `--vm-wood-grain` / `--vm-wood-figure` |
| Display type | Fraunces (variable, optical size): headings, empty-state lines |
| UI type | Inter (variable): navigation, body, controls |

All tokens live in `src/styles/tokens.css`. Light and dark follow the system setting
(`prefers-color-scheme`); both are designed (light: warm paper and oak, accent #A8772A).
Rules: no neon, no decorative gradients, no cartoon illustration, no gamified reward
graphics, no clutter. **Translucent "liquid glass"** (`--vm-glass*`) is allowed **only**
for floating chrome: the Fan tab bar and the mini-player — never for content surfaces.
Every Fan section inherits the shelf language: wood, spines, sleeves, discs. Spine width
follows format (7" < 10" < 12"). Artist and Engineer share the brand via
`ConsoleLayout` but prioritise clarity.

**Build 02 Fan direction (founder brief, 2026-12-10):** one responsive app (no separate
desktop build). A floating, swipeable bottom tab bar on every screen size, ordered
Now Playing · Collection · Marketplace · Profile; horizontal swipes move between
sections. Tapping a record plays it almost immediately; "look inside" opens the 3D
record object. Now Playing is the record itself — **no turntable graphic**. Artist
pages carry artist-managed socials (Instagram, TikTok, YouTube, website) and **never
streaming-service links** (`validateSocialLink`). Lyrics are artist-provided only.

**Build 02 visual pass (founder brief, 2026-12-10):** the vinyl is an object you handle,
not a picture you tap. Swipe is the primary gesture: turn the record to scrub (it spins
on when let go), flick it for next/previous, up for lyrics/sides/Up Next, down to stop;
draw a record out of its sleeve to play it, swipe it up to look inside. Simplicity
rules: one primary action per screen; the record takes most of Now Playing; no
duplicate info, extra panels or decoration; generous spacing; Fraunces for
record/artist names, Inter for everything else.

Empty-state copy is approved verbatim in `src/app/copy.ts`. **Never** seed mock
releases, fake artists, placeholder covers, fictional analytics, engineering approvals,
First Press records, collectors or notifications into the product.

**VinylMode 3.0 private demonstration (founder-approved, 2026-12-05):** `src/showcase/`
(`npm run showcase`) runs the Artist → Engineering → Fan journey with real audio,
artwork and artist metadata **loaded at run time from the founders' Macs** (IndexedDB).
Artists start by uploading a master (3.0.1); VinylMode reads embedded metadata and
builds the artist record itself. Artists are never asked for JSON, manifests or
folders; the artist pack is an optional Engineering import/export utility. Artist assets, confidential artist information, engine credentials
and processing configuration are never committed; the repository holds only code and
placeholder-free contracts. Brand 3.0: contemporary ink-and-paper with **Ruby Red**
(`--v3-ruby` #9B111E) as the corporate signature and the artist-audition reference
disc, and authentic artist-approved edition colours in the Fan experience. Shared,
reusable pieces: `src/components/Disc.tsx` (7/10/12-inch, 33⅓/45/78 RPM, PRYSM and
other materials; rotation is visual, audio always at true pitch and tempo),
`src/models/edition.ts`, `src/models/engine.ts` (VinylCode gateway contract,
`docs/ENGINE_INTERFACE.md`) and `src/models/catalogIntelligence.ts`. Only
`src/main.tsx` may import the showcase, behind `VITE_SHOWCASE === 'true'`; its
Engineering environment is compiled in only with DEV + the engineer flag; the
production bundle check rejects it. Never deploy it. See `docs/SHOWCASE.md`.

**Interactive prototype (founder-approved exception):** `src/demo/` holds a fully
populated demonstration with fictional artists, generated artwork and generated
music (oscillators only, no audio files, no vinyl processing). It is compiled in only
when `VITE_DEMO=true` (`npm run demo`, `npm run build:demo`), persists only to
browser localStorage, never touches Firebase, and is excluded from production builds
(enforced by `scripts/check-bundle.mjs` and `src/test/guardrails.test.ts`). The
Engineer demo additionally requires the local engineer flag. Nothing outside
`src/demo/` may import from it except `src/main.tsx`. See `docs/DEMO.md`.

## 6. Security requirements

- Permission categories: fan, artist, engineer, admin. Authority comes **only** from
  custom claims set server-side (`artist`, `artistIds`, `engineeringRole`, `admin`).
  Nobody can elevate themselves; `users.role` is display-only and locked to `fan`.
- Server-authoritative (no client writes): approvals, release authorizations,
  productions, ownership/copies, First Press, connections, sales, entitlements,
  events, analytics.
- Engineering data (QC, reviews, jobs, profiles, assets, audit) is never readable by
  artists or fans. Raw events are never readable by artists or fans.
- Original masters: never client-readable (anyone, including engineers, who use
  server-issued signed URLs), never overwritten. Renders via signed URLs only.
- **Engineer environment:** compiled in only when `DEV && VITE_ENABLE_ENGINEER_PREVIEW`
  — `npm run build` fails if Engineer code reaches the production bundle. Hidden links
  and client guards are UX, never security.
- Simulated/test transactions never create genuine ownership, First Press or reportable
  sales (`reportable: false`, `environment: 'development'`).
- Fan privacy: no PII or individual preferences to artists without authorisation.
- Never commit secrets (.env*, service-account JSON, keys). Never print secrets.
- Use emulators (`demo-vinylmode`) or the approved dev project. Never touch production
  data. No deployment, permission changes or billable services without explicit approval.
- **Previews:** only `npm run preview:deploy` (Firebase Hosting preview channel, never
  `live`, hosting files only, Engineer excluded, `noindex`). Never run `firebase deploy`.
  Never add automated deployment workflows or Firebase's GitHub integration. Preview
  URLs are link-public: no real artist data in previews until they are sign-in gated.

## 7. Industry metadata

Preserve ISRC per recording, UPC/EAN per release or eligible edition, release dates,
territories and street dates, engine version, edition size, serial numbers, ownership
history, artist authorisation. Keep purchases, pre-orders, promotional assignments,
gifts, secondary transfers, listening events and reporting eligibility distinct.
**Never claim chart eligibility**, including for First Press. No audio download/export.

## 8. Development conventions

- TypeScript strict; no `any` without a comment explaining why.
- One component per file with a colocated CSS file; class prefix `vm-`.
- Collection names from `COLLECTIONS`, never string literals.
- Reuse existing entities before adding collections; document mappings in ARCHITECTURE.md.
- Accessibility: semantic landmarks, visible amber focus, labelled navs,
  `prefers-reduced-motion`, tap targets ≥ 44px.
- Mobile-first CSS; breakpoints 860px (Fan) and 900px (Artist/Engineer).

## 9. Testing requirements

Before declaring any step done, run and report actual results:

```bash
npm run typecheck
npm test                 # Vitest: routes, copy, permissions, publication gate, engineer gating, guardrails
npm run test:rules       # Firestore + Storage rules against local emulators (needs Java)
npm run build            # includes the Engineer bundle-exclusion check
npm run dev              # then: npm run smoke
npm run dev:engineer     # then: ENGINEER=1 node scripts/smoke.mjs http://localhost:5173
npm run build:demo       # interactive prototype; bundle check excludes Engineer code
npm run showcase         # VinylMode 3.0 private demonstration (local only)
```

Every rules change needs a rules test. Never skip, disable or weaken a test to get green.

## 10. Git workflow

- Work on the assigned feature branch; never push to `main` without approval.
- Commit only after the step's checks pass. Small, descriptive commits.
- Never push, deploy or open a PR unless explicitly asked.
- Never commit secrets, audio files, engine code, `dist/` or emulator logs.

## 11. Phased roadmap

One build at a time; each is reviewed and approved before the next. **Do not skip ahead.**

| Build | Scope |
|---|---|
| 01 | Foundation, shell, design system, three-environment architecture, models, rules (done) |
| 01.5 | Visual review, screenshots, preview-channel tooling, continuity docs (done) |
| 3.0 / 3.0.1 | Private demonstration: rebrand, Ruby Red audition, PRYSM Edition Studio, engine gateway contract, one-recording Artist→Fan journey with real local audio (founder-approved). Does not include full albums, payments or external integrations |
| **02 iteration** | Founder brief 2026-12-10, steps 1–3, in the prototype + shared Fan nav: bookshelf and one-tap play, Now Playing with sides/lyrics/Up Next, swipe nav, Marketplace bins, artist socials and updates, listening history ← *awaiting founder review*. Not: Discogs, Spotify, Capacitor, widgets, collection value |
| 02A | Artist backend: onboarding, metadata, release creation, release timestamps and edition metadata, master ingestion, Core integration |
| 02B | Engineering Production Control Center: queue, QC, engineering review/approval, claim-based Engineer access |
| 02C | Artist Intelligence & Analytics: event tracking and real-activity rollups (incl. early-collector, ownership-audience and notification metrics) |
| 03 | Collection: shelves, First Press presentation and filter, Artists in Your Collection |
| 04 | Marketplace & discovery |
| 05 | Release detail: First Press information, copy provenance |
| 06 | VinylMode Player |
| 07 | Profile & Settings: communication preferences, per-artist mutes |
| 08 | Purchase flow: authoritative First Press qualification, connection changes |
| 09 | Collector recaps & share cards (incl. First Press) |
| 10 | Gifting & resale: First Press preserved, connection eligibility updated |
| 11 | Listening rooms |
| 12 | Commerce & release campaigns: payments, payouts, Luminate hooks, notification delivery, announcements, pre-orders |
| 13 | Embeddable widget & Shopify |
