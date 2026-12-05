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

/** /users/{uid}/listeningEvents/{eventId} — written by the playback service. */
export interface ListeningEvent {
  userId: Id;
  releaseId: Id;
  copyId: Id;
  recordingId: Id;
  source: 'vinylmode' | 'original';
  startedAt: TimestampLike;
  durationListenedSec: number;
  /** Client platform for analytics. */
  platform?: 'web' | 'ios' | 'android';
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
