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

## Checks

```bash
npm run typecheck
npm test
npm run build
npm run smoke        # with the dev server running
```

## Docs

- [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) — Firestore schema
- [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md) — what is built vs. proposed
