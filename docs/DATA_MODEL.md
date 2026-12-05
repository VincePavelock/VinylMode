# VinylMode — Shared data model & proposed Firestore structure

Status: **proposed** (Build 01). TypeScript types exist in `src/models/`; no
documents have been created and no data is seeded. Firestore collections come into
existence when real data is first written (Build 02 onward).

Conventions: document ids are Firestore auto-ids unless noted; money is integer
minor units + ISO currency (`Money`); timestamps are Firestore `Timestamp`;
collection names come from `COLLECTIONS` in `src/models/collections.ts`.

**Write authority** column: *client* = signed-in user may write (subject to rules);
*server* = only trusted backend (Admin SDK / Cloud Run); *admin* = admin tooling.

## Identity

| Path | Type | Key fields | Write authority |
|---|---|---|---|
| `users/{uid}` | `User` | displayName, email, role (display only, `fan` on create), avatarUrl, preferences | client (own doc; cannot change `role`) |
| `artistProfiles/{artistId}` | `ArtistProfile` | name, slug, bio, ownerUids, verified | admin creates; artist edits non-protected fields |
| Auth custom claims | `AuthClaims` | `artist`, `admin`, `artistIds[]` | server only — **the source of role authority** |

## Catalogue

| Path | Type | Key fields | Write authority |
|---|---|---|---|
| `recordings/{recordingId}` | `Recording` | artistId, title, **isrc**, durationSec, originalMasterId, credits, lyrics | server (Build 02 decides artist draft edits) |
| `releases/{releaseId}` | `Release` | title, artist, artistId, format (`single`/`ep`/`album`), trackCount, tracks[] (`ReleaseTrack`: position, recordingId, title, durationSec, isrc, originalAssetId, vinylModeAssetId), cover URLs, linerNotes, credits, price, status, **engineVersion**, **upc**, territories[] (territories, releaseDate, streetDate, preOrderOpensAt), artistApprovalId, publishedAt | server |
| `variants/{variantId}` | `ReleaseVariant` | releaseId, name, colorway, sleeveArtUrl, **editionSize**, price, upc (if separately reportable) | server |

Release status lifecycle: `draft → processing → awaiting_approval → approved →
scheduled → published` (or `withdrawn`).

## Production pipeline (private; never public)

| Path | Type | Key fields | Write authority |
|---|---|---|---|
| `originalMasters/{masterId}` | `OriginalMaster` | artistId, recordingId, storagePath (`masters/…`), fileName, contentType, sizeBytes, sha256, validation | server |
| `audioAssets/{assetId}` | `AudioAsset` | artistId, recordingId, kind (`original`/`vinylmode`/`audition_*`), **state** (processing state), **engineVersion**, storagePath, integratedLufs, auditionWindow | server |
| `processingJobs/{jobId}` | `ProcessingJob` | artistId, releaseId, recordingId, originalMasterId, engineVersion, status, stage, adaptiveProfileId, outputAssetIds | server |
| `engineVersions/{version}` | `EngineVersionRecord` | version, status (`experimental`/`current`/`deprecated`) | admin/server |
| `adaptiveProfiles/{profileId}` | `AdaptiveProfileRef` | artistId, recordingId, engineVersion, **opaque** serviceProfileHandle, releaseCoherenceGroup | server — stores a handle only, never parameters |
| `artistApprovals/{approvalId}` | `ArtistApproval` | artistId, releaseId, approvedBy, engineVersion, approvedAssetIds, decision, decidedAt | server (after an authenticated approval call) |

## Ownership & commerce (server-authoritative)

| Path | Type | Key fields | Write authority |
|---|---|---|---|
| `copies/{copyId}` | `NumberedCopy` | releaseId, variantId, **serialNumber**, ownerId, **provenance[]** (ownerId, acquiredAt, transferType, saleId), playCount, wearLevel, sealed | server |
| `entitlements/{id}` | `PlaybackEntitlement` | userId, releaseId, copyId, status, playableFrom | server |
| `preOrders/{id}` | `PreOrder` | userId, releaseId, variantId, saleId, status, streetDate | server |
| `sales/{saleId}` | `Sale` | buyerId, artistId, releaseId, variantId, copyId, upc, isrcs, territory, gross, breakdown, channel, **reportable**, **environment** | server |
| `redemptions/{id}` | `RedemptionEvent` | saleId, copyId, userId, playedAt, streetDate | server |
| `users/{uid}/wishlistItems/{id}` | `WishlistItem` | releaseId, createdAt | client (own) |
| `users/{uid}/listeningEvents/{id}` | `ListeningEvent` | releaseId, copyId, recordingId, source, startedAt, durationListenedSec | server |

Uniqueness of `(variantId, serialNumber)` must be enforced server-side (transaction
or deterministic copy id such as `{variantId}_{serial}`) — Build 02/08 decision.

## Storage layout

| Path | Access |
|---|---|
| `masters/{artistId}/{releaseId}/{file}` | Upload by owning artist only; **no client read, ever** |
| `renders/**` | No client access; delivered via server-issued signed URLs |
| `artwork/{releaseId}/{file}` | Public read; server writes |
| `avatars/{uid}/{file}` | Public read; owner writes images < 5 MB |

## Differences from the Dec 4 build spec (for approval)

The Dec 4 spec lists five collections. This model keeps their fields and extends
them for the Build 01 requirements. Changes to confirm:

1. **Price** — `priceCents: number` → `price: { amountMinor, currency }` to support
   territories and currencies. Trivial to revert if a single currency is preferred.
2. **Wishlist** — top-level `wishlistItems` (with `userId`) → `users/{uid}/wishlistItems`
   so privacy is enforced by path. Equivalent fields.
3. **Tracks** — release `tracks[]` now reference `recordingId` and audio *asset ids*
   (resolved to signed URLs at play time) instead of storing `cleanAudioUrl` /
   `vinylAudioUrl` directly, keeping renders private. ISRC lives on the recording
   and is denormalised onto the track.
4. **Roles** — `users.role` remains, but authority moves to Auth custom claims.
5. **Status** — `draft | processing | published` extended with
   `awaiting_approval | approved | scheduled | withdrawn` to model artist approval
   and scheduled publication.
