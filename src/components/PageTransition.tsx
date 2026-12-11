import { useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import './PageTransition.css';

/**
 * Re-mounts its children on route change with a short settle-in. Given
 * `sectionOf`, moving between sections slides in from the side the new section
 * sits on in the tab bar, so the sections read as one continuous space.
 * Honors prefers-reduced-motion via the global stylesheet.
 */
export function PageTransition({ children, sectionOf }: { children: ReactNode; sectionOf?: (pathname: string) => number }) {
  const { pathname } = useLocation();
  const [last, setLast] = useState({ pathname, dir: 0 });
  if (last.pathname !== pathname) {
    const a = sectionOf?.(last.pathname) ?? -1;
    const b = sectionOf?.(pathname) ?? -1;
    setLast({ pathname, dir: a >= 0 && b >= 0 && a !== b ? Math.sign(b - a) : 0 });
  }
  const dir = last.dir > 0 ? ' vm-page-transition--next' : last.dir < 0 ? ' vm-page-transition--prev' : '';
  return (
    <div key={pathname} className={`vm-page-transition${dir}`}>
      {children}
    </div>
  );
}
