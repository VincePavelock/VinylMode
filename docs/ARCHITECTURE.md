# VinylMode — Platform architecture

Status as of 2026-12-05: Build 01 plus Architectural Addenda 001 and 002.
This document is the persistent architectural specification. `CLAUDE.md` holds the
working rules; `docs/DATA_MODEL.md` holds the collection-level schema.

## 1. Three environments, one platform

| Environment | Audience | Purpose | Route | Status |
|---|---|---|---|---|
| **VinylMode Fan** | Consumers | Discover, collect, play, purchase, gift, resell | `/`, `/marketplace`, `/player`, `/profile` | Shell built |
| **VinylMode Artist** | Authorised artists | Upload, audition, artist approval, releases, commerce, analytics | `/artist/*` | Shell built |
| **VinylMode Engineer** | Authorised VinylMode staff | Ingestion, processing oversight, QC, engineering approval, release authorization | `/engineer/*` | Foundation, **local preview only** |

All three share one Firebase project (Auth, Firestore, Storage), one data model
(`src/models`) and one set of security rules. They are not separate apps or
databases. The private **VinylMode Core** service (Cloud Run, separate private repo)
is the sole authority for audio analysis, processing and rendering.

### Engineer environment access (Build 01)

- Compiled into the app **only** when `import.meta.env.DEV` **and**
  `VITE_ENABLE_ENGINEER_PREVIEW=true` (`npm run dev:engineer`). Both are build-time
  constants, so production bundles contain no Engineer code;
  `scripts/check-bundle.mjs` fails `npm run build` if any appears.
- Inside the preview, `EngineerGate` admits users with an engineering claim, or the
  local preview. Everyone else sees a plain not-found page.
- The Engineer environment is never linked from Fan or Artist.
- **None of this is the security boundary.** Engineering data is protected by
  Firestore/Storage rules (tested) and server-side role checks.

## 2. Permission model

Authority comes only from Firebase Auth custom claims set by trusted server code.

| Claim | Meaning |
|---|---|
| *(any signed-in user)* | Fan |
| `artist: true`, `artistIds: [...]` | May act for the listed artist profiles |
| `engineeringRole: 'qc_reviewer' \| 'engineer' \| 'production_manager'` | Engineering staff (cumulative capabilities) |
| `admin: true` | Platform administrator |

Engineering capabilities (enforced server-side in Build 02B):

| Capability | qc_reviewer | engineer | production_manager | admin |
|---|:-:|:-:|:-:|:-:|
| View production queue, masters metadata, QC, analysis | ✓ | ✓ | ✓ | ✓ |
| Record notes, flag exceptions | ✓ | ✓ | ✓ | ✓ |
| Approve / reject / request reprocessing / clear for artist audition | | ✓ | ✓ | ✓ |
| Queue management, retries, release authorization, suspension/withdrawal | | | ✓ | ✓ |
| Engine version management, staff permissions | | | | ✓ |

Data access summary (from `firestore.rules`, covered by `tests/rules`):

| Data | Fan | Artist (own) | Engineer | Admin | Client writes |
|---|---|---|---|---|---|
| Published releases, variants, artist profiles | read | read | read | read | none (profiles: limited artist edits) |
| Draft releases, recordings, masters metadata, production summaries, artist approvals, release authorizations | — | read | read | read | none |
| Processing jobs/profiles, QC reports, engineering reviews, production assets, engine versions, audit log | — | — | read | read | none |
| Copies, entitlements, pre-orders | own | — | — | read | none |
| Sales | own purchases | own artist | — | read | none |
| Raw events (listening, commercial, collector, campaign, partner link) | — | — | — | read | none |
| Artist analytics (aggregates) | — | read | — | read | none |
| Artist connections | own | — | — | read | none |
| Wishlist, artist mutes, communication settings | own (read/write) | — | — | — | own only |
| Notifications | own (mark read) | — | — | — | `readAt` only |
| Original master files (Storage) | — | upload only, never read | — | — | create once, immutable |

## 3. Production workflow and the two approvals

A **Production** (`productions/{id}`) is one processing of one recording's original
master, with one engine version and one processing profile. It anchors provenance.

Stages (`PRODUCTION_STAGES`): 1 master uploaded → 2 validated → 3 analysed →
4 profile established → 5 processed → 6 QC → 7 **engineering approval** →
8 audition available → 9 **artist approval** → 10 assets verified → 11 .vynl
packaged → 12 release authorized → 13 scheduled/published.

Status (orthogonal to stage): `in_progress | failed | rejected | paused | retrying |
revision | superseded | withdrawn`.

Rules:

- **Engineering approval** (`engineeringReviews`, decision `approved`) and **artist
  approval** (`artistApprovals`, decision `approved`) are separate records; neither
  substitutes for the other. The artist audition exists only after engineering clearance.
- Both are bound to the same `presentationHash` (digest of render assets + engine
  version + profile). Publication also requires a `releaseAuthorizations` record.
  `isClearedForPublication()` encodes this and is unit-tested.
- Processing completion never publishes anything.
- An engine update never changes an approved Production. Re-processing creates a new
  Production (`supersedesProductionId`) with no approvals. Material changes set
  `invalidatedAt` on prior approvals and require renewed review.
- Original masters are immutable (Storage rules forbid overwrite; tested).
- Automated engineering approval (future) records `reviewerRole: 'automated_policy'`
  plus policy id/version; QC exceptions route to human review.

Provenance chain: original master (`sha256`, `sourceFingerprint`) → engine version →
processing profile (opaque handle) → processing jobs → QC reports → engineering review →
artist approval → production assets (incl. `vynl_package`) → release authorization →
release track (`productionId`).

## 4. Event and analytics architecture

Immutable, timestamped, server-written events, one collection per family:
`listeningSessions`, `listeningEvents` (incl. playback-mode changes), `commercialEvents`,
`collectorEvents`, `campaignEvents`, `partnerLinkEvents`, `auditEvents`, `redemptions`.
Every event carries `environment`; development activity is never counted.

Artists read only `artistAnalytics/{artistId}/periods/{period}` — server-computed
rollups reproducible from events, aggregates only, small cohorts suppressed
(`ANALYTICS_MIN_COHORT`). VinylMode vs Original mode data is observational, never
presented as controlled preference testing. No chart-eligibility claims.

## 5. First Press (Addendum 002)

Permanent collectible identity on an individual numbered copy (`NumberedCopy.firstPress`).

- **Eligibility (OR):** qualifying primary purchase within 24 h of official release, or
  original purchaser among the first 100 distinct qualifying owners of the release.
- **Authority:** awarded once, by the server, in the atomic purchase transaction, from
  sale records. `releasePurchasers/{releaseId}_{uid}` assigns each distinct buyer one
  sequence number atomically, so repeat purchases and transfers cannot take extra places.
- **Permanence:** survives gifting and resale; transfers never create or re-award it.
  Recorded in provenance (`provenanceIndex`, `firstPressAwarded`), in
  `collectorEvents` (`first_press_awarded`) and in `auditEvents`.
- **Presentation:** a restrained editorial mark on the copy's digital sleeve (never on
  the artist's artwork), in provenance, collector views, share cards, resale listings,
  and as a collection filter. No gamified badges, no value-appreciation claims.
- **Not** chart eligibility, and does not alter audio, profile or engine version.

## 6. Ownership-based artist connections (Addendum 002)

- No follow button and no follower counts. **Ownership is the connection.**
- `artistConnections/{uid}_{artistId}` is a server-maintained projection of the
  copies ledger: one consolidated record per fan/artist, `recordsOwned`, `eligible`.
  The ledger stays the source of truth; the projection can be rebuilt from it.
- Transferring the last qualifying copy sets `eligible: false`; reacquiring restores it.
- Preferences: global `users/{uid}/settings/communication` (in-app on by default;
  push and email off until explicit consent with timestamp — enforced in rules) and
  per-artist `users/{uid}/artistMutes/{artistId}`. Mutes persist without ownership
  and always win. Build 02 direction: a purchase turns in-app updates on; the per-artist
  off switch lives on the artist page (not the Collection); push/email consent is
  asked once at the first purchase, unticked by default.
- Artist socials: `ArtistProfile.socials` (Instagram, TikTok, YouTube, website),
  artist-editable, validated by `validateSocialLink` (https, host per kind, streaming
  services refused — VinylMode never links to streaming).
- Release events: `releaseAnnouncements/{id}` (server-written after release
  authorization). Delivery: `users/{uid}/notifications/{announcementId}`. The doc id
  is the announcement id, so a fan who owns several records gets exactly one.
- Fan experience (Build 03): **Artists in Your Collection** (derived from ownership,
  not a following list) and **From Your Artists** (notifications, not a social feed).
- Artists see only aggregates (eligible audience, engagement, conversion); never
  contact details, individual preferences or individual connections.

## 7. Revised roadmap

| Build | Scope |
|---|---|
| **01** | Foundation, shell, design system, three-environment architecture, data models, rules, First Press and connection models ← *awaiting review* |
| 02A | Artist backend: onboarding, metadata, release creation, release timestamps and edition metadata, master ingestion, Core-service integration |
| 02B | Engineering Production Control Center: queue, QC workflow, engineering review and approval, claim-based Engineer access |
| 02C | Artist Intelligence & Analytics: event tracking, rollups, early-collector, ownership-audience and notification-engagement metrics |
| 03 | Collection: shelves, First Press presentation and filter, Artists in Your Collection |
| 04 | Marketplace & discovery |
| 05 | Release detail: First Press information, permanent copy provenance |
| 06 | VinylMode Player |
| 07 | Profile & Settings (incl. communication preferences, per-artist mutes) |
| 08 | Purchase flow: authoritative First Press qualification, connection changes |
| 09 | Collector recaps & share cards (incl. First Press) |
| 10 | Gifting & resale: First Press preserved, connection eligibility updated |
| 11 | Listening rooms |
| 12 | Commerce & release campaigns: payments, payouts, Luminate hooks, notification delivery, announcements, pre-orders |
| 13 | Embeddable widget & Shopify |

## 8. Implications and conflicts with the earlier implementation

Resolved in this update:

1. `adaptiveProfiles` → `processingProfiles`, now per Production. `audioAssets` →
   `productionAssets` (adds `.vynl` package and verified state), engineering-only.
   No data existed, so this was a free rename.
2. Artist approval moved from release-level to **Production-level** and is bound to
   `presentationHash`. `Release.artistApprovalId` → `Release.releaseAuthorizationId`.
3. Ingestion is a `processingJobs` type (`ingestion`), not a separate collection.
   Master inspection results live on `originalMasters.inspection`.
4. "EngineeringApprovals" = `engineeringReviews` with decision `approved`, so there is one
   decision record, not two. "EngineeringUsers" = custom claim + `staff/{uid}` audit
   record. "EngineeringRoles" = the `EngineeringRole` type, not a collection.
5. "PlaybackModeEvents" = `listeningEvents` with `type: 'mode_change'` (one ordered
   stream per session lets mode time be computed exactly).
6. `users/{uid}/listeningEvents` → top-level `listeningEvents` (server-only), for
   artist-scoped aggregation.
7. Artists can **no longer** read processing jobs or assets (Build 01 allowed their
   own). They see `productions` summaries instead, because rules cannot hide fields.
8. The Engineer environment is compiled out of production builds entirely. Serving
   it to authenticated staff in production needs a deployment decision (below).
9. The Artist sidebar was generalised into `ConsoleLayout`, shared by Artist and Engineer.

## 8a. VinylMode 3.0 additions

- **Engine boundary:** `models/engine.ts` defines the VinylCode gateway contract (`docs/ENGINE_INTERFACE.md`): live (`HttpEngineConnection`) or manual transfer, both recorded as `EngineConnectivity`. The engine measures loudness and chooses the audition; the app only verifies hashes and plays files.
- **Presentation hash** = SHA-256 over master hash, render hash, engine version, profile handles and audition window; engineering and artist approvals and the release authorization bind to it (maps to `Production.presentationHash`).
- **Editions:** `DiscAppearance` (size, rpm, material) maps onto `ReleaseVariant` (to be added as `ReleaseVariant.disc` in 02A). `EditionOrigin` keeps authentic physical editions ahead of suggestions; suggestions never reach fans.
- **Catalog Intelligence:** `CatalogProvider` with declared authority; today only the artist-supplied local pack. Licensed sources can implement the same interface later.

## 9. Open decisions (owners: Devin / Vincent)

| # | Decision | Needed by |
|---|---|---|
| D1 | Engineer deployment: same app behind claims, or a separate internal Hosting site/domain (recommended: separate site, same project) | 02B |
| D2 | Data-model deviations from the Dec 4 spec: `price` as Money, wishlist under user, tracks reference asset ids (see DATA_MODEL.md) | 02A |
| D3 | Engineering role tiers above: confirm or adjust | 02B |
| D4 | First Press: do paid pre-orders count, and does their clock start at order or street date? | 08 |
| D5 | First Press: per release or per edition variant (separate 24 h / 100-owner pools?) | 02A / 08 |
| D6 | First Press: promotional copies and artist grants excluded? (proposed: excluded) | 08 |
| D7 | First Press: refunded purchase. Is the mark revoked, and does the sequence slot free up? (proposed: revoke, slot not reused) | 08 |
| D8 | First Press: per-territory release times. Whose 24 h window? | 08 |
| D9 | First Press: can one buyer's 2nd and 3rd copies within the window all qualify? (24 h rule: yes; 100-owner rule counts distinct owners) | 08 |
| D10 | Connections: do gifted or promotional copies create an artist connection? | 08 / 10 |
| D11 | Notifications: is `artistReleaseNotifications` in-app on by default? (proposed: yes, in-app only) | 07 |
| D12 | Notification-to-purchase attribution window | 02C |
| D13 | Analytics minimum cohort size (proposed 5) and fan-identity consent model | 02C |
