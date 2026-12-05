import type { Audit, EngineVersion, Id, TimestampLike } from './common';
import type { EngineeringRole } from './identity';

/**
 * PRODUCTION ARCHITECTURE (implemented from Build 02A/02B on)
 *
 * The private VinylMode Core service (Cloud Run) is the ONLY source of audio
 * analysis, processing and rendering. This repository records references, states,
 * decisions and provenance — never algorithms, coefficients or calibration data.
 *
 * Central entity: a Production — one processing of one recording's original master
 * with one engine version and one processing profile. It is the provenance anchor
 * linking master → fingerprint → engine version → profile → jobs → QC →
 * engineering approval → artist approval → assets → .vynl package → release.
 *
 * Engine updates never mutate an approved Production. Re-processing creates a NEW
 * Production; its approvals start empty. Approvals are bound to a `presentationHash`
 * so any material change to the sonic presentation invalidates them.
 */

// ---------------------------------------------------------------- workflow

/** The 13-stage production workflow, in order. */
export const PRODUCTION_STAGES = [
  'master_uploaded',          // 1  artist uploads original digital master
  'master_validated',         // 2  technical validation
  'analysed',                 // 3  complete recording analysed
  'profile_established',      // 4  individualised processing profile established
  'processed',                // 5  recording processed
  'qc_complete',              // 6  engineering quality control performed
  'engineering_approved',     // 7  engineering approval recorded
  'audition_available',       // 8  intelligent 30-second artist audition available
  'artist_approved',          // 9  artist approval recorded
  'assets_verified',          // 10 final production assets verified
  'packaged',                 // 11 .vynl digital record packaged
  'release_authorized',       // 12 release authorization completed
  'scheduled_or_published',   // 13 release scheduled or published
] as const;
export type ProductionStage = (typeof PRODUCTION_STAGES)[number];

/**
 * Orthogonal to stage: where the Production stands at its current stage.
 *  - in_progress: work underway or waiting for the next actor
 *  - failed:      a job failed (retryable)
 *  - rejected:    engineering or artist rejected the presentation
 *  - paused:      held by production management
 *  - retrying:    a failed job has been re-queued
 *  - revision:    changes requested; a new Production will supersede this one
 *  - superseded:  replaced by a newer Production (kept for audit, never deleted)
 *  - withdrawn:   pulled from sale/publication
 */
export type ProductionStatus =
  | 'in_progress'
  | 'failed'
  | 'rejected'
  | 'paused'
  | 'retrying'
  | 'revision'
  | 'superseded'
  | 'withdrawn';

/**
 * /productions/{productionId}
 * Artist-safe summary of a production. Artists may read their own; it contains no
 * engineering notes, QC findings or processing parameters (those live in
 * engineer-only collections, because Firestore rules cannot hide fields).
 */
export interface Production extends Audit {
  artistId: Id;
  recordingId: Id;
  releaseId: Id;
  originalMasterId: Id;
  /** Content fingerprint of the source master (from ingestion). */
  sourceFingerprint: string;
  engineVersion: EngineVersion;
  processingProfileId?: Id;
  stage: ProductionStage;
  status: ProductionStatus;
  /** Hash of the approved sonic presentation (render asset digests + engine version + profile). */
  presentationHash?: string;
  /** The approving engineering review — required before an artist audition exists. */
  engineeringApprovalId?: Id;
  /** The artist's approval — bound to the same presentationHash. */
  artistApprovalId?: Id;
  vynlPackageAssetId?: Id;
  releaseAuthorizationId?: Id;
  /** Lineage when re-processed (engine update, revision request). */
  supersedesProductionId?: Id;
  supersededByProductionId?: Id;
}

/**
 * Publication gate. A recording may become public ONLY when all of these hold.
 * Server code enforces this; the function documents and unit-tests the rule.
 */
export function isClearedForPublication(p: Pick<
  Production,
  'status' | 'presentationHash' | 'engineeringApprovalId' | 'artistApprovalId' | 'releaseAuthorizationId'
>, approvals: {
  engineering?: Pick<EngineeringReview, 'decision' | 'presentationHash' | 'invalidatedAt'>;
  artist?: Pick<ArtistApproval, 'decision' | 'presentationHash' | 'invalidatedAt'>;
}): boolean {
  const { engineering: e, artist: a } = approvals;
  return (
    p.status === 'in_progress' &&
    !!p.presentationHash &&
    !!p.engineeringApprovalId &&
    !!p.artistApprovalId &&
    !!p.releaseAuthorizationId &&
    e?.decision === 'approved' && !e.invalidatedAt && e.presentationHash === p.presentationHash &&
    a?.decision === 'approved' && !a.invalidatedAt && a.presentationHash === p.presentationHash
  );
}

// ---------------------------------------------------------------- ingestion

/** /originalMasters/{masterId} — the artist's uploaded file. Immutable; never modified. */
export interface OriginalMaster extends Audit {
  artistId: Id;
  recordingId: Id;
  releaseId: Id;
  /** Private bucket path: masters/{artistId}/{releaseId}/{file}. */
  storagePath: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  sha256: string;
  /** Results of ingestion inspection, written by the ingestion job. */
  inspection?: MasterInspection;
}

export interface MasterInspection {
  status: 'pending' | 'passed' | 'passed_with_warnings' | 'failed';
  sampleRateHz?: number;
  bitDepth?: number;
  channels?: number;
  channelLayout?: 'mono' | 'stereo' | 'other';
  durationSec?: number;
  integrityOk?: boolean;
  integratedLufs?: number;
  truePeakDbtp?: number;
  dynamicRangeDb?: number;
  clippedSamples?: number;
  anomalies?: string[];
  sourceFingerprint?: string;
  processingEligible?: boolean;
  inspectedAt?: TimestampLike;
}

// ---------------------------------------------------------------- processing

/** Covers ingestion ("MasterIngestionJobs") and every Core-service job type. */
export type ProcessingJobType = 'ingestion' | 'analysis' | 'processing' | 'audition' | 'render' | 'packaging';
export type ProcessingJobStatus = 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled';

/** /processingJobs/{jobId} — engineering-only. */
export interface ProcessingJob extends Audit {
  type: ProcessingJobType;
  productionId: Id;
  artistId: Id;
  recordingId: Id;
  originalMasterId: Id;
  engineVersion: EngineVersion;
  status: ProcessingJobStatus;
  attempt: number;
  /** Core-service request id for cross-system tracing. */
  serviceRequestId?: string;
  outputAssetIds?: Id[];
  /** Diagnostics summary as reported by the Core service (no parameters). */
  diagnostics?: string;
  error?: string;
  startedAt?: TimestampLike;
  finishedAt?: TimestampLike;
}

/** /engineVersions/{version} — registry of deployed Core-service versions (admin-managed). */
export interface EngineVersionRecord extends Audit {
  version: EngineVersion;
  status: 'experimental' | 'current' | 'deprecated';
  releasedAt?: TimestampLike;
  notes?: string;
}

/**
 * /processingProfiles/{profileId} — engineering-only.
 * Opaque handle to the individualised profile held inside the Core service.
 * Never stores parameters, coefficients or calibration data.
 */
export interface ProcessingProfile extends Audit {
  productionId: Id;
  artistId: Id;
  recordingId: Id;
  engineVersion: EngineVersion;
  serviceProfileHandle: string;
  /** Release-level grouping for album sonic coherence. */
  releaseCoherenceGroup?: string;
}

// ---------------------------------------------------------------- engineering QC & approval

/** /qcReports/{reportId} — engineering-only quality-control report. */
export interface QualityControlReport extends Audit {
  productionId: Id;
  engineVersion: EngineVersion;
  source: 'automated' | 'engineer';
  result: 'pass' | 'warning' | 'fail';
  findings: { code: string; severity: 'info' | 'warning' | 'error'; message: string }[];
  /** Exceptions are routed to human review even when automated policy would pass. */
  exception?: boolean;
}

/**
 * /engineeringReviews/{reviewId} — engineering-only.
 * Covers "EngineeringReviews" and "EngineeringApprovals": an approval IS a review
 * whose decision is `approved`. Written by server code after an authenticated,
 * role-checked engineer action (or, later, a validated automated policy).
 */
export interface EngineeringReview extends Audit {
  productionId: Id;
  artistId: Id;
  presentationHash: string;
  reviewerUid: Id | null;
  reviewerRole: EngineeringRole | 'automated_policy';
  /** Policy id + version when decided automatically (future). */
  policy?: { id: string; version: string };
  decision: 'approved' | 'rejected' | 'reprocess_requested' | 'exception_flagged' | 'cleared_for_audition';
  notes?: string;
  qcReportIds: Id[];
  decidedAt: TimestampLike;
  /** Set when a material change invalidates this decision. */
  invalidatedAt?: TimestampLike;
  invalidationReason?: string;
}

// ---------------------------------------------------------------- artist approval

/**
 * /artistApprovals/{approvalId}
 * Explicit artist authorisation of the individualised VinylMode presentation.
 * Separate from, and never a substitute for, engineering approval.
 */
export interface ArtistApproval extends Audit {
  productionId: Id;
  artistId: Id;
  releaseId: Id;
  approvedBy: Id;
  engineVersion: EngineVersion;
  presentationHash: string;
  /** Audition assets the artist heard (original + VinylMode, identical boundaries). */
  auditionAssetIds: Id[];
  decision: 'approved' | 'changes_requested';
  comment?: string;
  decidedAt: TimestampLike;
  invalidatedAt?: TimestampLike;
  invalidationReason?: string;
}

// ---------------------------------------------------------------- assets & release

export type ProductionAssetKind =
  | 'original_reference'      // lossless reference derived from the untouched master
  | 'vinylmode_render'
  | 'audition_original'
  | 'audition_vinylmode'
  | 'streaming_original'
  | 'streaming_vinylmode'
  | 'vynl_package';

export type AssetState = 'pending' | 'rendering' | 'ready' | 'verified' | 'failed' | 'retired';

/** /productionAssets/{assetId} — engineering-only metadata; playback via signed URLs. */
export interface ProductionAsset extends Audit {
  productionId: Id;
  artistId: Id;
  recordingId: Id;
  kind: ProductionAssetKind;
  state: AssetState;
  engineVersion: EngineVersion;
  storagePath?: string;
  sha256?: string;
  codec?: string;
  durationSec?: number;
  /** Integrated loudness (LUFS) — audition pairs must be loudness-matched. */
  integratedLufs?: number;
  /** For auditions: the passage selected from the complete-song analysis. */
  auditionWindow?: AuditionWindow;
}

export interface AuditionWindow {
  startSec: number;
  /** Nominally 30 seconds; identical for the original and VinylMode pair. */
  durationSec: number;
  passageType?: 'chorus' | 'bridge' | 'instrumental_climax' | 'other';
}

/** /releaseAuthorizations/{id} — final release clearance (production management). */
export interface ReleaseAuthorization extends Audit {
  releaseId: Id;
  artistId: Id;
  /** Every production on the release, each with both approvals. */
  productionIds: Id[];
  authorizedBy: Id;
  decision: 'authorized' | 'suspended' | 'withdrawn';
  reason?: string;
  decidedAt: TimestampLike;
}

// ---------------------------------------------------------------- audit

/** /auditEvents/{eventId} — append-only technical and administrative audit trail. */
export interface AuditEvent {
  occurredAt: TimestampLike;
  actorUid: Id | null;
  actorKind: 'fan' | 'artist' | 'engineer' | 'admin' | 'system';
  action: string;
  subject: { collection: string; id: Id };
  productionId?: Id;
  releaseId?: Id;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  note?: string;
}
