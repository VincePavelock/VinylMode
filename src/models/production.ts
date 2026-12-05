import type { Audit, EngineVersion, Id, TimestampLike } from './common';

/**
 * Production pipeline (architectural requirement, implemented from Build 02 on):
 *
 *   original master upload → technical validation → full-song analysis →
 *   recording-specific adaptive processing → dynamically selected 30-second
 *   audition → synchronised, loudness-matched comparison → explicit artist
 *   approval → production packaging → scheduled publication.
 *
 * Processing itself happens ONLY in the separate, versioned VinylMode processing
 * service (Cloud Run). This repository stores references and states, never DSP.
 */

/** /originalMasters/{masterId} — the artist's uploaded file. Private; never client-readable. */
export interface OriginalMaster extends Audit {
  artistId: Id;
  recordingId: Id;
  /** Path in the private masters bucket: masters/{artistId}/{releaseId}/{file}. */
  storagePath: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  sha256?: string;
  validation: MasterValidation;
}

export interface MasterValidation {
  status: 'pending' | 'passed' | 'failed';
  sampleRateHz?: number;
  bitDepth?: number;
  channels?: number;
  durationSec?: number;
  issues?: string[];
}

export type AudioAssetKind = 'original' | 'vinylmode' | 'audition_original' | 'audition_vinylmode';

export type AssetProcessingState =
  | 'pending'
  | 'validating'
  | 'analysing'
  | 'processing'
  | 'packaging'
  | 'ready'
  | 'failed';

/** /audioAssets/{assetId} — a playable rendition produced by the processing service. */
export interface AudioAsset extends Audit {
  artistId: Id;
  recordingId: Id;
  kind: AudioAssetKind;
  state: AssetProcessingState;
  /** Required for every VinylMode asset. */
  engineVersion?: EngineVersion;
  storagePath?: string;
  codec?: string;
  durationSec?: number;
  /** Integrated loudness (LUFS) for loudness-matched comparison. */
  integratedLufs?: number;
  /** For auditions: the passage selected from the full recording. */
  auditionWindow?: AuditionWindow;
}

export interface AuditionWindow {
  startSec: number;
  /** Nominally 30 seconds. */
  durationSec: number;
  /** Why the engine chose it, reported by the processing service. */
  passageType?: 'chorus' | 'bridge' | 'instrumental_climax' | 'other';
}

export type ProcessingJobStatus = 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled';

/** /processingJobs/{jobId} — one request to the processing service. */
export interface ProcessingJob extends Audit {
  artistId: Id;
  releaseId: Id;
  recordingId: Id;
  originalMasterId: Id;
  engineVersion: EngineVersion;
  status: ProcessingJobStatus;
  stage?: AssetProcessingState;
  /** Opaque profile produced by the service; contents are not interpreted here. */
  adaptiveProfileId?: Id;
  outputAssetIds?: Id[];
  error?: string;
  startedAt?: TimestampLike;
  finishedAt?: TimestampLike;
}

/** /engineVersions/{version} — registry of deployed processing-service versions. */
export interface EngineVersionRecord extends Audit {
  version: EngineVersion;
  status: 'experimental' | 'current' | 'deprecated';
  releasedAt?: TimestampLike;
  notes?: string;
}

/**
 * /adaptiveProfiles/{profileId}
 * Reference to recording-specific processing parameters held by the private service.
 * The commercial app stores only an opaque handle — never parameters or calibration.
 */
export interface AdaptiveProfileRef extends Audit {
  artistId: Id;
  recordingId: Id;
  engineVersion: EngineVersion;
  /** Opaque identifier understood only by the processing service. */
  serviceProfileHandle: string;
  /** Release-level grouping so albums keep a coherent sonic identity. */
  releaseCoherenceGroup?: string;
}

/** /artistApprovals/{approvalId} — explicit sign-off on the VinylMode presentation. */
export interface ArtistApproval extends Audit {
  artistId: Id;
  releaseId: Id;
  /** Uid of the account that approved. */
  approvedBy: Id;
  engineVersion: EngineVersion;
  /** Asset ids the artist auditioned and approved. */
  approvedAssetIds: Id[];
  decision: 'approved' | 'changes_requested';
  comment?: string;
  decidedAt: TimestampLike;
}
