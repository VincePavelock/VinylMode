/**
 * Canonical Firestore collection paths. Use these constants — never string literals —
 * so the schema stays discoverable and refactorable. See docs/DATA_MODEL.md.
 */
export const COLLECTIONS = {
  users: 'users',
  artistProfiles: 'artistProfiles',
  recordings: 'recordings',
  originalMasters: 'originalMasters',
  releases: 'releases',
  variants: 'variants',
  copies: 'copies',
  audioAssets: 'audioAssets',
  processingJobs: 'processingJobs',
  engineVersions: 'engineVersions',
  adaptiveProfiles: 'adaptiveProfiles',
  artistApprovals: 'artistApprovals',
  entitlements: 'entitlements',
  preOrders: 'preOrders',
  sales: 'sales',
  redemptions: 'redemptions',
} as const;

/** Sub-collections under /users/{uid}. */
export const USER_SUBCOLLECTIONS = {
  wishlistItems: 'wishlistItems',
  listeningEvents: 'listeningEvents',
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];
