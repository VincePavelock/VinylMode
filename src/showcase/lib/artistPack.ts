/**
 * Artist pack: the artist's authorised profile, catalogue, artwork and (optionally)
 * master, kept in a folder on the founders' Macs and loaded at run time. Packs are
 * never committed to the repository. Format: docs/SHOWCASE.md.
 */
import type {
  CatalogArtist,
  CatalogProvider,
  CatalogRecording,
  CatalogRelease,
  PhysicalEdition,
  RightsAttestation,
} from '../../models/catalogIntelligence';
import type { DiscAppearance, DiscMaterial, DiscRpm, DiscSize } from '../../models/edition';
import { DISC_RPMS, DISC_SIZES } from '../../models/edition';
import type { PhysicalFormat } from '../../models/common';
import { getBlob, putBlob } from './blobStore';

export const PACK_SCHEMA = 'vinylmode.artist-pack/1';

export interface DemonstrationPlan {
  recordingId: string;
  releaseTitle: string;
  format: PhysicalFormat;
  artworkRef?: string;
  /** The existing release whose physical edition inspires the demonstration disc. */
  basedOnReleaseId?: string;
  /** File name of the master inside the pack folder, if supplied there. */
  masterRef?: string;
  /** An existing release link the artist gave us. Kept for reference; never fetched. */
  link?: string;
}

export interface ArtistPack {
  schema: typeof PACK_SCHEMA;
  artist: CatalogArtist;
  authority: RightsAttestation;
  catalog: CatalogRelease[];
  recordings: CatalogRecording[];
  demonstration: DemonstrationPlan;
}

const FINISHES = ['gloss', 'satin', 'matte'] as const;

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() ? v.trim() : undefined;
}
function num(v: unknown, lo: number, hi: number, d: number) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
}
function color(v: unknown, d = '#888888') {
  return typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v) ? v : d;
}

export function normaliseMaterial(raw: unknown): DiscMaterial {
  const r = (raw ?? {}) as Record<string, unknown>;
  const finish = FINISHES.includes(r.finish as (typeof FINISHES)[number]) ? (r.finish as (typeof FINISHES)[number]) : 'gloss';
  switch (r.kind) {
    case 'translucent':
      return { kind: 'translucent', color: color(r.color), translucency: num(r.translucency, 0, 1, 0.5), finish };
    case 'marble':
    case 'splatter':
    case 'split':
      return { kind: r.kind, color: color(r.color), second: color(r.second, '#f2ede4'), finish };
    case 'prysm': {
      const p = (r.prysm ?? r) as Record<string, unknown>;
      return {
        kind: 'prysm',
        prysm: {
          dominant: color(p.dominant ?? p.color),
          spectralBias: num(p.spectralBias, -1, 1, 0.3),
          saturation: num(p.saturation, 0, 1, 0.85),
          translucency: num(p.translucency, 0, 1, 0.55),
          finish: FINISHES.includes(p.finish as (typeof FINISHES)[number]) ? (p.finish as (typeof FINISHES)[number]) : 'gloss',
        },
      };
    }
    default:
      return { kind: 'solid', color: color(r.color, '#141214'), finish };
  }
}

export function normaliseAppearance(raw: unknown, format: PhysicalFormat): DiscAppearance {
  const r = (raw ?? {}) as Record<string, unknown>;
  const size = DISC_SIZES.includes(r.size as DiscSize) ? (r.size as DiscSize) : format === 'single' ? 7 : 12;
  const rpm = DISC_RPMS.includes(r.rpm as DiscRpm) ? (r.rpm as DiscRpm) : format === 'single' ? 45 : 33;
  return { size, rpm, material: normaliseMaterial(r.material ?? r), largeHole: r.largeHole === true };
}

const FORMATS: PhysicalFormat[] = ['single', 'ep', 'album'];
const fmt = (v: unknown): PhysicalFormat => (FORMATS.includes(v as PhysicalFormat) ? (v as PhysicalFormat) : 'album');

/** Validates and normalises an artist.json document. Throws with readable messages. */
export function parsePack(json: unknown): ArtistPack {
  const j = (json ?? {}) as Record<string, unknown>;
  const errors: string[] = [];
  if (j.schema !== PACK_SCHEMA) errors.push(`"schema" must be "${PACK_SCHEMA}".`);
  const a = (j.artist ?? {}) as Record<string, unknown>;
  if (!str(a.name)) errors.push('artist.name is required.');
  const recs = Array.isArray(j.recordings) ? j.recordings : [];
  const recordings: CatalogRecording[] = recs.map((x, i) => {
    const r = x as Record<string, unknown>;
    return {
      id: str(r.id) ?? `recording-${i + 1}`,
      title: str(r.title) ?? 'Untitled',
      isrc: str(r.isrc),
      durationSec: typeof r.durationSec === 'number' ? r.durationSec : undefined,
      writers: Array.isArray(r.writers) ? r.writers.filter((w): w is string => typeof w === 'string') : undefined,
      producers: Array.isArray(r.producers) ? r.producers.filter((w): w is string => typeof w === 'string') : undefined,
      credits: str(r.credits),
      lyrics: str(r.lyrics),
    };
  });
  const cat = Array.isArray(j.catalog) ? j.catalog : [];
  const catalog: CatalogRelease[] = cat.map((x, i) => {
    const r = x as Record<string, unknown>;
    const format = fmt(r.format);
    const eds = Array.isArray(r.physicalEditions) ? r.physicalEditions : [];
    return {
      id: str(r.id) ?? `release-${i + 1}`,
      title: str(r.title) ?? 'Untitled',
      year: typeof r.year === 'number' ? r.year : undefined,
      format,
      artworkRef: str(r.artwork),
      label: str(r.label),
      upc: str(r.upc),
      recordingIds: Array.isArray(r.recordings) ? r.recordings.filter((w): w is string => typeof w === 'string') : [],
      physicalEditions: eds.map((e): PhysicalEdition => {
        const ed = e as Record<string, unknown>;
        return { name: str(ed.name) ?? 'Original edition', appearance: normaliseAppearance(ed, format), notes: str(ed.notes) };
      }),
    };
  });
  const d = (j.demonstration ?? {}) as Record<string, unknown>;
  const recordingId = str(d.recording);
  if (!recordingId || !recordings.some((r) => r.id === recordingId))
    errors.push('demonstration.recording must name one of the recordings.');
  const au = (j.authority ?? {}) as Record<string, unknown>;
  if (errors.length) throw new Error(errors.join(' '));
  return {
    schema: PACK_SCHEMA,
    artist: {
      id: str(a.id) ?? 'artist',
      name: str(a.name)!,
      bio: str(a.bio),
      hometown: str(a.hometown),
      genres: Array.isArray(a.genres) ? a.genres.filter((g): g is string => typeof g === 'string') : undefined,
      photoRef: str(a.photo),
    },
    authority: {
      identityVerified: au.identityVerified === true,
      recordingAuthority: au.recordingAuthority === true,
      artworkRights: au.artworkRights === true,
      distributionRights: au.distributionRights === true,
      attestedBy: str(au.attestedBy),
      attestedOn: str(au.attestedOn),
    },
    catalog,
    recordings,
    demonstration: {
      recordingId: recordingId!,
      releaseTitle: str(d.title) ?? recordings.find((r) => r.id === recordingId)!.title,
      format: d.format ? fmt(d.format) : 'single',
      artworkRef: str(d.artwork),
      basedOnReleaseId: str(d.basedOn),
      masterRef: str(d.master),
      link: str(d.link),
    },
  };
}

/** The pack as an artist.json document (Engineering export). Inverse of parsePack. */
export function packToJson(pack: ArtistPack): unknown {
  return {
    schema: PACK_SCHEMA,
    artist: { id: pack.artist.id, name: pack.artist.name, bio: pack.artist.bio, hometown: pack.artist.hometown, genres: pack.artist.genres, photo: pack.artist.photoRef },
    authority: pack.authority,
    recordings: pack.recordings,
    catalog: pack.catalog.map((r) => ({
      id: r.id, title: r.title, year: r.year, format: r.format, artwork: r.artworkRef, label: r.label, upc: r.upc,
      recordings: r.recordingIds,
      physicalEditions: r.physicalEditions.map((e) => ({ name: e.name, size: e.appearance.size, rpm: e.appearance.rpm, material: e.appearance.material, notes: e.notes })),
    })),
    demonstration: {
      recording: pack.demonstration.recordingId, title: pack.demonstration.releaseTitle, format: pack.demonstration.format,
      artwork: pack.demonstration.artworkRef, basedOn: pack.demonstration.basedOnReleaseId, master: pack.demonstration.masterRef, link: pack.demonstration.link,
    },
  };
}

export interface OnboardingDetails {
  artistName: string;
  title: string;
  isrc?: string;
  releaseTitle: string;
  format: PhysicalFormat;
  year?: number;
  link?: string;
  artworkRef?: string;
  masterFileName: string;
  durationSec?: number;
  rights: RightsAttestation;
  /** A known physical edition of an existing release this recording appeared on. */
  existing?: { releaseTitle: string; format: PhysicalFormat; editionName: string; material: DiscMaterial };
}

function slug(s: string) {
  return s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'artist';
}

/** Builds the structured artist record from what the artist entered or confirmed. */
export function buildPack(d: OnboardingDetails): ArtistPack {
  const recordingId = 'recording-1';
  const catalog: CatalogRelease[] = d.existing
    ? [{
        id: 'existing-release',
        title: d.existing.releaseTitle,
        format: d.existing.format,
        artworkRef: d.artworkRef,
        recordingIds: [recordingId],
        physicalEditions: [{ name: d.existing.editionName, appearance: { size: d.existing.format === 'single' ? 7 : d.existing.format === 'ep' ? 10 : 12, rpm: d.existing.format === 'single' ? 45 : 33, material: d.existing.material } }],
      }]
    : [];
  return {
    schema: PACK_SCHEMA,
    artist: { id: slug(d.artistName), name: d.artistName.trim() },
    authority: d.rights,
    recordings: [{ id: recordingId, title: d.title.trim(), isrc: d.isrc?.trim() || undefined, durationSec: d.durationSec }],
    catalog,
    demonstration: {
      recordingId,
      releaseTitle: d.releaseTitle.trim() || d.title.trim(),
      format: d.format,
      artworkRef: d.artworkRef,
      basedOnReleaseId: d.existing ? 'existing-release' : undefined,
      masterRef: d.masterFileName,
      link: d.link,
    },
  };
}

const IMAGE = /\.(jpe?g|png|webp|gif|avif|tiff?|heic)$/i;
const AUDIO = /\.(wav|aiff?|flac)$/i;

export interface LoadedPack {
  pack: ArtistPack;
  /** Master found in the folder (not yet stored; the artist confirms it first). */
  master?: File;
  missing: string[];
}

/** Loads a pack from a folder (or a set of files) chosen on the Mac. */
export async function loadPackFiles(files: File[]): Promise<LoadedPack> {
  const json = files.find((f) => f.name.toLowerCase() === 'artist.json');
  if (!json) throw new Error('No artist.json found in the selected folder.');
  const pack = parsePack(JSON.parse(await json.text()));
  const byName = new Map(files.map((f) => [f.name, f]));
  const refs = [
    pack.artist.photoRef,
    pack.demonstration.artworkRef,
    ...pack.catalog.map((r) => r.artworkRef),
  ].filter((r): r is string => !!r);
  const missing: string[] = [];
  for (const ref of new Set(refs)) {
    const f = byName.get(ref);
    if (f && IMAGE.test(f.name)) await putBlob(`art:${ref}`, f);
    else missing.push(ref);
  }
  const masterRef = pack.demonstration.masterRef;
  const master = masterRef ? byName.get(masterRef) : files.find((f) => AUDIO.test(f.name));
  if (masterRef && !master) missing.push(masterRef);
  return { pack, master, missing };
}

/** The Catalog Intelligence provider backed by a locally loaded artist pack. */
export class LocalPackProvider implements CatalogProvider {
  readonly id = 'local-artist-pack';
  readonly label = 'Artist-supplied pack (this Mac)';
  readonly authority = 'artist_supplied' as const;
  constructor(private readonly pack: ArtistPack) {}

  async findArtists(query: string): Promise<CatalogArtist[]> {
    const q = query.trim().toLowerCase();
    return !q || this.pack.artist.name.toLowerCase().includes(q) ? [this.pack.artist] : [];
  }
  async releases(artistId: string): Promise<CatalogRelease[]> {
    return artistId === this.pack.artist.id ? this.pack.catalog : [];
  }
  async recording(id: string) {
    return this.pack.recordings.find((r) => r.id === id);
  }
  async artwork(ref: string) {
    return getBlob(`art:${ref}`);
  }
}
