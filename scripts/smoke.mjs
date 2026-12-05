/**
 * Browser smoke test: visits every route at mobile and desktop sizes, fails on
 * any console error, page error or failed request, checks required copy, and
 * exercises "Browse the Marketplace" and the primary navigation.
 *
 * Usage: start the app (npm run dev), then: node scripts/smoke.mjs [baseUrl] [screenshotDir]
 * Engineer preview: start `npm run dev:engineer`, then add ENGINEER=1 to the environment.
 * Uses the Playwright installation available on the machine.
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');

const BASE = process.argv[2] ?? 'http://localhost:5173';
const SHOTS = process.argv[3];
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const COPY = {
  collection: 'Your shelf is empty — discover your first record in the Marketplace.',
  marketplace: 'Nothing here yet — releases appear as artists publish them.',
  profile: 'No records yet — your collection stats will appear here once you own your first vinyl.',
  artist: "You haven't published anything yet — upload your first release to get started.",
};

const ROUTES = [
  ['/', COPY.collection],
  ['/marketplace', COPY.marketplace],
  ['/player', 'Now Playing'],
  ['/profile', COPY.profile],
  ['/artist', COPY.artist],
  ['/artist/releases', COPY.artist],
  ['/artist/upload', 'Upload a Release'],
  ['/artist/analytics', 'Analytics'],
  ['/artist/commerce', 'Commerce'],
  ['/artist/settings', 'Settings'],
];

const ENGINEER = process.env.ENGINEER === '1';
if (ENGINEER) {
  ROUTES.push(
    ['/engineer', 'Production Control'],
    ['/engineer/queue', 'No ingestion or processing jobs yet.'],
    ['/engineer/reviews', 'No recordings are awaiting engineering review.'],
    ['/engineer/releases', 'No releases are awaiting authorization.'],
    ['/engineer/engine', 'No engine versions are registered yet.'],
    ['/engineer/audit', 'No production activity has been recorded yet.'],
  );
} else {
  // Without the local preview flag the Engineer environment must not exist.
  ROUTES.push(['/engineer', "We couldn't find that page."]);
}

const VIEWPORTS = {
  mobile: { ...devices['iPhone 13'] },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
};

const failures = [];
const browser = await chromium.launch();

for (const [vpName, ctxOpts] of Object.entries(VIEWPORTS)) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => errors.push(`requestfailed: ${r.url()}`));

  for (const [path, text] of ROUTES) {
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    const visible = await page
      .locator('main')
      .getByText(text, { exact: false })
      .first()
      .waitFor({ state: 'visible', timeout: 5000 })
      .then(() => true, () => false);
    if (!visible) failures.push(`[${vpName}] ${path}: expected text not visible: ${text}`);
    if (SHOTS) {
      const name = (path === '/' ? 'collection' : path.slice(1).replaceAll('/', '-'));
      await page.screenshot({ path: `${SHOTS}/${vpName}-${name}.png`, fullPage: true });
    }
  }

  // Browse the Marketplace button.
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.getByRole('link', { name: 'Browse the Marketplace' }).click();
  await page.waitForURL('**/marketplace');
  const landed = await page
    .getByText(COPY.marketplace)
    .waitFor({ state: 'visible', timeout: 5000 })
    .then(() => true, () => false);
  if (!landed)
    failures.push(`[${vpName}] Browse the Marketplace did not land on Marketplace`);

  // Primary navigation via the visible nav for this viewport.
  const nav = page.locator('nav[aria-label="Primary"]:visible');
  for (const [label, expected] of [
    ['Collection', '/'],
    ['Marketplace', '/marketplace'],
    ['Now Playing', '/player'],
    ['Profile', '/profile'],
  ]) {
    await nav.getByRole('link', { name: label }).click();
    await page.waitForURL((u) => new URL(u).pathname === expected);
  }

  // Navigate to the Artist app and back.
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  if (vpName === 'desktop') {
    await page.getByRole('link', { name: 'For Artists' }).click();
    await page.waitForURL('**/artist');
    await page.getByRole('link', { name: 'VinylMode for fans' }).click();
    await page.waitForURL((u) => new URL(u).pathname === '/');
  }

  // Horizontal overflow check.
  for (const [path] of ROUTES) {
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) failures.push(`[${vpName}] ${path}: horizontal overflow ${overflow}px`);
  }

  failures.push(...errors.map((e) => `[${vpName}] ${e}`));
  await ctx.close();
}

await browser.close();
if (failures.length) {
  console.error('SMOKE FAILED\n' + failures.join('\n'));
  process.exit(1);
}
console.log(`SMOKE PASSED — ${ROUTES.length} routes × ${Object.keys(VIEWPORTS).length} viewports, no console errors.`);
