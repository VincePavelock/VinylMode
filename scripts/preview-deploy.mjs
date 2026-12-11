/**
 * VinylMode — development preview deploy (Firebase Hosting PREVIEW CHANNEL only).
 *
 *   npm run preview:deploy -- --project <firebase-project-id> [--channel build-01-5] [--expires 14d] [--demo] [--dry-run]
 *
 * --demo deploys the interactive prototype (fictional data, `npm run build:demo`)
 * instead of the production app. The Engineer demo is never included.
 *
 * Guarantees:
 *  - Deploys ONLY to a temporary, expiring preview channel; never to the live
 *    channel. It never runs `firebase deploy` (which would publish live and could
 *    deploy rules).
 *  - Hosting files only: no Firestore/Storage rules, data, functions or masters.
 *  - Builds with VITE_APP_ENV=development and without the Engineer preview flag;
 *    `npm run build` fails if any Engineer code reaches the bundle.
 *  - Ships no source maps, docs or repository files — only the built app in dist/.
 *  - Pages carry <meta name="robots" content="noindex"> (non-production build).
 *
 * The deployer must be signed in (`npx firebase login`) with Firebase Hosting Admin
 * (or Editor/Owner) on the existing project. No credentials live in this repo.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};
const dryRun = args.includes('--dry-run');
const demo = args.includes('--demo');
const outDir = demo ? 'dist-demo' : 'dist';
const project = opt('project', process.env.VINYLMODE_FIREBASE_PROJECT);
const channel = opt('channel', 'founders-review');
const expires = opt('expires', '14d');

function fail(msg) {
  console.error(`\npreview-deploy: ${msg}\n`);
  process.exit(1);
}

if (!project) fail('missing --project <firebase-project-id> (or VINYLMODE_FIREBASE_PROJECT).');
if (project.startsWith('demo-')) fail(`"${project}" is the offline emulator project; pass the real development project id.`);
if (!/^[a-z0-9-]{1,36}$/.test(channel)) fail('channel must be 1–36 lowercase letters, digits or hyphens.');
if (channel === 'live') fail('refusing to deploy to the live channel. Previews only.');
if (!/^\d{1,2}[hd]$/.test(expires) || (expires.endsWith('d') && Number.parseInt(expires) > 30))
  fail('expires must be like 12h or 14d, at most 30d.');

// 1. Build as a development preview, Engineer environment excluded.
const env = { ...process.env, VITE_APP_ENV: 'development' };
delete env.VITE_ENABLE_ENGINEER_PREVIEW;
console.log(demo ? 'Building the interactive prototype (fictional data)…' : 'Building development preview…');
const build = spawnSync('npm', ['run', demo ? 'build:demo' : 'build'], { stdio: 'inherit', env });
if (build.status !== 0) fail('build failed — nothing deployed.');

// 2. Verify what would be uploaded.
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : files.push(join(d, f))));
walk(outDir);
const maps = files.filter((f) => f.endsWith('.map'));
if (maps.length) fail(`source maps present in ${outDir}/ — refusing:\n${maps.join('\n')}`);
const forbidden = files.filter((f) => /\.(wav|aiff?|flac|mp3|m4a|ogg|vynl|md)$/i.test(f));
if (forbidden.length) fail(`unexpected files in ${outDir}/ — refusing:\n${forbidden.join('\n')}`);
const html = readFileSync(`${outDir}/index.html`, 'utf8');
if (!html.includes('name="robots" content="noindex')) fail('noindex meta missing from preview build.');
if (!existsSync('firebase.json')) fail('firebase.json missing.');
console.log(`Verified ${files.length} files: no source maps, audio, docs or Engineer code; noindex set.`);

// The prototype deploys with a hosting-only config pointing at its own build folder.
let config = null;
if (demo) {
  const base = JSON.parse(readFileSync('firebase.json', 'utf8'));
  config = '.firebase-preview-demo.json';
  writeFileSync(config, JSON.stringify({ hosting: { ...base.hosting, public: outDir } }, null, 2));
}
const cmd = ['firebase', 'hosting:channel:deploy', channel, '--project', project, '--expires', expires, ...(config ? ['--config', config] : [])];
if (dryRun) {
  console.log(`\nDry run — would run: npx ${cmd.join(' ')}\n`);
  if (config) rmSync(config, { force: true });
  process.exit(0);
}

// 3. Deploy to the preview channel only.
const deploy = spawnSync('npx', cmd, { stdio: 'inherit' });
if (config) rmSync(config, { force: true });
if (deploy.status !== 0) fail('preview deploy failed.');
console.log(`\nPreview channel "${channel}" deployed to project "${project}" (expires in ${expires}).`);
