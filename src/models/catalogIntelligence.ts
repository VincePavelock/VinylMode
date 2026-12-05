/**
 * Catalog Intelligence: how VinylMode recognises an artist and their existing catalogue
 * so it can behave like an informed superfan and minimise data entry.
 *
 * Providers supply authorised metadata and artwork. Each provider declares its
 * authority; nothing is shown as confirmed unless the artist confirms it. Today
 * the only provider is an artist-supplied pack loaded locally. Licensed metadata
 * sources can implement the same interface later without UI changes.
 */
import type { DiscAppearance } from './edition';
import type { PhysicalFormat } from './common';

export type CatalogAuthority =
  /** Supplied by the artist or their authorised representative. */
  | 'artist_supplied'
  /** From a licensed metadata or artwork source (future). */
  | 'licensed_source';

export interface CatalogArtist {
  id: string;
  name: string;
  bio?: string;
  hometown?: string;
  genres?: string[];
  photoRef?: string;
}

/** A known physical edition of an existing release. */
export interface PhysicalEdition {
  name: string;
  appearance: DiscAppearance;
  notes?: string;
}

export interface CatalogRelease {
  id: string;
  title: string;
  year?: number;
  format: PhysicalFormat;
  artworkRef?: string;
  label?: string;
  upc?: string;
  recordingIds: string[];
  physicalEditions: PhysicalEdition[];
}

export interface CatalogRecording {
  id: string;
  title: string;
  isrc?: string;
  durationSec?: number;
  writers?: string[];
  producers?: string[];
  credits?: string;
  lyrics?: string;
}

/** Rights the artist must hold and confirm before a release can proceed. */
export interface RightsAttestation {
  identityVerified: boolean;
  recordingAuthority: boolean;
  artworkRights: boolean;
  distributionRights: boolean;
  attestedBy?: string;
  attestedOn?: string;
}

export const RIGHTS_LABEL: Record<keyof Omit<RightsAttestation, 'attestedBy' | 'attestedOn'>, string> = {
  identityVerified: 'Artist identity verified',
  recordingAuthority: 'Authority over this recording',
  artworkRights: 'Rights to the official artwork',
  distributionRights: 'Digital distribution rights',
};

export interface CatalogProvider {
  readonly id: string;
  readonly label: string;
  readonly authority: CatalogAuthority;
  findArtists(query: string): Promise<CatalogArtist[]>;
  releases(artistId: string): Promise<CatalogRelease[]>;
  recording(recordingId: string): Promise<CatalogRecording | undefined>;
  /** Resolves an artwork or photo reference to image data the artist is authorised to use. */
  artwork(ref: string): Promise<Blob | undefined>;
}

/** Recommends the edition to offer: an authentic physical edition always comes first. */
export function recommendEdition(
  release: Pick<CatalogRelease, 'physicalEditions'> | undefined,
): PhysicalEdition | undefined {
  return release?.physicalEditions[0];
}
