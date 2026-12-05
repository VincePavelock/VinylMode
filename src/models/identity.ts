import type { Audit, Id } from './common';

/**
 * Display role on the user document. AUTHORITATIVE roles come only from Firebase
 * Auth custom claims (`artist`, `admin`, `artistIds`), set server-side.
 * Clients can only ever create a user document with role "fan".
 */
export type UserRole = 'fan' | 'artist' | 'admin';

/** Custom claims set by trusted server code via the Admin SDK. */
export interface AuthClaims {
  artist?: boolean;
  admin?: boolean;
  /** Artist profiles this account may act for. */
  artistIds?: Id[];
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
}
