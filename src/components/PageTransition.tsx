import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import './PageTransition.css';

/**
 * Re-mounts its children on route change with a short settle-in (opacity + 6px rise).
 * Honors prefers-reduced-motion via the global stylesheet.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className="vm-page-transition">
      {children}
    </div>
  );
}
