/**
 * Reads descriptive metadata embedded in a master: RIFF INFO and ID3 (WAV), NAME/AUTH
 * and ID3 (AIFF), Vorbis comments and PICTURE (FLAC). Tags and artwork only; the
 * audio itself is never read here.
 */

export interface EmbeddedMetadata {
  title?: string;
  artist?: string;
  album?: string;
  isrc?: string;
  year?: string;
  genre?: string;
  artwork?: Blob;
  /** Where values were found, for honest attribution in the UI. */
  sources: string[];
}

type Tags = Omit<EmbeddedMetadata, 'sources'>;

const MAX_CHUNK = 32 * 1024 * 1024;

async function bytes(file: Blob, start: number, len: number): Promise<DataView> {
  return new DataView(await file.slice(start, start + len).arrayBuffer());
}

function ascii(v: DataView, o: number, n: number) {
  let s = '';
  for (let i = 0; i < n && o + i < v.byteLength; i++) s += String.fromCharCode(v.getUint8(o + i));
  return s;
}

function clean(s: string | undefined): string | undefined {
  const t = s?.replace(/\0+$/g, '').replace(/\0/g, ' ').trim();
  return t ? t : undefined;
}

function merge(into: Tags, from: Tags) {
  (Object.keys(from) as (keyof Tags)[]).forEach((k) => {
    if (into[k] === undefined && from[k] !== undefined) (into as Record<string, unknown>)[k] = from[k];
  });
}

/* ---------- ID3v2 ---------- */

function decodeText(enc: number, b: Uint8Array): string {
  try {
    if (enc === 0) return new TextDecoder('latin1').decode(b);
    if (enc === 1) return new TextDecoder('utf-16').decode(b);
    if (enc === 2) return new TextDecoder('utf-16be').decode(b);
    return new TextDecoder('utf-8').decode(b);
  } catch {
    return '';
  }
}

function terminator(enc: number, b: Uint8Array, from: number): number {
  if (enc === 1 || enc === 2) {
    for (let i = from; i + 1 < b.length; i += 2) if (b[i] === 0 && b[i + 1] === 0) return i;
    return b.length;
  }
  const i = b.indexOf(0, from);
  return i < 0 ? b.length : i;
}

export function parseId3(buf: Uint8Array): Tags {
  const out: Tags = {};
  if (buf.length < 10 || buf[0] !== 0x49 || buf[1] !== 0x44 || buf[2] !== 0x33) return out;
  const ver = buf[3]!;
  const syncsafe = (o: number) => (buf[o]! << 21) | (buf[o + 1]! << 14) | (buf[o + 2]! << 7) | buf[o + 3]!;
  const size = syncsafe(6);
  let o = 10;
  if (buf[5]! & 0x40) o += ver === 4 ? syncsafe(10) : ((buf[10]! << 24) | (buf[11]! << 16) | (buf[12]! << 8) | buf[13]!) + 4;
  const end = Math.min(buf.length, 10 + size);
  while (o + 10 <= end) {
    const id = String.fromCharCode(buf[o]!, buf[o + 1]!, buf[o + 2]!, buf[o + 3]!);
    if (!/^[A-Z0-9]{4}$/.test(id)) break;
    const fs = ver === 4 ? syncsafe(o + 4) : ((buf[o + 4]! << 24) | (buf[o + 5]! << 16) | (buf[o + 6]! << 8) | buf[o + 7]!) >>> 0;
    const body = buf.subarray(o + 10, Math.min(end, o + 10 + fs));
    o += 10 + fs;
    if (!body.length) continue;
    const enc = body[0]!;
    const text = () => clean(decodeText(enc, body.subarray(1)).split('\0')[0]);
    switch (id) {
      case 'TIT2': out.title ??= text(); break;
      case 'TPE1': out.artist ??= text(); break;
      case 'TALB': out.album ??= text(); break;
      case 'TSRC': out.isrc ??= text(); break;
      case 'TYER':
      case 'TDRC': out.year ??= text()?.slice(0, 4); break;
      case 'TCON': out.genre ??= text()?.replace(/^\(\d+\)/, ''); break;
      case 'APIC': {
        if (out.artwork) break;
        const mimeEnd = body.indexOf(0, 1);
        const mime = new TextDecoder('latin1').decode(body.subarray(1, mimeEnd)) || 'image/jpeg';
        const descEnd = terminator(enc, body, mimeEnd + 2);
        const start = descEnd + (enc === 1 || enc === 2 ? 2 : 1);
        if (start < body.length) out.artwork = new Blob([body.slice(start)], { type: mime.includes('/') ? mime : `image/${mime.toLowerCase()}` });
        break;
      }
    }
  }
  return out;
}

/* ---------- containers ---------- */

const INFO: Record<string, keyof Tags> = { INAM: 'title', IART: 'artist', IPRD: 'album', ICRD: 'year', IGNR: 'genre', ISRC: 'isrc' };

function parseInfo(v: DataView): Tags {
  const out: Tags = {};
  let o = 4; // after "INFO"
  while (o + 8 <= v.byteLength) {
    const id = ascii(v, o, 4);
    const size = v.getUint32(o + 4, true);
    const key = INFO[id];
    if (key && key !== 'artwork') {
      const raw = new Uint8Array(v.buffer, v.byteOffset + o + 8, Math.min(size, v.byteLength - o - 8));
      let s: string;
      try {
        s = new TextDecoder('utf-8', { fatal: true }).decode(raw);
      } catch {
        s = new TextDecoder('latin1').decode(raw);
      }
      const val = clean(s);
      if (val) (out as Record<string, string>)[key] = key === 'year' ? val.slice(0, 4) : val;
    }
    o += 8 + size + (size % 2);
  }
  return out;
}

async function readRiff(file: Blob, sources: string[]): Promise<Tags> {
  const out: Tags = {};
  let o = 12;
  for (let n = 0; n < 512 && o + 8 <= file.size; n++) {
    const h = await bytes(file, o, 12);
    const id = ascii(h, 0, 4);
    let size = h.getUint32(4, true);
    if (id === 'data' && size === 0xffffffff) size = file.size - o - 8; // RF64
    if (id === 'LIST' && ascii(h, 8, 4) === 'INFO' && size < MAX_CHUNK) {
      const t = parseInfo(await bytes(file, o + 8, size));
      if (Object.keys(t).length) sources.push('RIFF INFO tags');
      merge(out, t);
    } else if ((id === 'id3 ' || id === 'ID3 ') && size < MAX_CHUNK) {
      const t = parseId3(new Uint8Array(await file.slice(o + 8, o + 8 + size).arrayBuffer()));
      if (Object.keys(t).length) sources.push('ID3 tags');
      merge(out, t);
    }
    o += 8 + size + (size % 2);
  }
  return out;
}

async function readAiff(file: Blob, sources: string[]): Promise<Tags> {
  const out: Tags = {};
  let o = 12;
  for (let n = 0; n < 512 && o + 8 <= file.size; n++) {
    const h = await bytes(file, o, 8);
    const id = ascii(h, 0, 4);
    const size = h.getUint32(4);
    if ((id === 'NAME' || id === 'AUTH') && size < 65536) {
      const val = clean(new TextDecoder('latin1').decode(await file.slice(o + 8, o + 8 + size).arrayBuffer()));
      if (val) {
        merge(out, id === 'NAME' ? { title: val } : { artist: val });
        sources.push('AIFF text chunks');
      }
    } else if ((id === 'ID3 ' || id === 'id3 ') && size < MAX_CHUNK) {
      const t = parseId3(new Uint8Array(await file.slice(o + 8, o + 8 + size).arrayBuffer()));
      if (Object.keys(t).length) sources.push('ID3 tags');
      merge(out, t);
    }
    o += 8 + size + (size % 2);
  }
  return out;
}

const VORBIS: Record<string, keyof Tags> = { TITLE: 'title', ARTIST: 'artist', ALBUM: 'album', ISRC: 'isrc', DATE: 'year', GENRE: 'genre' };

async function readFlac(file: Blob, sources: string[]): Promise<Tags> {
  const out: Tags = {};
  let o = 4;
  for (let n = 0; n < 128; n++) {
    const h = await bytes(file, o, 4);
    if (h.byteLength < 4) break;
    const last = (h.getUint8(0) & 0x80) !== 0;
    const type = h.getUint8(0) & 0x7f;
    const size = (h.getUint8(1) << 16) | (h.getUint8(2) << 8) | h.getUint8(3);
    if ((type === 4 || type === 6) && size < MAX_CHUNK) {
      const v = await bytes(file, o + 4, size);
      if (type === 4) {
        let p = 0;
        const vlen = v.getUint32(p, true);
        p += 4 + vlen;
        const count = v.getUint32(p, true);
        p += 4;
        const dec = new TextDecoder('utf-8');
        for (let i = 0; i < count && p + 4 <= v.byteLength; i++) {
          const len = v.getUint32(p, true);
          const s = dec.decode(new Uint8Array(v.buffer, v.byteOffset + p + 4, Math.min(len, v.byteLength - p - 4)));
          p += 4 + len;
          const eq = s.indexOf('=');
          const key = VORBIS[s.slice(0, eq).toUpperCase()];
          const val = clean(s.slice(eq + 1));
          if (key && key !== 'artwork' && val && out[key] === undefined) (out as Record<string, string>)[key] = key === 'year' ? val.slice(0, 4) : val;
        }
        sources.push('FLAC tags');
      } else if (!out.artwork) {
        let p = 4;
        const mlen = v.getUint32(p);
        const mime = new TextDecoder('latin1').decode(new Uint8Array(v.buffer, v.byteOffset + p + 4, mlen));
        p += 4 + mlen;
        p += 4 + v.getUint32(p); // description
        p += 16; // width, height, depth, colours
        const dlen = v.getUint32(p);
        out.artwork = new Blob([new Uint8Array(v.buffer, v.byteOffset + p + 4, dlen).slice()], { type: mime || 'image/jpeg' });
        sources.push('FLAC artwork');
      }
    }
    o += 4 + size;
    if (last) break;
  }
  return out;
}

export async function readEmbeddedMetadata(file: Blob): Promise<EmbeddedMetadata> {
  const sources: string[] = [];
  let tags: Tags = {};
  try {
    const tag = ascii(await bytes(file, 0, 4), 0, 4);
    if (tag === 'RIFF' || tag === 'RF64') tags = await readRiff(file, sources);
    else if (tag === 'FORM') tags = await readAiff(file, sources);
    else if (tag === 'fLaC') tags = await readFlac(file, sources);
  } catch {
    /* unreadable tags are not an error: the artist enters details instead */
  }
  if (tags.artwork) sources.push('embedded artwork');
  return { ...tags, sources: [...new Set(sources)] };
}

/** "Artist - Title (Master 24-96).wav" → likely artist and title. Clearly a guess. */
export function guessFromFileName(name: string): { artist?: string; title?: string } {
  const base = name
    .replace(/\.[^.]+$/, '')
    .replace(/[_]+/g, ' ')
    .replace(/[([](?:[^)\]]*?(?:master|mix|final|v\d|\d+\s*-?\s*bit|\d+\s*k(?:hz)?|24|96|48|44)[^)\]]*)[)\]]/gi, '')
    .replace(/\b(final|master(ed)?|mix|v\d+|\d{2,3}k|\d{2}bit|24-?96|24-?48|16-?44)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  const generic = (s: string) => /^(track|audio|untitled|bounce|master|mix|song|final|export|new recording)\s*\d*$/i.test(s) || /^\d+$/.test(s);
  const parts = base.split(/\s+[-–—]\s+/);
  if (parts.length >= 2) {
    const title = parts.slice(1).join(' - ').trim();
    return { artist: parts[0]!.trim() || undefined, title: title && !generic(title) ? title : undefined };
  }
  return { title: base && !generic(base) ? base : undefined };
}

const PLATFORMS: [RegExp, string][] = [
  [/(^|\.)spotify\.com$/, 'Spotify'],
  [/(^|\.)music\.apple\.com$/, 'Apple Music'],
  [/(^|\.)bandcamp\.com$/, 'Bandcamp'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'],
  [/(^|\.)tidal\.com$/, 'TIDAL'],
  [/(^|\.)deezer\.com$/, 'Deezer'],
  [/(^|\.)soundcloud\.com$/, 'SoundCloud'],
  [/(^|\.)discogs\.com$/, 'Discogs'],
  [/(^|\.)musicbrainz\.org$/, 'MusicBrainz'],
];

/** Identifies a release link's service without contacting it. */
export function describeLink(text: string): { url: string; service: string } | null {
  try {
    const u = new URL(text.trim());
    if (!/^https?:$/.test(u.protocol)) return null;
    const host = u.hostname.toLowerCase();
    const service = PLATFORMS.find(([re]) => re.test(host))?.[1] ?? host.replace(/^www\./, '');
    return { url: u.toString(), service };
  } catch {
    return null;
  }
}
