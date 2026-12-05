/**
 * VinylMode Engineer access (Build 01).
 *
 * Until authentication ships, the Engineer environment exists ONLY in a local
 * development server started with VITE_ENABLE_ENGINEER_PREVIEW=true
 * (`npm run dev:engineer`). Both values are compile-time constants, so in any
 * production build this is `false` and the engineer route and its code are
 * removed from the bundle entirely — not merely hidden.
 *
 * Build 02B replaces this with claim-based access (`engineeringRole`), served
 * from a separate internal deployment (decision pending). Data protection never
 * depends on this flag: Firestore/Storage rules deny engineering data to anyone
 * without an engineering claim.
 */
export const ENGINEER_PREVIEW_ENABLED: boolean =
  import.meta.env.DEV && import.meta.env.VITE_ENABLE_ENGINEER_PREVIEW === 'true';
