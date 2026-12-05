import { ENGINEERING_ROLE_RANK, type AuthClaims, type EngineeringRole, type Id } from '../models';

/**
 * Pure permission checks used by the UI to decide what to SHOW.
 * They are a convenience, never a security boundary: every protected read and
 * write is enforced by Firestore/Storage rules and server code.
 */

export const isAdmin = (c: AuthClaims) => c.admin === true;

export const isArtist = (c: AuthClaims) => c.artist === true;

export const actsForArtist = (c: AuthClaims, artistId: Id) =>
  isArtist(c) && (c.artistIds ?? []).includes(artistId);

export const isEngineeringStaff = (c: AuthClaims) =>
  c.engineeringRole !== undefined && c.engineeringRole in ENGINEERING_ROLE_RANK;

/** True if the claims hold at least the given engineering role (admins always pass). */
export function hasEngineeringRole(c: AuthClaims, min: EngineeringRole): boolean {
  if (isAdmin(c)) return true;
  if (!isEngineeringStaff(c)) return false;
  return ENGINEERING_ROLE_RANK[c.engineeringRole!] >= ENGINEERING_ROLE_RANK[min];
}

export const canAccessEngineering = (c: AuthClaims) => isAdmin(c) || isEngineeringStaff(c);
