import type { Audit, Id, Money, TimestampLike } from './common';

/**
 * Ownership and commerce are SERVER-AUTHORITATIVE. Clients read these records;
 * only trusted backend code writes them. Simulated or test transactions must
 * never create genuine ownership records or reportable sales.
 */

export type TransferType = 'purchase' | 'pre_order' | 'artist_grant' | 'gift' | 'resale';

export interface ProvenanceEntry {
  ownerId: Id;
  acquiredAt: TimestampLike;
  transferType: TransferType;
  saleId?: Id;
  /** Set on the entry in which the copy earned First Press (its original acquisition). */
  firstPressAwarded?: boolean;
}

/**
 * FIRST PRESS — permanent collectible identity (Addendum 002).
 *
 * A numbered copy qualifies if EITHER:
 *   (a) it was acquired by a qualifying PRIMARY purchase within the first 24 hours
 *       of the official release, OR
 *   (b) its original purchaser is among the first 100 DISTINCT qualifying owners
 *       of the release.
 *
 * Determined once, by server code, inside the atomic purchase transaction, from
 * authoritative sale records — never from client timestamps. Never recomputed,
 * never removed by gifting or resale, never created by a transfer. Changes neither
 * audio, processing profile, engine version nor the artist's cover artwork: it is
 * rendered on the individual copy's digital sleeve. It is NOT chart eligibility.
 *
 * Open policy decisions (pre-orders, variants, promotional copies, refunds,
 * territories) are tracked in docs/ARCHITECTURE.md; `policyVersion` records the
 * policy under which each mark was awarded.
 */
export type FirstPressReason = 'first_24_hours' | 'first_100_owners';

export interface FirstPressMark {
  status: 'awarded';
  /** When the server awarded the mark (inside the purchase transaction). */
  qualifiedAt: TimestampLike;
  /** One or both criteria. */
  reasons: FirstPressReason[];
  /** The original qualifying primary sale. */
  qualifyingSaleId: Id;
  /** Original acquisition time, from the authoritative sale record. */
  originalAcquiredAt: TimestampLike;
  releaseId: Id;
  /** 1-based sequence of the original purchaser among distinct owners of the release. */
  originalPurchaserSequence: number;
  policyVersion: number;
  /** Index into `provenance` of the acquisition that earned the mark. */
  provenanceIndex: number;
}

/** Defaults pending policy approval. Changing them requires a new policyVersion. */
export const FIRST_PRESS_POLICY = { version: 1, windowHours: 24, firstDistinctOwners: 100 } as const;

/**
 * /releasePurchasers/{releaseId}_{uid} — server-only.
 * Assigns each DISTINCT buyer one purchaser sequence per release, atomically, so
 * repeat purchases, refunds-and-rebuys and transfers cannot consume extra
 * First Press places. Also the auditable basis for criterion (b).
 */
export interface ReleasePurchaser {
  releaseId: Id;
  userId: Id;
  sequence: number;
  firstSaleId: Id;
  firstPurchasedAt: TimestampLike;
}

/** /copies/{copyId} — one individually numbered digital copy. */
export interface NumberedCopy extends Audit {
  releaseId: Id;
  variantId: Id;
  /** 1-based serial within the variant edition. Unique per variant. */
  serialNumber: number;
  ownerId: Id;
  /** Full ownership history, oldest first. */
  provenance: ProvenanceEntry[];
  playCount: number;
  /** 0–100, presentation only. */
  wearLevel: number;
  sealed: boolean;
  /** Present only if the copy earned First Press. Immutable once set. */
  firstPress?: FirstPressMark;
}

/** /users/{uid}/wishlistItems/{itemId} — save-for-later. */
export interface WishlistItem {
  releaseId: Id;
  createdAt: TimestampLike;
}

/** /entitlements/{entitlementId} — server-issued right to play a release. */
export interface PlaybackEntitlement extends Audit {
  userId: Id;
  releaseId: Id;
  copyId: Id;
  status: 'active' | 'revoked';
  /** Not playable before street date (pre-orders). */
  playableFrom?: TimestampLike;
}

/** /preOrders/{preOrderId} */
export interface PreOrder extends Audit {
  userId: Id;
  releaseId: Id;
  variantId: Id;
  saleId: Id;
  status: 'pending' | 'fulfilled' | 'cancelled' | 'refunded';
  streetDate: TimestampLike;
}

/** /sales/{saleId} — immutable sale record. Payments arrive in a later phase. */
export interface Sale extends Audit {
  buyerId: Id;
  artistId: Id;
  releaseId: Id;
  variantId: Id;
  copyId?: Id;
  /** Identifiers preserved for future industry reporting. */
  upc?: string;
  isrcs?: string[];
  territory: string;
  gross: Money;
  /** Breakdown populated by the payments build. */
  breakdown?: {
    artistShare: Money;
    platformFee: Money;
    processingFees: Money;
  };
  channel: 'direct' | 'pre_order' | 'resale' | 'widget' | 'shopify';
  /** Must be false for every simulated/test transaction. */
  reportable: boolean;
  environment: 'production' | 'development';
}

/**
 * /redemptions/{redemptionId} — first authenticated play on/after street date.
 * Architecture only: VinylMode has NOT received confirmed approval for this
 * reporting/redemption model. Do not claim chart eligibility anywhere.
 */
export interface RedemptionEvent {
  saleId: Id;
  copyId: Id;
  userId: Id;
  playedAt: TimestampLike;
  streetDate: TimestampLike;
}

/**
 * OWNERSHIP-BASED ARTIST CONNECTIONS (Addendum 002).
 *
 * No follow button, no follower counts. Owning a qualifying record by an artist
 * IS the connection. The copies ledger is the source of truth; the connection
 * document is a server-maintained projection of it (rebuildable at any time).
 */

/**
 * /artistConnections/{uid}_{artistId} — one consolidated connection per fan and
 * artist, however many copies they own. Server-maintained; readable by the fan only.
 */
export interface ArtistConnection {
  userId: Id;
  artistId: Id;
  /** Qualifying copies currently owned (from the ledger). */
  recordsOwned: number;
  /** recordsOwned > 0. Becomes false when the last qualifying copy is transferred. */
  eligible: boolean;
  firstConnectedAt: TimestampLike;
  lastChangedAt: TimestampLike;
}

/** /users/{uid}/artistMutes/{artistId} — fan's per-artist mute. Persists even while
 *  the fan owns nothing by the artist, and always overrides notification sending. */
export interface ArtistMute {
  createdAt: TimestampLike;
}

/** /users/{uid}/settings/communication — global preferences and channel consent. */
export interface CommunicationPreferences {
  /** Master switch for artist release notifications (in-app). Default on. */
  artistReleaseNotifications: boolean;
  /** Optional channels — OFF until the fan explicitly opts in. */
  push: { enabled: boolean; consentedAt?: TimestampLike };
  email: { enabled: boolean; consentedAt?: TimestampLike };
  updatedAt: TimestampLike;
}

export type AnnouncementType =
  | 'new_release'          // prioritised first
  | 'new_edition'
  | 'upcoming_release'
  | 'pre_order_available'
  | 'premiere';

/** /releaseAnnouncements/{announcementId} — server-written when an authorized release goes live. */
export interface ReleaseAnnouncement {
  artistId: Id;
  releaseId: Id;
  type: AnnouncementType;
  /** The release authorization that permitted it. */
  releaseAuthorizationId?: Id;
  createdAt: TimestampLike;
}

/**
 * /users/{uid}/notifications/{announcementId} — "From Your Artists".
 * The document id IS the announcement id, so a fan who owns several records by
 * the artist still receives exactly one notification (deduplication by key).
 * Server-created; the fan may only mark it read.
 */
export interface Notification {
  type: AnnouncementType;
  artistId: Id;
  releaseId: Id;
  /** Why the fan received it — ownership, never a follow. */
  reason: 'owns_artist_record';
  createdAt: TimestampLike;
  readAt?: TimestampLike;
  /** Per-channel delivery records (push/email only where consented). */
  deliveries?: Partial<Record<'in_app' | 'push' | 'email', { status: 'sent' | 'failed' | 'suppressed'; at: TimestampLike }>>;
}
