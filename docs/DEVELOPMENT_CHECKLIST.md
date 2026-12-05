# Development checklist

The persistent to-do list. Update it in the same commit as the work it tracks.
A new session should read, in order: `CLAUDE.md` → this file →
`docs/IMPLEMENTATION_STATUS.md` → `docs/ARCHITECTURE.md`.

## Current position

- **Branch:** `claude/intelligent-bell-c7g0kt` (also the GitHub default branch until `main` exists).
- **Completed:** Build 01, Addendum 001, Addendum 002, Build 01.5 (visual review and preview tooling), Interactive prototype (`docs/DEMO.md`), VinylMode 3.0 private demonstration (`docs/SHOWCASE.md`).
- **Next:** founders run the 3.0 demonstration with Devin's real pack; then Build 02A (Artist backend). **Do not start until the founders approve.**

## High priority — founders

- [ ] **Make the GitHub repository private.** It is temporarily public by founder
      authorization (2026-12-05); this is an exception, not policy. GitHub →
      Settings → General → Danger Zone → Change visibility → Private.
- [ ] **Verify collaborator access** after it is private: Settings → Collaborators.
      Both founders, least privilege. Then confirm Claude Code still has access.
- [ ] Until it is private: **add no further confidential material** to the repository
      (credentials, financial terms, partner/label names, unreleased-music details,
      engine/DSP details, Luminate correspondence, private artist data).

## Preview setup — founders

- [ ] Provide the existing Firebase **project ID** (no new project).
- [ ] Confirm **Hosting is initialised** on it (Build → Hosting → Get started).
- [ ] Confirm who deploys previews and that they hold **Firebase Hosting Admin** (or Editor/Owner).
- [ ] Run the first preview: `npm run preview:deploy -- --project <id> --channel build-01-5` (see `docs/REVIEW.md`).
- [ ] Do **not** enable Firebase Hosting's GitHub integration.

## Decisions owed (details in `docs/ARCHITECTURE.md` §9)

- [ ] D1 Engineer deployment model (02B)
- [ ] D2 Data-model deviations from the Dec 4 spec (02A)
- [ ] D3 Engineering role tiers (02B)
- [ ] D4–D9 First Press policy: pre-orders, variants, promo copies, refunds, territories, multi-copy buyers (02A/08)
- [ ] D10 Do gifts/promo copies create artist connections? (08/10)
- [ ] D11 In-app notifications on by default? (07)
- [ ] D12 Notification attribution window (02C)
- [ ] D13 Analytics minimum cohort and fan-identity consent (02C)
- [ ] Founders' visual review of Build 01.5 screenshots / preview
- [ ] Founders explore the interactive prototype (`npm run demo`) and record creative decisions

## VinylMode 3.0 — founders / engine track

- [ ] Open the 3.0.1 demonstration and upload Devin's master directly (no artist pack needed).
- [ ] Confirm the R&D master is the authorised master (verification is yours; the app only fingerprints it).
- [ ] Provide a VinylCode gateway implementing `docs/ENGINE_INTERFACE.md` (CORS for localhost), or export render + manifest for manual transfer.
- [ ] Production: server-side identity/rights verification and Storage-backed assets (02A) before any real data leaves a Mac.

## Engineering follow-ups

- [ ] Optional: pin `@grpc/grpc-js` ^1.14.7 via npm `overrides` (see `docs/SECURITY_ADVISORIES.md`). Needs approval.
- [ ] Update `firebase-tools` when it ships `tar` ≥ 8.0.2.
- [ ] Before previews contain real data (02A): gate preview access behind sign-in.
- [ ] Before any production deploy: rules deployed and tested against the dev project, re-audit dependencies, founder approval.

## Build log

| Build | Status | Commit(s) |
|---|---|---|
| 01 Foundation | Complete | `e63c231` |
| Addenda 001 + 002 | Complete (foundations) | `1ce23ea` |
| Security audit doc | Complete | `bc880d4` |
| 01.5 Visual review & preview tooling | Complete, awaiting founder review | see `git log` |
| Interactive prototype | Complete, awaiting founder review | see `git log` |
| 3.0 Private demonstration | Complete | `8a6eca4` |
| 3.0.1 Upload-first artist onboarding | Complete, awaiting founder review | see `git log` |
| 02A Artist backend | Not started — awaiting approval | — |
