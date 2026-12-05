# Dependency security advisories

Reviewed 2026-12-05 (`npm audit`: 6 high, 14 moderate, 0 critical). No changes applied;
recommendations await approval.

## Summary

| Finding | Package path | Shipped to users? | Real exposure | Recommendation |
|---|---|---|---|---|
| `@grpc/grpc-js` < 1.13.6 — [GHSA-m9gg-hp2v-232j](https://github.com/advisories/GHSA-m9gg-hp2v-232j) (server `getAuthContext` may report unauthorized certs as authorized), [GHSA-f596-whhp-79r4](https://github.com/advisories/GHSA-f596-whhp-79r4) (server leaks handler error messages) | `firebase@13.4.0 → @firebase/firestore@4.20.0 → @grpc/grpc-js@1.9.16` | **No.** The browser build of Firestore (`dist/index.esm.js`) uses WebChannel/fetch, not gRPC; verified that no gRPC code is in `dist/` | **None.** Both flaws are in gRPC *server* features; Firestore only uses grpc-js as a *client*, and only in Node | Low priority. Optionally add an npm `overrides` entry pinning `@grpc/grpc-js` to `^1.14.7` (same major version) for Firestore, then re-run all tests. Do **not** run `npm audit fix --force`: it proposes downgrading `firebase` to 9.14.0, a breaking 4-major-version regression |
| `@firebase/firestore`, `@firebase/firestore-compat`, `firebase`, `@firebase/rules-unit-testing` (high) | Flagged only because they contain the grpc-js above | Same as above | None | Same as above |
| `tar` ≤ 8.0.1 — symlink/path-escape and DoS advisories during archive **extraction** | `firebase-tools@15.38.1` (dev dependency) → `tar@7.5.24` | **No.** Development tooling only | Low. Only reachable if the Firebase CLI extracts a malicious archive; it downloads emulator archives from Google over HTTPS | Accept for now. Update `firebase-tools` when a release depends on `tar` ≥ 8.0.2. `npm audit fix` (non-breaking) may resolve it; run it in a separate approved change with full tests |
| 14 moderate: `glob`, `minimatch`, `uuid`, `gaxios`, `google-gax`, `@google-cloud/pubsub`, `@opentelemetry/core`, `archiver*`, `zip-stream`, `exegesis`, `rimraf`, `gcp-metadata` | All under `firebase-tools` (dev dependency) | **No** | Low. Local CLI/emulator tooling only | Accept. Do **not** downgrade `firebase-tools` to 13.11.2 as `npm audit` suggests (major regression). Pick up fixes through normal `firebase-tools` updates |

## Notes

- The production bundle (`dist/`) contains React, React Router and the browser Firebase
  SDK only. None of the flagged code paths run in a fan's or artist's browser.
- The Build 01 report said there was one high-severity issue. That was before
  `firebase-tools` and `@firebase/rules-unit-testing` were added for emulator testing,
  which introduced the remaining findings.
- Re-audit whenever dependencies change, and before every production deployment.
  Server code added later (Cloud Functions / Cloud Run) **will** run in Node, so review
  the grpc-js override again then.
