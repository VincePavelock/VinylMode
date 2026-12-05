/**
 * Bundle checks, run after every build.
 *  - Production build (`dist/`): no Engineer environment code, no interactive-prototype code and no
 *    VinylMode 3.0 private-demonstration (showcase) code.
 *  - Demo build (`--demo`, `dist-demo/`): no Engineer environment code (the Engineer demo is local-only).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const demo = process.argv.includes('--demo');
const dir = join(process.cwd(), demo ? 'dist-demo' : 'dist', 'assets');
const engineer = ['Production Control', 'EngineerApp', 'EngineerDemo', 'Release Authorization', 'engineering staff only', 'Engine Versions'];
const prototype = ['Interactive prototype', 'vinylmode-demo-v1', 'Juniper Hale', 'DemoSynth'];
const showcase = ['vinylmode-showcase-v3', 'vinylmode.artist-pack', 'Private demonstration', 'EngineerShowcase'];
const markers = demo ? [...engineer, ...showcase] : [...engineer, ...prototype, ...showcase];
const hits = [];
for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
  const src = readFileSync(join(dir, f), 'utf8');
  for (const m of markers) if (src.includes(m)) hits.push(`${f}: "${m}"`);
}
if (hits.length) {
  console.error(`Forbidden code found in the ${demo ? 'demo' : 'production'} bundle:\n` + hits.join('\n'));
  process.exit(1);
}
console.log(demo
  ? 'Bundle check passed: demo build contains no Engineer environment code.'
  : 'Bundle check passed: no Engineer environment or prototype code in production build.');
