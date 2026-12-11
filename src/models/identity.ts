import type { Audit, Id, TimestampLike } from './common';

/**
 * VinylMode operates three application environments on one shared platform:
 *
 *   ENGINEER — private internal production control (ingestion, QC, engineering approval)
 *   ARTIST   — artist-facing (upload, audition, artist approval, releases, analytics)
 *   FAN      — consumer-facing (discover, collect, play, purchase)
 *
 * Permission categories: fan, artist, engineer, admin. Every signed-in user is a fan.
 * Artist, engineer and admin authority comes ONLY from Firebase Auth custom claims
 * set by trusted server code. No user can grant themselves any of these.
 */
export type AppEnvironment = 'fan' | 'artist' | 'engineer';

/** Display role on the user document. Not authoritative; clients may only write "fan". */
export type UserRole = 'fan' | 'artist' | 'engineer' | 'admin';

/**
 * Engineering staff roles (Build 02B). Capabilities are cumulative:
 *  - qc_reviewer:        inspect masters, review analysis/QC, record notes, flag exceptions
 *  - engineer:           + approve / reject / request reprocessing, clear for artist audition
 *  - production_manager: + queue management, retries, release authorization, suspension
 * Engine version management and staff permissions are admin-only.
 */
export type EngineeringRole = 'qc_reviewer' | 'engineer' | 'production_manager';

export const ENGINEERING_ROLE_RANK: Record<EngineeringRole, number> = {
  qc_reviewer: 1,
  engineer: 2,
  production_manager: 3,
};

/** Custom claims set by trusted server code via the Admin SDK. */
export interface AuthClaims {
  artist?: boolean;
  /** Artist profiles this account may act for. */
  artistIds?: Id[];
  /** Present only for authorised VinylMode engineering staff. */
  engineeringRole?: EngineeringRole;
  admin?: boolean;
}

/** /users/{uid} */
export interface User extends Audit {
  displayName: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  preferences?: UserPreferences;
}

export interface UserPreferences {
  /** Optional turntable experience sounds (needle drop, run-out groove). */
  experienceSounds?: boolean;
  /** Default playback source when both are available. */
  defaultSource?: 'vinylmode' | 'original';
  reduceMotion?: boolean;
  /** Fan consent to share identity with artists they collect (default: not shared). */
  shareIdentityWithArtists?: boolean;
}

/** /artistProfiles/{artistId} — public artist identity, separate from login accounts. */
export interface ArtistProfile extends Audit {
  name: string;
  slug: string;
  bio?: string;
  imageUrl?: string;
  /** Auth uids permitted to manage this profile (mirrored in `artistIds` claims). */
  ownerUids: Id[];
  /** Set by admins only. */
  verified: boolean;
  links?: { label: string; url: string }[];
  /**
   * Build 02: social links the artist maintains for their artist page. Only
   * these four kinds; streaming-service links are never shown (see
   * `validateSocialLink`).
   */
  socials?: ArtistSocials;
}

export type SocialKind = 'instagram' | 'tiktok' | 'youtube' | 'website';
export type ArtistSocials = Partial<Record<SocialKind, string>>;
export const SOCIAL_KINDS: SocialKind[] = ['instagram', 'tiktok', 'youtube', 'website'];

const SOCIAL_HOSTS: Record<Exclude<SocialKind, 'website'>, RegExp> = {
  instagram: /^(www\.)?instagram\.com$/,
  tiktok: /^(www\.)?tiktok\.com$/,
  youtube: /^(www\.|m\.)?youtube\.com$|^youtu\.be$/,
};

/** Streaming services: artist pages never link to them (Build 02 brief §6). */
const STREAMING_HOSTS =
  /(^|\.)(spotify\.com|spotify\.link|music\.apple\.com|itunes\.apple\.com|tidal\.com|deezer\.com|music\.youtube\.com|music\.amazon\.[a-z.]+|pandora\.com|soundcloud\.com|audiomack\.com)$/;

/**
 * Checks one social link. Returns an error message, or null when the link is
 * acceptable: https only, the right service for the kind, never a streaming service.
 */
export function validateSocialLink(kind: SocialKind, url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return 'Enter a full web address, starting with https://';
  }
  if (u.protocol !== 'https:') return 'Use an https:// address.';
  const host = u.hostname.toLowerCase();
  if (STREAMING_HOSTS.test(host)) return 'Streaming links are not shown on VinylMode artist pages.';
  if (kind !== 'website' && !SOCIAL_HOSTS[kind].test(host)) return `That is not a ${SOCIAL_LABEL[kind]} address.`;
  return null;
}

export const SOCIAL_LABEL: Record<SocialKind, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  website: 'Website',
};

/**
 * /staff/{uid} — engineering staff record (covers "EngineeringUsers").
 * Server/admin-written. The custom claim is authoritative for access; this record
 * is the auditable history of who granted what, and when.
 */
export interface StaffMember extends Audit {
  uid: Id;
  displayName: string;
  engineeringRole: EngineeringRole;
  active: boolean;
  grantedBy: Id;
  grantedAt: TimestampLike;
  revokedAt?: TimestampLike;
}
