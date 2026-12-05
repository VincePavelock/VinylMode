# VinylMode

Commercial application for VinylMode Fan and VinylMode Artist.
Read [`CLAUDE.md`](CLAUDE.md) before contributing.

## Run locally

Requires Node.js 20+.

```bash
npm install
npm run dev          # http://localhost:5173
```

The app runs without Firebase configured (empty states only). To connect Firebase,
copy `.env.example` to `.env.local` and fill in the web app config from the Firebase
console. To use local emulators instead, set `VITE_USE_FIREBASE_EMULATORS=true` and run
`firebase emulators:start` (requires the Firebase CLI and Java).

## Interactive prototype

```bash
npm run demo         # fully populated demo with fictional data → http://localhost:5173
```

See [`docs/DEMO.md`](docs/DEMO.md).

## VinylMode 3.0 private demonstration

```bash
npm run showcase     # real artist files loaded from your Mac → http://localhost:5173
```

See [`docs/SHOWCASE.md`](docs/SHOWCASE.md). Never deployed.

## Checks

```bash
npm run typecheck
npm test
npm run test:rules   # security rules against local Firebase emulators (needs Java)
npm run build        # also verifies no Engineer code is in the production bundle
npm run smoke        # with the dev server running
```

The internal VinylMode Engineer environment exists only in a local preview:
`npm run dev:engineer`, then open http://localhost:5173/engineer.

## Docs

- [`docs/DEVELOPMENT_CHECKLIST.md`](docs/DEVELOPMENT_CHECKLIST.md) — current position, next steps, owed decisions
- [`docs/REVIEW.md`](docs/REVIEW.md) — every route, local review and shared preview workflow
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — three environments, permissions, production workflow, First Press, artist connections, open decisions
- [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) — Firestore schema
- [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md) — what is built vs. proposed
- [`docs/SECURITY_ADVISORIES.md`](docs/SECURITY_ADVISORIES.md) — dependency audit and recommendations
