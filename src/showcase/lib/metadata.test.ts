import { describeLink, guessFromFileName, parseId3, readEmbeddedMetadata } from './metadata';

const enc = (s: string) => new TextEncoder().encode(s);

function id3(frames: [string, Uint8Array][]): Uint8Array {
  const body = frames.flatMap(([id, data]) => {
    const h = new Uint8Array(10);
    h.set(enc(id), 0);
    new DataView(h.buffer).setUint32(4, data.length);
    return [h, data];
  });
  const size = body.reduce((n, b) => n + b.length, 0);
  const head = new Uint8Array([0x49, 0x44, 0x33, 3, 0, 0, (size >> 21) & 0x7f, (size >> 14) & 0x7f, (size >> 7) & 0x7f, size & 0x7f]);
  return concat([head, ...body]);
}

function concat(parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

const text = (s: string) => concat([new Uint8Array([3]), enc(s)]);

function chunk(id: string, data: Uint8Array) {
  const h = new Uint8Array(8);
  h.set(enc(id), 0);
  new DataView(h.buffer).setUint32(4, data.length, true);
  return concat([h, data, data.length % 2 ? new Uint8Array(1) : new Uint8Array(0)]);
}

function wav(extra: Uint8Array[]) {
  const fmt = new Uint8Array(16);
  const v = new DataView(fmt.buffer);
  v.setUint16(0, 1, true); v.setUint16(2, 2, true); v.setUint32(4, 48000, true); v.setUint32(8, 288000, true); v.setUint16(12, 6, true); v.setUint16(14, 24, true);
  const body = concat([enc('WAVE'), chunk('fmt ', fmt), chunk('data', new Uint8Array(600)), ...extra]);
  const head = concat([enc('RIFF'), new Uint8Array(4)]);
  new DataView(head.buffer).setUint32(4, body.length, true);
  return new Blob([concat([head, body])]);
}

describe('embedded metadata', () => {
  it('reads ID3 text frames and artwork', () => {
    const t = parseId3(id3([['TIT2', text('Song')], ['TPE1', text('Someone')], ['TSRC', text('USABC2600001')], ['APIC', concat([new Uint8Array([0]), enc('image/png\0'), new Uint8Array([3]), enc('\0'), new Uint8Array([137, 80, 78, 71])])]]));
    expect(t.title).toBe('Song');
    expect(t.artist).toBe('Someone');
    expect(t.isrc).toBe('USABC2600001');
    expect(t.artwork?.type).toBe('image/png');
    expect(t.artwork?.size).toBe(4);
  });

  it('reads RIFF INFO after the audio data, and id3 chunks', async () => {
    const info = concat([enc('INFO'), chunk('INAM', enc('Title Here\0')), chunk('IART', enc('Artist Here\0'))]);
    const m = await readEmbeddedMetadata(wav([chunk('LIST', info), chunk('id3 ', id3([['TALB', text('Album Here')]]))]));
    expect(m).toMatchObject({ title: 'Title Here', artist: 'Artist Here', album: 'Album Here' });
    expect(m.sources).toEqual(['RIFF INFO tags', 'ID3 tags']);
  });

  it('reports nothing for an ordinary WAV, without inventing values', async () => {
    const m = await readEmbeddedMetadata(wav([]));
    expect(m).toEqual({ sources: [] });
  });

  it('guesses only from a clear "Artist - Title" file name', () => {
    expect(guessFromFileName('Someone - My Song (Master 24-96).wav')).toEqual({ artist: 'Someone', title: 'My Song' });
    expect(guessFromFileName('my_song_final.wav')).toEqual({ title: 'my song' });
    expect(guessFromFileName('Track 01.wav')).toEqual({ title: undefined });
  });

  it('names a release link service without fetching it', () => {
    expect(describeLink('https://open.spotify.com/album/x')?.service).toBe('Spotify');
    expect(describeLink('Someone')).toBeNull();
  });
});
