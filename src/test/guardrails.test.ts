/**
 * Repository guardrails: no mock catalogue data, no audio processing code, no
 * secrets. These run on the source tree so violations fail CI, not review.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(__dirname, '..', '..');
const SCAN_DIRS = ['src', 'public', 'index.html'];

function walk(p: string): string[] {
  const st = statSync(p);
  if (st.isFile()) return [p];
  return readdirSync(p).flatMap((f) => walk(join(p, f)));
}

const files = SCAN_DIRS.flatMap((d) => walk(join(ROOT, d))).filter(
  (f) => !f.endsWith('guardrails.test.ts'),
);

describe('guardrails', () => {
  it('contains no Web Audio processing or DSP primitives', () => {
    const banned = /\b(AudioWorklet|OfflineAudioContext|ConvolverNode|BiquadFilterNode|WaveShaperNode|createConvolver|createBiquadFilter|createWaveShaper|impulse[_ ]?response)\b/i;
    const hits = files.filter((f) => banned.test(readFileSync(f, 'utf8')));
    expect(hits.map((f) => relative(ROOT, f))).toEqual([]);
  });

  it('contains no audio files', () => {
    const audio = files.filter((f) => /\.(wav|aiff?|flac|mp3|m4a|ogg|opus|vynl)$/i.test(f));
    expect(audio).toEqual([]);
  });

  it('contains no seeded mock catalogue data', () => {
    const banned = /\b(mockReleases|fakeReleases|sampleReleases|seedReleases|lorem ipsum)\b/i;
    const hits = files.filter((f) => banned.test(readFileSync(f, 'utf8')));
    expect(hits.map((f) => relative(ROOT, f))).toEqual([]);
  });

  it('keeps the interactive prototype isolated in src/demo', () => {
    // Only the entry point may reference the demo, and only behind the VITE_DEMO flag.
    const outside = files.filter((f) => !relative(ROOT, f).startsWith(join('src', 'demo')) && /from ['"].*\/demo\/|import\(['"].*\/demo\//.test(readFileSync(f, 'utf8')));
    expect(outside.map((f) => relative(ROOT, f))).toEqual([join('src', 'main.tsx')]);
    expect(readFileSync(join(ROOT, 'src', 'main.tsx'), 'utf8')).toMatch(/import\.meta\.env\.VITE_DEMO === 'true'/);
  });

  it('keeps the VinylMode 3.0 private demonstration isolated in src/showcase', () => {
    const outside = files.filter((f) => !relative(ROOT, f).startsWith(join('src', 'showcase')) && /from ['"].*\/showcase\/|import\(['"].*\/showcase\//.test(readFileSync(f, 'utf8')));
    expect(outside.map((f) => relative(ROOT, f))).toEqual([join('src', 'main.tsx')]);
    expect(readFileSync(join(ROOT, 'src', 'main.tsx'), 'utf8')).toMatch(/import\.meta\.env\.VITE_SHOWCASE === 'true'/);
    // The Engineering environment inside it is local-only.
    const app = readFileSync(join(ROOT, 'src', 'showcase', 'ShowcaseApp.tsx'), 'utf8');
    expect(app).toMatch(/import\.meta\.env\.DEV && import\.meta\.env\.VITE_ENABLE_ENGINEER_PREVIEW === 'true'\s*\?\s*lazy\(\(\) => import\('\.\/engineer\/EngineerShowcase'\)\)/);
  });

  it('never commits artist packs or real artist assets', () => {
    const pack = files.filter((f) => /artist\.json$|\.(jpe?g|png|tiff?|heic|webp)$/i.test(f) && !/favicon/.test(f));
    expect(pack.map((f) => relative(ROOT, f))).toEqual([]);
  });

  it('contains no private keys or service-account credentials', () => {
    const banned = /(-----BEGIN [A-Z ]*PRIVATE KEY-----|"type":\s*"service_account"|AIza[0-9A-Za-z_-]{35})/;
    const hits = files.filter((f) => banned.test(readFileSync(f, 'utf8')));
    expect(hits.map((f) => relative(ROOT, f))).toEqual([]);
  });
});
