import { useEffect, useRef, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import type { NavItem } from './navigation';
import { Brand } from '../components/Brand';
import { EnvBadge } from '../components/EnvBadge';
import { ArrowLeftIcon } from '../components/Icons';
import { PageTransition } from '../components/PageTransition';
import './ConsoleLayout.css';

interface ConsoleLayoutProps {
  /** Sub-brand, e.g. "Artist" or "Engineer". */
  product: string;
  home: string;
  nav: NavItem[];
  /** Accessible name of the section navigation. */
  navLabel: string;
  /** Optional notice above the main content (e.g. internal-use banner). */
  notice?: ReactNode;
}

/**
 * Shared work-environment shell for VinylMode Artist and VinylMode Engineer:
 * a fixed sidebar on desktop, a scrollable section strip on mobile. Shares the
 * brand with the Fan app but prioritises clarity and productivity.
 */
export function ConsoleLayout({ product, home, nav, navLabel, notice }: ConsoleLayoutProps) {
  const navRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  // On mobile the section strip scrolls horizontally: keep the active section in view.
  useEffect(() => {
    const active = navRef.current?.querySelector<HTMLElement>('.is-active');
    if (active && typeof active.scrollIntoView === 'function') {
      active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [pathname]);
  return (
    <div className="vm-console">
      <a href="#console-main" className="vm-skip">Skip to content</a>
      <aside className="vm-console__side">
        <div className="vm-console__brand">
          <Brand product={product} to={home} />
          <Link to="/" className="vm-console__fan-link">Fan app</Link>
        </div>
        <nav ref={navRef} className="vm-console__nav" aria-label={navLabel}>
          {nav.map(({ to, label, shortLabel, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `vm-console__link${isActive ? ' is-active' : ''}`}
            >
              <Icon size={18} />
              <span className="vm-console__link-full">{label}</span>
              <span className="vm-console__link-short">{shortLabel ?? label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="vm-console__foot">
          <Link to="/" className="vm-console__back">
            <ArrowLeftIcon size={16} /> VinylMode for fans
          </Link>
          <EnvBadge />
        </div>
      </aside>
      <div>
        {notice && <div className="vm-console__notice" role="note">{notice}</div>}
        <main id="console-main" className="vm-console__main">
          <PageTransition>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
