/**
 * Canonical Firestore collection paths. Use these constants — never string literals —
 * so the schema stays discoverable and refactorable. See docs/DATA_MODEL.md.
 */
export const COLLECTIONS = {
  // identity
  users: 'users',
  artistProfiles: 'artistProfiles',
  staff: 'staff',
  // catalogue
  recordings: 'recordings',
  releases: 'releases',
  variants: 'variants',
  // production (engineering)
  originalMasters: 'originalMasters',
  productions: 'productions',
  processingJobs: 'processingJobs',
  processingProfiles: 'processingProfiles',
  engineVersions: 'engineVersions',
  qcReports: 'qcReports',
  engineeringReviews: 'engineeringReviews',
  artistApprovals: 'artistApprovals',
  productionAssets: 'productionAssets',
  releaseAuthorizations: 'releaseAuthorizations',
  auditEvents: 'auditEvents',
  // ownership & commerce
  copies: 'copies',
  entitlements: 'entitlements',
  preOrders: 'preOrders',
  sales: 'sales',
  redemptions: 'redemptions',
  releasePurchasers: 'releasePurchasers',
  // ownership-based artist connections
  artistConnections: 'artistConnections',
  releaseAnnouncements: 'releaseAnnouncements',
  // events & analytics
  listeningSessions: 'listeningSessions',
  listeningEvents: 'listeningEvents',
  commercialEvents: 'commercialEvents',
  collectorEvents: 'collectorEvents',
  campaigns: 'campaigns',
  campaignEvents: 'campaignEvents',
  partnerLinks: 'partnerLinks',
  partnerLinkEvents: 'partnerLinkEvents',
  artistAnalytics: 'artistAnalytics',
} as const;

/** Sub-collections under /users/{uid}. */
export const USER_SUBCOLLECTIONS = {
  wishlistItems: 'wishlistItems',
  artistMutes: 'artistMutes',
  notifications: 'notifications',
  settings: 'settings',
} as const;

/** Sub-collections under /artistAnalytics/{artistId}. */
export const ARTIST_ANALYTICS_SUBCOLLECTIONS = {
  periods: 'periods',
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];
