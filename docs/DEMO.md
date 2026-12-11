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

Build 02 iteration (founder brief 2026-12-10). The tab bar floats at the bottom on
every screen size: tap, drag along it, or swipe the page sideways to move between
Now Playing · Collection · Marketplace · Profile. Light and dark follow your system.

| Environment | Try |
|---|---|
| Fan · Collection | A full-screen shelf. Scroll it (momentum, wheel or drag), jump with the A–Z rail (only letters you own), sort, search. **Tap a spine and it plays.** The record in the middle stands on the ledge: tap it or **draw the disc out of its sleeve** to play; **swipe it up** to look inside (drag to turn it over, swipe up to open the gatefold, down to close). The shelf remembers where you were. |
| Fan · Now Playing | The record is the screen, and you handle it: **turn it** to move through the song (let go mid-turn and it spins on), **flick it** left/right for next/previous, **up** for Lyrics · Sides · Up Next, **down** to stop or start. Tapping still works. Every song shows its lyrics or clearly says it has none. Times always add up to the song's length. On desktop the lyrics sit beside the record. |
| Fan · Marketplace | The record-store bin: flick or use the arrows to flip through Just in, First Press open, Almost gone, Coming soon, Staff picks; pull the front record out to open it. Rows below as before. |
| Fan · Release | Buy (simulated): a numbered copy, First Press while places remain, sealed on your shelf; in-app updates from that artist turn on, and the first purchase asks once about email / push (both unticked). |
| Fan · Artist page | Bio, socials (shown as handles; demo handles are fictional and not linked), records, and an **Updates** switch for artists you own. No follow button, no streaming links. |
| Fan · Profile | Artists in Your Collection, simple listening history, settings. |
| Fan · bell icon | *From Your Artists*: announcements only from artists you own records by; turned-off artists disappear. |
| Artist | Dashboard with **Social links** editor (https only; streaming services rejected), Releases & Production, New Release wizard, Analytics, Commerce. |
| Engineer (local) | Production queue, QC, engineering approval, release authorization, audit history. |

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
