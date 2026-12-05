/**
 * Demonstration production states for the fictional catalogue, shared by the
 * Artist and Engineer demos so both approvals can be seen working independently.
 * Simulated only: no audio is processed and the engine version is a placeholder.
 */
import { PRODUCTION_STAGES } from '../models/production';
import { releaseById } from './data';

export const STAGE_LABEL: Record<(typeof PRODUCTION_STAGES)[number], string> = {
  master_uploaded: 'Master uploaded',
  master_validated: 'Master validated',
  analysed: 'Recording analysed',
  profile_established: 'Profile established',
  processed: 'Processed',
  qc_complete: 'Engineering QC',
  engineering_approved: 'Engineering approval',
  audition_available: '30-second audition',
  artist_approved: 'Artist approval',
  assets_verified: 'Assets verified',
  packaged: 'Record packaged',
  release_authorized: 'Release authorized',
  scheduled_or_published: 'Scheduled / published',
};
export const STAGES = PRODUCTION_STAGES.map((s) => STAGE_LABEL[s]);
export const ENGINE_LABEL = 'Engine build DEMO-26.11 (placeholder)';

export const S = {
  uploaded: 0, validated: 1, analysed: 2, profile: 3, processed: 4, qc: 5, engApproved: 6,
  audition: 7, artistApproved: 8, assets: 9, packaged: 10, authorized: 11, published: 12,
} as const;

export type DemoStatus = 'in_progress' | 'failed' | 'revision' | 'paused';

export interface DemoProduction {
  id: string;
  releaseId: string;
  track: number;
  /** Index of the latest stage reached. */
  stage: number;
  status: DemoStatus;
  submittedAt: string;
  specs: { sampleRate: string; bitDepth: string; channels: string; peak: string; loudness: string; format: string };
  qc: { check: string; result: 'pass' | 'warn' | 'fail'; note: string }[];
  audition: { section: string; start: number };
  note?: string;
}

const qcPass = [
  { check: 'Format and sample rate', result: 'pass' as const, note: 'Matches delivery specification' },
  { check: 'True peak', result: 'pass' as const, note: 'Within limit' },
  { check: 'Clicks, dropouts, digital errors', result: 'pass' as const, note: 'None detected' },
  { check: 'Start/end silence and fades', result: 'pass' as const, note: 'Consistent with album sequence' },
  { check: 'Presentation listening review', result: 'pass' as const, note: 'Character of the recording preserved' },
];

function make(releaseId: string, track: number, stage: number, status: DemoStatus = 'in_progress', extra: Partial<DemoProduction> = {}): DemoProduction {
  const r = releaseById(releaseId);
  const dur = r.tracks[track]!.duration;
  const sections = ['First chorus', 'Final chorus', 'Bridge into chorus', 'Instrumental climax', 'Second verse and chorus'];
  return {
    id: `${releaseId}-${track + 1}`,
    releaseId, track, stage, status,
    submittedAt: r.status === 'upcoming' ? '2026-11-24' : r.releaseDate,
    specs: {
      sampleRate: track % 3 === 0 ? '96 kHz' : '48 kHz', bitDepth: '24-bit', channels: 'Stereo',
      peak: `${(-1.2 - (track % 4) * 0.3).toFixed(1)} dBTP`, loudness: `${(-13 - (track % 3)).toFixed(0)} LUFS integrated`, format: 'WAV (PCM)',
    },
    qc: stage >= S.qc ? qcPass : [],
    audition: { section: sections[track % sections.length]!, start: Math.round(dur * (0.32 + (track % 3) * 0.12)) },
    ...extra,
  };
}

export const PRODUCTIONS: DemoProduction[] = [
  ...[S.artistApproved, S.artistApproved, S.artistApproved, S.audition, S.audition, S.qc, S.processed, S.uploaded].map((stage, i) =>
    i === 7
      ? make('cartographer', 7, S.uploaded, 'revision', {
          note: 'Master clips at 2:41. Engineering requested a new master; the original is kept unchanged.',
          qc: [{ check: 'True peak', result: 'fail', note: 'Clipping detected at 2:41 (+0.4 dBTP)' }],
        })
      : i === 6
        ? make('cartographer', 6, stage, 'in_progress', { qc: [{ check: 'Presentation listening review', result: 'warn', note: 'Awaiting second engineer' }] })
        : make('cartographer', i, stage)),
  ...[S.engApproved, S.engApproved, S.qc, S.processed, S.analysed, S.validated].map((stage, i) => make('mar-abierto', i, stage)),
];

/** Applies demo overrides (from the shared demo store) to the base production states. */
export function withOverrides(overrides: Record<string, string>) {
  return PRODUCTIONS.map((p) => {
    const stage = overrides[`${p.id}:stage`];
    const status = overrides[`${p.id}:status`] as DemoStatus | undefined;
    return { ...p, stage: stage !== undefined ? Number(stage) : p.stage, status: status ?? p.status, qc: Number(stage ?? p.stage) >= S.qc && p.qc.length === 0 ? qcPass : p.qc };
  });
}

export const AUDIT_BASE = [
  { at: '2026-11-24 09:12', actor: 'Juniper Hale (artist)', action: 'Uploaded 8 original masters for Cartographer' },
  { at: '2026-11-24 09:14', actor: 'System', action: 'Masters validated; one flagged for engineering review (track 8)' },
  { at: '2026-11-25 16:40', actor: 'A. Engineer (engineer)', action: 'QC complete for tracks 1–3' },
  { at: '2026-11-26 10:05', actor: 'P. Manager (production manager)', action: 'Engineering approval recorded for tracks 1–5' },
  { at: '2026-11-28 21:17', actor: 'Juniper Hale (artist)', action: 'Artist approval recorded for tracks 1–3' },
  { at: '2026-11-29 11:02', actor: 'A. Engineer (engineer)', action: 'Requested a new master for track 8 (clipping at 2:41)' },
];
