/**
 * Shared primitives for VinylMode data models.
 *
 * Timestamps are typed as `Timestamp` from Firestore at the persistence layer;
 * models use the structural alias below so they stay portable to future native
 * clients and server code (Admin SDK uses a compatible Timestamp).
 */
export interface TimestampLike {
  seconds: number;
  nanoseconds: number;
}

/** Firestore document id. */
export type Id = string;

/** ISO 3166-1 alpha-2 country code, or "WW" for worldwide. */
export type TerritoryCode = string;

/** Integer amount in the smallest currency unit (e.g. cents). Never floats. */
export interface Money {
  amountMinor: number;
  /** ISO 4217 currency code, e.g. "USD". */
  currency: string;
}

/** International Standard Recording Code — one per recording. e.g. "USRC17607839" */
export type ISRC = string;
/** UPC (12 digits) or EAN (13 digits) — per commercial release or eligible edition. */
export type UPC = string;

/** Semantic engine version string, e.g. "4.5.0". Required on every processed asset. */
export type EngineVersion = string;

export type PhysicalFormat = 'single' | 'ep' | 'album';

/** Physical-format-inspired dimensions used for spines and sleeves. */
export const FORMAT_SIZE_INCHES: Record<PhysicalFormat, 7 | 10 | 12> = {
  single: 7,
  ep: 10,
  album: 12,
};

export interface Audit {
  createdAt: TimestampLike;
  updatedAt?: TimestampLike;
}
