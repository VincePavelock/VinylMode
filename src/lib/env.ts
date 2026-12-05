/** Typed, validated access to build-time environment configuration. */

export type AppEnv = 'development' | 'production';

const raw = import.meta.env;

export const appEnv: AppEnv = raw.VITE_APP_ENV === 'production' ? 'production' : 'development';

export const useEmulators = raw.VITE_USE_FIREBASE_EMULATORS === 'true';

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

/**
 * Returns the Firebase web config, or null when it has not been provided.
 * The app runs without Firebase (empty states only) until configured.
 */
export function readFirebaseConfig(): FirebaseWebConfig | null {
  const cfg = {
    apiKey: raw.VITE_FIREBASE_API_KEY ?? '',
    authDomain: raw.VITE_FIREBASE_AUTH_DOMAIN ?? '',
    projectId: raw.VITE_FIREBASE_PROJECT_ID ?? '',
    storageBucket: raw.VITE_FIREBASE_STORAGE_BUCKET ?? '',
    messagingSenderId: raw.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '',
    appId: raw.VITE_FIREBASE_APP_ID ?? '',
  };
  if (useEmulators && !cfg.projectId) {
    // Emulators accept any config; "demo-" projects can never reach live services.
    return { ...cfg, apiKey: 'demo-key', projectId: 'demo-vinylmode', authDomain: 'localhost' };
  }
  return cfg.apiKey && cfg.projectId ? cfg : null;
}
