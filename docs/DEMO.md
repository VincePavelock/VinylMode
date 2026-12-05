# Interactive prototype

A fully populated, clickable demonstration of VinylMode for founder evaluation.
**Everything in it is fictional**: seven invented artists, twelve releases, a demo
collector's shelf, simulated purchases and illustrative analytics. Nothing is a real
sale, ownership record, First Press award or statistic.

## Open it

```bash
npm install
npm run demo            # Fan + Artist → http://localhost:5173
npm run demo:engineer   # adds the Engineer demo (local only)
```

A static build for sharing: `npm run build:demo` → `dist-demo/` (relative paths,
hash routing, no Engineer code, `noindex`). It runs from any static host.

Use **Reset demo** in the top strip to return to the starting state. State is kept
in this browser's localStorage only.

## What to try

| Environment | Try |
|---|---|
| Fan · Collection | Pull a record from the shelf (spines or face-out), flip the sleeve, slide the record out, read liner notes / credits / lyrics / provenance, unseal and play. Search, filter (First Press, sealed, formats), sort. Mute an artist under *Artists in Your Collection*. |
| Fan · bell icon | *From Your Artists*: announcements only from artists you own records by; muted artists disappear. |
| Fan · Marketplace | Featured, new, First Press still open, almost gone, upcoming and pre-orders, used copies (First Press travels with a used copy), artist pages (no follow button). |
| Fan · Release | Choose an edition, buy (simulated): you get the next numbered copy, a First Press mark while places remain, and it lands sealed on your shelf. |
| Fan · Now Playing | Turntable with spinning record and album label; drag the tonearm onto the record to drop the needle anywhere on the side, lift it to stop. Original / VinylMode toggle, tracks, progress, volume, mini-player across pages. |
| Artist | Dashboard, Releases & Production (13 stages per recording, 30-second audition, artist approval, new-master request), New Release wizard (details → masters → editions → artwork → production → audition & approval → schedule), Analytics with date range and release filters, Commerce. |
| Engineer (local) | Production queue, master specs, QC, record engineering approval, request a new master, release authorization (needs both approvals on every recording), audit history. Approvals made here appear in the Artist demo and vice versa. |

## Boundaries

- **Audio:** simple music generated live from oscillators. It does not model or
  approximate vinyl. **Original and VinylMode play identical audio** in the
  prototype, and the player says so.
- **Artwork:** generated SVG designs; no image files, nothing licensed.
- **Engine:** referenced only by a placeholder version label. No processing occurs.
- **Isolation:** all code is in `src/demo/`, loaded only with `VITE_DEMO=true`.
  The production build contains none of it (checked on every `npm run build`).
- To remove the prototype: delete `src/demo/`, `docs/DEMO.md`, the `VITE_DEMO`
  branch in `src/main.tsx`, the three `demo` scripts and the guardrail test for it.
