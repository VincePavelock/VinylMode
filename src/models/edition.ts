/**
 * Digital record appearance: geometry, rotational speed and material.
 *
 * This is presentation only. Speed is a visual rotation rate; audio always plays at
 * its true pitch and tempo. Nothing here selects, alters or implies audio
 * processing (format-dependent sonic profiles, when they exist, are opaque
 * engine handles: see `EngineFormatTarget` in models/engine.ts).
 */
import type { PhysicalFormat } from './common';

export type DiscSize = 7 | 10 | 12;
export type DiscRpm = 33 | 45 | 78;

export const DISC_SIZES: readonly DiscSize[] = [7, 10, 12];
export const DISC_RPMS: readonly DiscRpm[] = [33, 45, 78];

/** True rotational speeds in revolutions per minute (33 is 33⅓). */
export const RPM_VALUE: Record<DiscRpm, number> = { 33: 100 / 3, 45: 45, 78: 78 };
export const RPM_LABEL: Record<DiscRpm, string> = { 33: '33⅓', 45: '45', 78: '78' };

/** Seconds per revolution, for animation. */
export function secondsPerRevolution(rpm: DiscRpm): number {
  return 60 / RPM_VALUE[rpm];
}

/** Defaults: 45 RPM for singles, 33⅓ RPM for EPs and albums. */
export function defaultRpm(format: PhysicalFormat): DiscRpm {
  return format === 'single' ? 45 : 33;
}

export function defaultSize(format: PhysicalFormat): DiscSize {
  return format === 'single' ? 7 : format === 'ep' ? 10 : 12;
}

/**
 * Proportions of real records, as a fraction of the disc diameter:
 * label diameter and the playable groove band.
 */
export const DISC_GEOMETRY: Record<DiscSize, { label: number; grooveOuter: number; grooveInner: number }> = {
  7: { label: 0.5, grooveOuter: 0.975, grooveInner: 0.56 },
  10: { label: 0.35, grooveOuter: 0.98, grooveInner: 0.42 },
  12: { label: 0.333, grooveOuter: 0.982, grooveInner: 0.4 },
};

export type DiscFinish = 'gloss' | 'satin' | 'matte';

/** PRYSM: customizable translucent spectral vinyl. */
export interface PrysmCalibration {
  /** Dominant colour, hex. */
  dominant: string;
  /** -1 (toward cool hues) … +1 (toward warm hues): which way the spectrum spreads. */
  spectralBias: number;
  /** 0 … 1 */
  saturation: number;
  /** 0 (opaque) … 1 (glass-like) */
  translucency: number;
  finish: DiscFinish;
}

export type DiscMaterial =
  | { kind: 'solid'; color: string; finish: DiscFinish }
  | { kind: 'translucent'; color: string; translucency: number; finish: DiscFinish }
  | { kind: 'marble'; color: string; second: string; finish: DiscFinish }
  | { kind: 'splatter'; color: string; second: string; finish: DiscFinish }
  | { kind: 'split'; color: string; second: string; finish: DiscFinish }
  | { kind: 'prysm'; prysm: PrysmCalibration };

export type DiscMaterialKind = DiscMaterial['kind'];

export const MATERIAL_LABEL: Record<DiscMaterialKind, string> = {
  solid: 'Solid',
  translucent: 'Translucent',
  marble: 'Marble',
  splatter: 'Splatter',
  split: 'Split',
  prysm: 'PRYSM',
};

export interface DiscAppearance {
  size: DiscSize;
  rpm: DiscRpm;
  material: DiscMaterial;
  /** Optional large centre hole (7-inch jukebox style). */
  largeHole?: boolean;
}

/** Where an edition's appearance came from. Authentic editions always take precedence. */
export type EditionOrigin =
  /** Recreates a known physical edition of an existing release. */
  | 'authentic_physical'
  /** Designed by the artist in the Edition Studio. */
  | 'artist_designed'
  /** A suggestion the artist has not yet adopted. Never shown to fans. */
  | 'suggestion';

/** VinylMode's corporate signature and the artist-audition reference disc. */
export const RUBY_RED = '#9b111e';

export const RUBY_REFERENCE_DISC: DiscAppearance = {
  size: 12,
  rpm: 33,
  material: { kind: 'translucent', color: RUBY_RED, translucency: 0.55, finish: 'gloss' },
};

export const DEFAULT_PRYSM: PrysmCalibration = {
  dominant: '#e0662a',
  spectralBias: 0.35,
  saturation: 0.85,
  translucency: 0.55,
  finish: 'gloss',
};
