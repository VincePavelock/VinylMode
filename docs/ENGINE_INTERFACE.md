# Engine interface (application ↔ VinylCode gateway)

The commercial application never processes audio. It sends an unmodified master and
receives a finished render plus the engine's own measurements. This document is the
transport contract only: it carries no algorithms, parameters or calibration data.
Types: `src/models/engine.ts`.

## Transport

- HTTPS (plain HTTP only for `localhost`), `Authorization: Bearer <token>`.
- The gateway must allow CORS from the application origin (`http://localhost:5173`
  for `npm run showcase`).
- The token is entered at run time and kept in the browser tab's session storage. It
  is never placed in code, `.env` files the bundle reads, or the repository.

| Method | Path | Body / response |
|---|---|---|
| GET | `/v1/health` | → `{ ok, engineVersion? }` |
| POST | `/v1/jobs` | multipart: `request` (JSON `EngineJobRequest`), `master` (file) → `EngineJobStatus` |
| GET | `/v1/jobs/{id}` | → `EngineJobStatus` (`queued`, `ingesting`, `analysing`, `processing`, `rendering`, `succeeded`, `failed`) |
| GET | `/v1/jobs/{id}/manifest` | → `EngineRenderManifest` |
| GET | `/v1/jobs/{id}/render` | → rendered audio bytes |

## Manifest (`EngineRenderManifest`)

`jobId`, `engineVersion`, `profileHandle` (opaque), optional `formatProfileHandle`
(opaque), `masterSha256`, `render { fileName, sha256, … }`,
`loudness { masterLufs, renderLufs }` (engine-measured),
`audition { startSec, durationSec ≤ 30, section? }` (engine-chosen), `notes?`.

The application verifies:
- `masterSha256` equals the submitted master;
- the downloaded render hashes to `render.sha256`;
- all required fields are present.

The presentation hash binds the master hash, render hash, engine version, profile
handles and audition window. Approvals are bound to it.

## Format-dependent sonic profiles (future)

`EngineJobRequest.formatTarget { size, rpm }` is passed through untouched. If the
engine chooses a format-dependent profile, it returns `formatProfileHandle`. The
browser never interprets either and never alters audio.
