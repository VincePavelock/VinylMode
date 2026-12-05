import type { Audit, EngineVersion, Id, ISRC, Money, PhysicalFormat, TerritoryCode, TimestampLike, UPC } from './common';

/**
 * /recordings/{recordingId}
 * One master recording. ISRC lives here (one per recording) so the same recording
 * can appear on several releases while keeping a single reporting identity.
 */
export interface Recording extends Audit {
  artistId: Id;
  title: string;
  isrc?: ISRC;
  durationSec?: number;
  /** The current original master for this recording. */
  originalMasterId?: Id;
  credits?: string;
  lyrics?: string;
}

export type ReleaseStatus =
  | 'draft'
  | 'processing'
  | 'awaiting_approval'
  | 'approved'
  | 'scheduled'
  | 'published'
  | 'withdrawn';

/** A track as it appears on a release, in order. Denormalised for fast reads. */
export interface ReleaseTrack {
  position: number;
  recordingId: Id;
  title: string;
  durationSec: number;
  isrc?: ISRC;
  /** The approved Production supplying this track's audio (provenance anchor). */
  productionId?: Id;
  /** Streaming asset references — resolved to signed URLs by the server at play time. */
  originalAssetId?: Id;
  vinylModeAssetId?: Id;
  lyrics?: string;
}

/** Release window for one or more territories. */
export interface TerritoryRelease {
  territories: TerritoryCode[];
  releaseDate: TimestampLike;
  /** Street date for reporting; defaults to releaseDate. */
  streetDate?: TimestampLike;
  preOrderOpensAt?: TimestampLike;
}

/** /releases/{releaseId} — sold whole (single, EP or album), never individual tracks. */
export interface Release extends Audit {
  title: string;
  /** Denormalised display name of the artist. */
  artist: string;
  artistId: Id;
  format: PhysicalFormat;
  trackCount: number;
  tracks: ReleaseTrack[];
  coverFrontUrl?: string;
  coverBackUrl?: string;
  linerNotes?: string;
  credits?: string;
  price: Money;
  status: ReleaseStatus;
  /** Engine version that produced the VinylMode renders for this release. */
  engineVersion?: EngineVersion;
  upc?: UPC;
  label?: string;
  genres?: string[];
  territories: TerritoryRelease[];
  /** Release clearance; requires engineering AND artist approval for every track. */
  releaseAuthorizationId?: Id;
  publishedAt?: TimestampLike;
}

/** /variants/{variantId} — an edition variant of a release (colourway, edition size). */
export interface ReleaseVariant extends Audit {
  releaseId: Id;
  name: string;
  /** Spine / disc colour, e.g. "#7A1F1F". Falls back to a muted default. */
  colorway?: string;
  sleeveArtUrl?: string;
  /** Total numbered copies; null = open edition. */
  editionSize: number | null;
  price: Money;
  /** Separate UPC/EAN where the edition is independently reportable. */
  upc?: UPC;
}
