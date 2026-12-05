import type { Id, Money, TerritoryCode, TimestampLike } from './common';

/**
 * EVENT ARCHITECTURE (Build 02C+)
 *
 * Analytics are derived from immutable, timestamped events — never from cumulative
 * counters alone — so any period can be reported. Events are written ONLY by
 * trusted server code (clients call authenticated endpoints; the server validates
 * and records). Raw events are never readable by artists or fans.
 *
 * Event families (one collection each):
 *   listeningSessions / listeningEvents   — listening, incl. playback-mode events
 *   commercialEvents                      — money movement
 *   collectorEvents                       — ownership / collecting
 *   campaignEvents                        — release campaigns
 *   partnerLinkEvents                     — authorised private promotional links
 *   auditEvents (production.ts)           — production & admin activity
 *   redemptions (ownership.ts)            — reporting / redemption
 *
 * Every event carries `environment` so development and test activity can never
 * be counted in production analytics or industry reporting.
 */

export interface EventBase {
  occurredAt: TimestampLike;
  /** Server receipt time. */
  recordedAt: TimestampLike;
  environment: 'production' | 'development';
  schemaVersion: number;
  /** Denormalised for artist-scoped aggregation. */
  artistId?: Id;
  releaseId?: Id;
  recordingId?: Id;
  territory?: TerritoryCode;
  platform?: 'web' | 'ios' | 'android' | 'widget';
}

// ---------------------------------------------------------------- listening

export type PlaybackMode = 'vinylmode' | 'original';

/** /listeningSessions/{sessionId} — one continuous listening session. */
export interface ListeningSession {
  userId: Id;
  /** Owned copy, or partner link for promotional sessions. */
  copyId?: Id;
  partnerLinkId?: Id;
  listeningRoomId?: Id;
  releaseId: Id;
  artistId: Id;
  startedAt: TimestampLike;
  endedAt?: TimestampLike;
  environment: 'production' | 'development';
}

/**
 * /listeningEvents/{eventId}
 * Covers "ListeningEvents" and "PlaybackModeEvents" (type `mode_change`), so mode
 * time can be computed from one ordered stream per session.
 *
 * Mode selection data is OBSERVATIONAL behaviour, not controlled preference testing,
 * and must never be presented as scientific evidence of preference.
 */
export interface ListeningEvent extends EventBase {
  sessionId: Id;
  userId: Id;
  copyId?: Id;
  type: 'track_start' | 'progress' | 'track_complete' | 'track_skip' | 'pause' | 'resume' | 'mode_change';
  mode: PlaybackMode;
  /** For mode_change: the previous mode. */
  previousMode?: PlaybackMode;
  positionSec: number;
  /** Listened seconds since the previous event in this session. */
  listenedSec?: number;
}

// ---------------------------------------------------------------- commerce

/**
 * /commercialEvents/{eventId}
 * Money movement. `sales` (ownership.ts) remain the authoritative transaction
 * records; these events capture each financial step for period reporting.
 */
export interface CommercialEvent extends EventBase {
  type:
    | 'primary_sale'
    | 'pre_order_paid'
    | 'pre_order_fulfilled'
    | 'secondary_sale'
    | 'resale_royalty'
    | 'refund'
    | 'payout_pending'
    | 'payout_completed';
  saleId?: Id;
  variantId?: Id;
  channel?: 'direct' | 'pre_order' | 'resale' | 'widget' | 'shopify' | 'gift';
  campaignId?: Id;
  gross?: Money;
  platformFee?: Money;
  processingFee?: Money;
  royalty?: Money;
  artistNet?: Money;
  /** False for every simulated or test transaction. */
  reportable: boolean;
}

// ---------------------------------------------------------------- collecting

/** /collectorEvents/{eventId} — ownership and collecting behaviour. */
export interface CollectorEvent extends EventBase {
  type:
    | 'copy_acquired'
    | 'first_press_awarded'
    | 'copy_transferred'
    | 'gift_sent'
    | 'gift_redeemed'
    | 'resale_listed'
    | 'resale_delisted'
    | 'wishlist_added'
    | 'wishlist_removed'
    | 'artist_connection_started'
    | 'artist_connection_ended'
    | 'artist_muted'
    | 'artist_unmuted'
    | 'notification_delivered'
    | 'notification_opened';
  /** Pseudonymous id; resolved to identity only with fan consent. */
  userId: Id;
  copyId?: Id;
  variantId?: Id;
  serialNumber?: number;
  /** True when the copy involved carries First Press (for First Press resale reporting). */
  firstPress?: boolean;
  announcementId?: Id;
}

// ---------------------------------------------------------------- campaigns

/** /campaigns/{campaignId} — a release campaign (pre-order window, street date, promo). */
export interface Campaign {
  artistId: Id;
  releaseId: Id;
  name: string;
  preOrderOpensAt?: TimestampLike;
  streetDate?: TimestampLike;
  createdAt: TimestampLike;
}

/** /campaignEvents/{eventId} */
export interface CampaignEvent extends EventBase {
  campaignId: Id;
  type: 'promo_link_click' | 'pre_save' | 'pre_order' | 'release_day_fulfilment' | 'first_authenticated_play' | 'redemption_reported';
  userId?: Id;
  /** External DSP for pre-save integrations, where available. */
  externalService?: string;
}

// ---------------------------------------------------------------- partner links

/** /partnerLinks/{linkId} — an authorised private listening link. */
export interface PartnerLink {
  artistId: Id;
  releaseId: Id;
  recipientType: 'label' | 'publisher' | 'press' | 'music_supervisor' | 'radio' | 'collaborator' | 'promo_partner';
  recipientLabel: string;
  createdBy: Id;
  createdAt: TimestampLike;
  expiresAt?: TimestampLike;
  revokedAt?: TimestampLike;
  maxSessions?: number;
}

/** /partnerLinkEvents/{eventId} */
export interface PartnerLinkEvent extends EventBase {
  partnerLinkId: Id;
  type: 'opened' | 'session_started' | 'session_ended' | 'expired' | 'revoked';
  sessionId?: Id;
  listenedSec?: number;
}

// ---------------------------------------------------------------- artist analytics

/**
 * /artistAnalytics/{artistId}/periods/{periodKey}
 * Server-computed rollups derived from the events above — the ONLY analytics an
 * artist can read. Aggregates only; no fan PII. Small cohorts are suppressed
 * (minimum cohort size) to prevent re-identification.
 */
export interface ArtistAnalyticsPeriod {
  artistId: Id;
  /** e.g. "2027-W27", "2027-07", "2027-07-14". */
  periodKey: string;
  granularity: 'day' | 'week' | 'month';
  computedAt: TimestampLike;
  /** Source event watermark — rollups are reproducible from events. */
  computedThrough: TimestampLike;
  sales: {
    recordsSold: number;
    gross: Money;
    platformFees: Money;
    processingFees: Money;
    refunds: Money;
    royalties: Money;
    artistNet: Money;
    preOrdersPaid: number;
    secondarySales: number;
  };
  listening: {
    plays: number;
    uniqueListeners: number;
    listenedSec: number;
    completionRate: number;
    vinylModeSec: number;
    originalSec: number;
  };
  collectors: {
    activeCollectors: number;
    /** Fans owning ≥1 record by the artist at period end. */
    owningFans: number;
    newCollectors: number;
    returningCollectors: number;
    repeatCollectors: number;
    wishlistAdds: number;
  };
  firstPress: {
    issued: number;
    first24HourSales: number;
    secondarySales: number;
    /** Price history is reported as observed sales only — never as a value forecast. */
    secondaryGross: Money;
  };
  notifications: {
    /** Eligible (owning, not muted) audience at period end. */
    eligibleAudience: number;
    delivered: number;
    opened: number;
    /** Purchases attributed to a notification within the attribution window. */
    attributedPurchases: number;
  };
  /** Per-release and per-recording breakdowns, keyed by id. */
  byRelease?: Record<Id, { recordsSold: number; plays: number; artistNet: Money; firstPressIssued: number }>;
  byTerritory?: Record<string, { recordsSold: number; plays: number }>;
}

/** Minimum distinct users before a breakdown is shown to an artist. */
export const ANALYTICS_MIN_COHORT = 5;
