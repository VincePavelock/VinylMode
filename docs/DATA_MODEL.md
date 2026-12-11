# VinylMode — Shared data model & Firestore structure

Status: **foundation**. TypeScript types live in `src/models/`; security rules in
`firestore.rules` / `storage.rules` (emulator-tested). No documents have been created and
nothing is seeded. Collections come into existence when real data is first written.

Conventions: Firestore auto-ids unless noted. Money is integer minor units plus ISO
currency (`Money`). Timestamps are Firestore `Timestamp`. Collection names come from
`COLLECTIONS` in `src/models/collections.ts`. Architecture, the permission matrix and
open decisions are in `docs/ARCHITECTURE.md`.

**Writes:** *client* = the signed-in user, within the rules; *server* = trusted backend
(Admin SDK / Cloud Run) only. Unless stated, every collection below is server-written.

## Identity

| Path | Type | Key fields | Read |
|---|---|---|---|
| `users/{uid}` | `User` | displayName, email, role (display only; `fan` on create), preferences | self (client-writable, role locked) |
| `artistProfiles/{artistId}` | `ArtistProfile` | name, slug, ownerUids, verified, optional `socials` (instagram / tiktok / youtube / website; https, no streaming hosts — `validateSocialLink`) | public |
| `staff/{uid}` | `StaffMember` | engineeringRole, active, grantedBy/At, revokedAt | self, admin |
| Auth custom claims | `AuthClaims` | `artist`, `artistIds`, `engineeringRole`, `admin` | **the only role authority** |

## Catalogue

| Path | Type | Key fields | Read |
|---|---|---|---|
| `recordings/{id}` | `Recording` | artistId, title, **isrc**, originalMasterId | artist, engineer |
| `releases/{id}` | `Release` | title, artist, artistId, format, tracks[] (recordingId, **productionId**, isrc, asset ids), price, status, **engineVersion**, **upc**, territories[] (releaseDate, streetDate, preOrderOpensAt), releaseAuthorizationId | public if published; artist, engineer |
| `variants/{id}` | `ReleaseVariant` | releaseId, colorway, **editionSize**, price, upc | public |

## Production (Addendum 001)

| Path | Type | Purpose | Read |
|---|---|---|---|
| `originalMasters/{id}` | `OriginalMaster` | Immutable upload record: storagePath, sha256, `inspection` (sample rate, bit depth, channels, duration, integrity, LUFS, true peak, DR, clipping, fingerprint, eligibility) | artist, engineer |
| `productions/{id}` | `Production` | Provenance anchor and artist-safe summary: stage (13), status, engineVersion, sourceFingerprint, presentationHash, approval ids, package, lineage | artist, engineer |
| `processingJobs/{id}` | `ProcessingJob` | `type`: ingestion / analysis / processing / audition / render / packaging; attempts, diagnostics | engineer |
| `processingProfiles/{id}` | `ProcessingProfile` | Opaque Core-service handle and coherence group; **no parameters** | engineer |
| `engineVersions/{version}` | `EngineVersionRecord` | experimental / current / deprecated | engineer |
| `qcReports/{id}` | `QualityControlReport` | automated or engineer findings, exception flag | engineer |
| `engineeringReviews/{id}` | `EngineeringReview` | Decision (approved / rejected / reprocess / exception / cleared_for_audition), notes, presentationHash, invalidation | engineer |
| `artistApprovals/{id}` | `ArtistApproval` | Artist's decision bound to productionId + presentationHash; audition assets heard | artist, engineer |
| `productionAssets/{id}` | `ProductionAsset` | renders, audition pair (loudness-matched, identical window), streaming files, `vynl_package` | engineer |
| `releaseAuthorizations/{id}` | `ReleaseAuthorization` | authorized / suspended / withdrawn | artist, engineer |
| `auditEvents/{id}` | `AuditEvent` | Append-only technical and admin history | engineer |

## Ownership & commerce

| Path | Type | Key fields | Read |
|---|---|---|---|
| `copies/{id}` | `NumberedCopy` | releaseId, variantId, **serialNumber**, ownerId, **provenance[]**, playCount, wearLevel, sealed, **firstPress?** | owner, admin |
| `releasePurchasers/{releaseId}_{uid}` | `ReleasePurchaser` | Distinct-buyer **sequence** per release (First Press basis), firstSaleId | admin |
| `entitlements/{id}` | `PlaybackEntitlement` | userId, copyId, status, playableFrom | owner, admin |
| `preOrders/{id}` | `PreOrder` | userId, variantId, saleId, status, streetDate | owner, admin |
| `sales/{id}` | `Sale` | buyer, artist, variant, upc, isrcs, territory, gross, breakdown, channel, **reportable**, **environment** | buyer, artist, admin |
| `redemptions/{id}` | `RedemptionEvent` | first authenticated play on/after street date | admin |
| `users/{uid}/wishlistItems/{id}` | `WishlistItem` | releaseId | self (client) |

`NumberedCopy.firstPress` (`FirstPressMark`): status, qualifiedAt, reasons
(`first_24_hours` / `first_100_owners`), qualifyingSaleId, originalAcquiredAt, releaseId,
originalPurchaserSequence, policyVersion, provenanceIndex. The awarding provenance entry
carries `firstPressAwarded: true`.

## Ownership-based artist connections (Addendum 002)

| Path | Type | Purpose | Read / write |
|---|---|---|---|
| `artistConnections/{uid}_{artistId}` | `ArtistConnection` | One consolidated, ledger-derived connection: recordsOwned, eligible | fan reads own; server writes |
| `users/{uid}/artistMutes/{artistId}` | `ArtistMute` | Per-artist mute; persists without ownership | fan read/write own |
| `users/{uid}/settings/communication` | `CommunicationPreferences` | Global switch; push/email require `consentedAt` (rule-enforced) | fan read/write own |
| `releaseAnnouncements/{id}` | `ReleaseAnnouncement` | new_release / new_edition / upcoming / pre_order / premiere | signed-in read; server writes |
| `users/{uid}/notifications/{announcementId}` | `Notification` | "From Your Artists"; id = announcement id (dedupe); per-channel deliveries | fan reads, may set `readAt` only |

## Events & analytics (Addendum 001)

All server-written; raw events are admin-only.

| Path | Type | Notes |
|---|---|---|
| `listeningSessions/{id}` | `ListeningSession` | copy, partner link or listening room |
| `listeningEvents/{id}` | `ListeningEvent` | start / progress / complete / skip / pause / resume / **mode_change** |
| `commercialEvents/{id}` | `CommercialEvent` | primary/secondary sale, pre-order, royalty, refund, payout; fee breakdown; `reportable` |
| `collectorEvents/{id}` | `CollectorEvent` | acquisition, **first_press_awarded**, transfer, gift, resale, wishlist, **artist connection / mute / notification** |
| `campaigns/{id}`, `campaignEvents/{id}` | `Campaign`, `CampaignEvent` | pre-orders, street date, first play, promo links, pre-saves |
| `partnerLinks/{id}`, `partnerLinkEvents/{id}` | `PartnerLink`, `PartnerLinkEvent` | label/press/supervisor/radio links, expiry, sessions |
| `artistAnalytics/{artistId}/periods/{key}` | `ArtistAnalyticsPeriod` | **The only analytics artists read.** Aggregates: sales, listening, collectors, First Press, notification audience/engagement |

## Storage layout

| Path | Access |
|---|---|
| `masters/{artistId}/{releaseId}/{file}` | Owning artist may create once (audio only, ≤ 2 GB). **No client read or overwrite, ever** |
| `renders/**` | No client access; signed URLs issued by server |
| `engineering/**` | No client access |
| `artwork/{releaseId}/{file}` | Public read; server writes |
| `avatars/{uid}/{file}` | Public read; owner writes images < 5 MB |

## Differences from the Dec 4 build spec (for approval, D2)

1. `priceCents` → `price: { amountMinor, currency }`.
2. Top-level `wishlistItems` → `users/{uid}/wishlistItems` (privacy by path).
3. Track `cleanAudioUrl` / `vinylAudioUrl` → asset ids resolved to signed URLs at play
   time, plus `productionId`. ISRC lives on the recording, denormalised onto tracks.
4. `users.role` stays for display; authority moves to custom claims.
5. `status` extended for approvals, scheduling and withdrawal.
