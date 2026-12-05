/**
 * Engine integration contract between the commercial application and the private
 * VinylCode processing engine (VinylMode Core).
 *
 * The application never processes audio. It submits an unmodified original master,
 * receives finished renders plus engine-measured metadata, and only plays them.
 * Everything below is a transport contract: no algorithms, parameters or
 * calibration data. Profile handles are opaque strings issued by the engine.
 */
import type { DiscRpm, DiscSize } from './edition';

/** How a render reached the application. Shown to every reviewer. */
export type EngineConnectivity =
  /** Submitted to and returned by the live engine through the secure interface. */
  | 'live'
  /** Rendered by the engine elsewhere and transferred by hand by an engineer. */
  | 'manual_transfer';

/**
 * Optional target format, passed through to the engine so it can, in future,
 * choose a format-dependent sonic profile. The application never interprets it
 * and never alters audio itself.
 */
export interface EngineFormatTarget {
  size: DiscSize;
  rpm: DiscRpm;
}

export interface EngineMasterDescriptor {
  fileName: string;
  sha256: string;
  byteLength: number;
  container: string;
  sampleRate?: number;
  bitDepth?: number;
  channels?: number;
  durationSec?: number;
}

export interface EngineJobRequest {
  master: EngineMasterDescriptor;
  recording: { title: string; artist: string; isrc?: string };
  formatTarget?: EngineFormatTarget;
}

export type EngineJobState = 'queued' | 'ingesting' | 'analysing' | 'processing' | 'rendering' | 'succeeded' | 'failed';

export interface EngineJobStatus {
  jobId: string;
  state: EngineJobState;
  /** 0 … 1 where the engine reports it. */
  progress?: number;
  message?: string;
}

/**
 * What the engine returns with a finished render. All measurements are made by the
 * engine; the application does not measure audio.
 */
export interface EngineRenderManifest {
  jobId: string;
  engineVersion: string;
  /** Opaque handle to the individualised profile held inside the engine. */
  profileHandle: string;
  /** Opaque handle to a format-dependent sonic profile, when the engine supports one. */
  formatProfileHandle?: string;
  masterSha256: string;
  render: { fileName: string; sha256: string; sampleRate?: number; bitDepth?: number; container?: string };
  /** Integrated loudness, measured by the engine, used to loudness-match comparisons. */
  loudness: { masterLufs: number; renderLufs: number };
  /** The 30-second audition, chosen by the engine from complete-song analysis. */
  audition: { startSec: number; durationSec: number; section?: string };
  notes?: string;
}

/** The interface every engine connection implements (live or manual). */
export interface EngineConnection {
  readonly connectivity: EngineConnectivity;
  submit(request: EngineJobRequest, master: Blob): Promise<EngineJobStatus>;
  status(jobId: string): Promise<EngineJobStatus>;
  fetchRender(jobId: string): Promise<{ manifest: EngineRenderManifest; audio: Blob }>;
}

/** Validates a manifest received from an engine or a manual transfer. */
export function validateRenderManifest(m: Partial<EngineRenderManifest>): string[] {
  const errors: string[] = [];
  if (!m.engineVersion) errors.push('Engine version is required.');
  if (!m.profileHandle) errors.push('Profile handle is required.');
  if (!m.masterSha256) errors.push('Master SHA-256 is required.');
  if (!m.render?.sha256) errors.push('Render SHA-256 is required.');
  if (!m.loudness || !Number.isFinite(m.loudness.masterLufs) || !Number.isFinite(m.loudness.renderLufs))
    errors.push('Engine-measured loudness for the master and the render is required.');
  if (!m.audition || !Number.isFinite(m.audition.startSec) || m.audition.startSec < 0)
    errors.push('Audition start is required.');
  if (m.audition && (!Number.isFinite(m.audition.durationSec) || m.audition.durationSec <= 0 || m.audition.durationSec > 30))
    errors.push('Audition duration must be between 0 and 30 seconds.');
  return errors;
}

/** Gain (linear) that brings `lufs` to `targetLufs`. Level matching only. */
export function matchGain(lufs: number, targetLufs: number): number {
  return Math.pow(10, (targetLufs - lufs) / 20);
}
