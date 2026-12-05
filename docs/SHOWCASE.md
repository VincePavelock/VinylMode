# VinylMode 3.0 — private demonstration

A working Artist → Engineering → Fan journey with **real audio loaded locally**. It
runs only on the founders' Macs and is never deployed. Prototype v2 (`npm run demo`)
is unchanged.

## Open it

```bash
npm install          # once
npm run showcase     # http://localhost:5173 (Artist, Engineering, Fan)
```

Use Chrome. Everything you load stays in that browser on that Mac (IndexedDB).
**Clear** in the top bar removes it.

## The seven steps

1. **Recognise:** open the artist pack folder. VinylMode shows the profile, catalogue
   and recording, then the artist confirms identity and rights.
2. **Master:** use the master found in the pack, or choose one. It is fingerprinted
   (SHA-256) and never modified.
3. **VinylCode** (Engineering): submit to the live engine gateway, or import a genuine
   render by **manual transfer**. Each render is labelled with how it arrived.
4. **Review** (Engineering): specs, hashes and engine-measured loudness, plus
   synchronised full-length A/B. Approval is bound to the presentation hash.
5. **Audition** (Artist): the Ruby Red reference disc plays the engine-chosen
   30-second passage, synchronised and loudness-matched. The artist approves or
   requests changes.
6. **Edition** (Artist): confirm the recommended authentic edition, or design an
   alternative in the Edition Studio (PRYSM, solid, translucent, marble, splatter,
   split; 7/10/12-inch; 33⅓/45/78 RPM). Engineering then authorises the release.
7. **Fan:** an invited listener enters, adds demonstration copy No. 0001 (not a sale,
   not reportable) and plays it. Speed changes are visual only; audio always plays at
   true pitch and tempo.

## Artist pack (kept on your Mac, never committed)

A folder containing `artist.json`, the authorised artwork and, optionally, the master.
Keep it outside the repository; `artist-packs/` and `artist.json` are git-ignored.

```json
{
  "schema": "vinylmode.artist-pack/1",
  "artist": { "id": "…", "name": "…", "bio": "…", "photo": "photo.jpg" },
  "authority": {
    "identityVerified": true, "recordingAuthority": true,
    "artworkRights": true, "distributionRights": true,
    "attestedBy": "…", "attestedOn": "YYYY-MM-DD"
  },
  "recordings": [
    { "id": "rec", "title": "…", "isrc": "…", "durationSec": 0, "writers": ["…"], "producers": ["…"], "credits": "…" }
  ],
  "catalog": [
    {
      "id": "album", "title": "…", "year": 0, "format": "album", "artwork": "album.jpg",
      "recordings": ["rec"],
      "physicalEditions": [
        { "name": "…", "size": 12, "rpm": 33,
          "material": { "kind": "translucent", "color": "#RRGGBB", "translucency": 0.5, "finish": "gloss" } }
      ]
    }
  ],
  "demonstration": {
    "recording": "rec", "title": "…", "format": "single",
    "artwork": "single.jpg", "basedOn": "album", "master": "master.wav"
  }
}
```

Material `kind`: `solid`, `translucent`, `marble`, `splatter`, `split` (each with
`color`, and `second` where relevant) or `prysm` (`dominant`, `spectralBias` −1…1,
`saturation`, `translucency`, `finish`). The first physical edition of the `basedOn`
release is recommended as a 7-inch, 45 RPM demonstration single.

## Engine

Live: the gateway URL and access token are entered in Engineering → VinylCode
processing. The token is held for that browser tab only. Contract:
[`ENGINE_INTERFACE.md`](ENGINE_INTERFACE.md).

Manual transfer: the rendered file plus the engine's manifest JSON (or the same fields
typed in). The import is refused if hashes do not match.

## Boundaries

- No audio processing or measurement in this application. Loudness matching applies
  one fixed gain per file from engine-measured values (attenuation only).
- Artist files never enter the repository. Real artist data is never deployed.
- Engineering is compiled in only for `npm run showcase` (DEV + engineer flag).
- Local confirmations stand in for server-side identity and rights verification,
  which production releases will require.
