import type { ReactNode } from 'react';
import { useAuth } from '../../lib/auth';
import { canAccessEngineering } from '../../lib/permissions';
import { ENGINEER_PREVIEW_ENABLED } from '../../lib/engineerAccess';
import { NotFoundPage } from '../NotFoundPage';

/**
 * Renders the Engineer environment only for authorised engineering staff, or in
 * the local development preview. Everyone else sees a plain not-found page, so
 * the environment's existence is not advertised.
 *
 * This gate is UX, not security. Security is enforced by Firestore/Storage rules
 * and server-side role checks.
 */
export function EngineerGate({ children, preview = ENGINEER_PREVIEW_ENABLED }: { children: ReactNode; preview?: boolean }) {
  const { status, claims } = useAuth();
  if (status === 'loading') return null;
  if ((status === 'signed_in' && canAccessEngineering(claims)) || preview) return <>{children}</>;
  return <NotFoundPage />;
}
