/**
 * File inspection: reads container headers (WAV, AIFF, FLAC) and the SHA-256 digest.
 * This is metadata only. It never reads, measures or changes the audio itself.
 */
import type { EngineMasterDescriptor } from '../../models/engine';

export async function sha256(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function ascii(v: DataView, o: number, n: number) {
  let s = '';
  for (let i = 0; i < n && o + i < v.byteLength; i++) s += String.fromCharCode(v.getUint8(o + i));
  return s;
}

/** 80-bit IEEE extended (AIFF sample rate). */
function readExtended(v: DataView, o: number): number {
  const exp = v.getUint16(o) & 0x7fff;
  const hi = v.getUint32(o + 2);
  const lo = v.getUint32(o + 6);
  if (exp === 0 && hi === 0 && lo === 0) return 0;
  return (hi * 2 ** 32 + lo) * 2 ** (exp - 16383 - 63);
}

type Header = Pick<EngineMasterDescriptor, 'container' | 'sampleRate' | 'bitDepth' | 'channels' | 'durationSec'>;

export async function readHeader(file: Blob, name: string): Promise<Header> {
  const head = new DataView(await file.slice(0, Math.min(file.size, 1 << 20)).arrayBuffer());
  const tag = ascii(head, 0, 4);
  if (tag === 'RIFF' || tag === 'RF64') {
    let o = 12;
    let fmt: Header = { container: tag === 'RF64' ? 'WAV (RF64)' : 'WAV' };
    let byteRate = 0;
    while (o + 8 <= head.byteLength) {
      const id = ascii(head, o, 4);
      const size = head.getUint32(o + 4, true);
      if (id === 'fmt ') {
        const channels = head.getUint16(o + 10, true);
        const sampleRate = head.getUint32(o + 12, true);
        byteRate = head.getUint32(o + 16, true);
        const bitDepth = head.getUint16(o + 22, true);
        fmt = { ...fmt, channels, sampleRate, bitDepth };
      } else if (id === 'data') {
        const dataSize = size === 0xffffffff ? file.size - o - 8 : size;
        if (byteRate) fmt.durationSec = dataSize / byteRate;
        break;
      }
      o += 8 + size + (size % 2);
    }
    return fmt;
  }
  if (tag === 'FORM') {
    const kind = ascii(head, 8, 4);
    let o = 12;
    while (o + 8 <= head.byteLength) {
      const id = ascii(head, o, 4);
      const size = head.getUint32(o + 4);
      if (id === 'COMM') {
        const channels = head.getUint16(o + 8);
        const frames = head.getUint32(o + 10);
        const bitDepth = head.getUint16(o + 14);
        const sampleRate = readExtended(head, o + 16);
        return { container: kind === 'AIFC' ? 'AIFF-C' : 'AIFF', channels, bitDepth, sampleRate, durationSec: sampleRate ? frames / sampleRate : undefined };
      }
      o += 8 + size + (size % 2);
    }
    return { container: 'AIFF' };
  }
  if (tag === 'fLaC') {
    // STREAMINFO is always the first metadata block.
    const b = new Uint8Array(head.buffer, 8 + 10, 8);
    const sampleRate = (b[0]! << 12) | (b[1]! << 4) | (b[2]! >> 4);
    const channels = ((b[2]! >> 1) & 0x7) + 1;
    const bitDepth = (((b[2]! & 1) << 4) | (b[3]! >> 4)) + 1;
    const total = (b[3]! & 0xf) * 2 ** 32 + ((b[4]! << 24) >>> 0) + (b[5]! << 16) + (b[6]! << 8) + b[7]!;
    return { container: 'FLAC', sampleRate, channels, bitDepth, durationSec: sampleRate ? total / sampleRate : undefined };
  }
  const ext = name.split('.').pop()?.toUpperCase() ?? 'Unknown';
  return { container: ext };
}

export async function describeFile(file: File): Promise<EngineMasterDescriptor> {
  const [header, digest] = await Promise.all([readHeader(file, file.name), sha256(file)]);
  return { fileName: file.name, byteLength: file.size, sha256: digest, ...header };
}

export function isHighResolution(d: Pick<EngineMasterDescriptor, 'sampleRate' | 'bitDepth' | 'container'>) {
  return (d.sampleRate ?? 0) >= 44100 && (d.bitDepth ?? 0) >= 24 && /WAV|AIFF|FLAC/.test(d.container);
}

export function fmtBytes(n: number) {
  return n > 1e9 ? `${(n / 1e9).toFixed(2)} GB` : `${(n / 1e6).toFixed(1)} MB`;
}

export function fmtDuration(sec?: number) {
  if (sec === undefined || !Number.isFinite(sec)) return '—';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
