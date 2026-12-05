/**
 * Verifies the production bundle contains no internal Engineer environment code.
 * Run after `vite build` (part of `npm run build`).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = join(process.cwd(), 'dist', 'assets');
const markers = ['Production Control', 'EngineerApp', 'Release Authorization', 'engineering staff only', 'Engine Versions'];
const hits = [];
for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
  const src = readFileSync(join(dir, f), 'utf8');
  for (const m of markers) if (src.includes(m)) hits.push(`${f}: "${m}"`);
}
if (hits.length) {
  console.error('Engineer environment code found in production bundle:\n' + hits.join('\n'));
  process.exit(1);
}
console.log('Bundle check passed: no Engineer environment code in production build.');
