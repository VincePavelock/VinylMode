# Visual review & development preview

How the founders review each build. Applies from Build 01.5 onward.

## Screens and routes

| Environment | Screen | Route | Shown in a shared preview? |
|---|---|---|---|
| Fan | Collection — My Shelf (home) | `/` | Yes |
| Fan | Marketplace | `/marketplace` | Yes |
| Fan | Now Playing | `/player` | Yes |
| Fan | Profile & Settings | `/profile` | Yes |
| Fan | Not found | any unknown path | Yes |
| Artist | Dashboard | `/artist` | Yes |
| Artist | My Releases | `/artist/releases` | Yes |
| Artist | Upload a Release | `/artist/upload` | Yes |
| Artist | Analytics | `/artist/analytics` | Yes |
| Artist | Commerce | `/artist/commerce` | Yes |
| Artist | Settings | `/artist/settings` | Yes |
| Engineer | Production Control | `/engineer` | **No — local only** |
| Engineer | Production Queue | `/engineer/queue` | **No — local only** |
| Engineer | Engineering Review | `/engineer/reviews` | **No — local only** |
| Engineer | Release Authorization | `/engineer/releases` | **No — local only** |
| Engineer | Engine Versions | `/engineer/engine` | **No — local only** |
| Engineer | Audit Log | `/engineer/audit` | **No — local only** |

In any deployed build, `/engineer` shows "not found": Engineer code is compiled out
(`scripts/check-bundle.mjs` enforces this).

## Interactive prototype

For experiencing the product with fictional data, see [`DEMO.md`](DEMO.md):
`npm run demo` (or `npm run demo:engineer`).

## Option A — run locally on a Mac (works today)

Requires Node.js 20+ (nodejs.org installer).

```bash
git clone -b claude/intelligent-bell-c7g0kt https://github.com/VincePavelock/VinylMode.git
cd VinylMode && npm install
npm run dev            # Fan + Artist  → http://localhost:5173
npm run dev:engineer   # adds Engineer → http://localhost:5173/engineer
```

Later builds: `git pull`, then `npm install && npm run dev`.

## Option B — shared preview URL (Firebase Hosting preview channel)

A preview channel is a temporary, expiring URL on the existing Firebase project
(e.g. `https://<project-id>--build-02a-<hash>.web.app`). It is separate from the live
site, which stays untouched.

### One-time prerequisites (founders)

1. **Existing Firebase project ID.** Firebase console → ⚙ Project settings → General →
   *Project ID*. Use the existing project; do not create a new one.
2. **Hosting initialised** on that project. Firebase console → Build → Hosting →
   *Get started* (this creates the default site). The free Spark plan is enough.
3. **The deployer's permission.** The person deploying needs *Firebase Hosting Admin*
   (`roles/firebasehosting.admin`), or Editor/Owner, on that project.
4. **Do not** connect Firebase Hosting to GitHub ("GitHub integration" /
   `firebase init hosting:github`). That creates workflows that deploy to live on merge.

No Firebase web-app config, API keys or service accounts are needed for preview builds
until a build actually uses Firebase data (Build 02A).

### Each review cycle

From an up-to-date checkout of the development branch:

```bash
npx firebase login                     # once per Mac
npm run preview:deploy -- --project <project-id> --channel build-01-5 --expires 14d
```

The command prints the preview URL. Share it with the other founder. To list or
remove channels:

```bash
npx firebase hosting:channel:list --project <project-id>
npx firebase hosting:channel:delete build-01-5 --project <project-id>
```

**Interactive prototype (Build 02 and its visual pass):** the production app has no
data, so to review the Build 02 experience deploy the prototype instead. It contains
fictional artists only and never the Engineer demo:

```bash
npm run preview:deploy -- --project <project-id> --channel build02-review --expires 14d --demo
```

Channel naming: one channel per build (`build-01-5`, `build-02a`, …). Expiry: 14 days
by default (maximum 30).

### What `preview:deploy` guarantees

- It deploys only to a preview channel. The `live` channel is refused, and the script
  never runs `firebase deploy`.
- It uploads hosting files only. No Firestore/Storage rules, data, functions or masters.
- The build has no Engineer environment, no source maps, no docs and no audio. The
  script checks the output before uploading.
- Every page carries `noindex, nofollow`.
- **A preview URL is reachable by anyone who has the link.** It is not
  password-protected. Share it only between founders. Before builds that show
  real artist data, gate previews behind sign-in (planned with Build 02A).

## Option C — Claude Code deploys previews (later, optional)

Possible only if this environment is given network access to Firebase Hosting and a
dedicated, minimally scoped deploy credential. This is not recommended until Option B
is routine. Founder-run deploys keep credentials off shared machines.
