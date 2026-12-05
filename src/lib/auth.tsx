import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import { ENGINEERING_ROLE_RANK, type AuthClaims, type EngineeringRole } from '../models';
import { readFirebaseConfig } from './env';

export interface AuthState {
  status: 'unconfigured' | 'loading' | 'signed_out' | 'signed_in';
  user: FirebaseUser | null;
  /** Server-set custom claims — the ONLY source of artist/admin authority. */
  claims: AuthClaims;
}

const isEngineeringRole = (v: unknown): v is EngineeringRole =>
  typeof v === 'string' && v in ENGINEERING_ROLE_RANK;

const AuthContext = createContext<AuthState>({ status: 'loading', user: null, claims: {} });

/**
 * Subscribes to Firebase Auth and exposes the signed-in user and custom claims.
 * The Firebase SDK is loaded lazily, only when a project is configured.
 * Sign-in UI is introduced in a later build; this is the foundation only.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = readFirebaseConfig() !== null;
  const [state, setState] = useState<AuthState>({
    status: configured ? 'loading' : 'unconfigured',
    user: null,
    claims: {},
  });

  useEffect(() => {
    if (!configured) return;
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    void Promise.all([import('./firebase'), import('firebase/auth')]).then(([{ getFirebase }, { onIdTokenChanged }]) => {
      const fb = getFirebase();
      if (!fb || cancelled) return;
      unsubscribe = onIdTokenChanged(fb.auth, async (user) => {
        if (!user) {
          setState({ status: 'signed_out', user: null, claims: {} });
          return;
        }
        const { claims: c } = await user.getIdTokenResult();
        setState({
          status: 'signed_in',
          user,
          claims: {
            artist: c.artist === true,
            admin: c.admin === true,
            artistIds: Array.isArray(c.artistIds) ? (c.artistIds as string[]) : [],
            engineeringRole: isEngineeringRole(c.engineeringRole) ? c.engineeringRole : undefined,
          },
        });
      });
    });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [configured]);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  return useContext(AuthContext);
}
