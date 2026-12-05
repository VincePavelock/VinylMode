import { Link, NavLink, Outlet } from 'react-router-dom';
import { ARTIST_NAV } from './navigation';
import { Brand } from '../components/Brand';
import { EnvBadge } from '../components/EnvBadge';
import { ArrowLeftIcon } from '../components/Icons';
import { PageTransition } from '../components/PageTransition';
import './ArtistLayout.css';

/**
 * VinylMode Artist shell. Shares the brand, prioritises clarity: a fixed sidebar
 * on desktop, a scrollable section strip on mobile.
 *
 * ACCESS: in Build 01 this shell is reachable by anyone and shows empty states
 * only. Build 02 gates it behind the server-set `artist` custom claim.
 */
export function ArtistLayout() {
  return (
    <div className="vm-artist">
      <a href="#artist-main" className="vm-skip">Skip to content</a>
      <aside className="vm-artist__side">
        <div className="vm-artist__brand">
          <Brand product="Artist" to="/artist" />
          <Link to="/" className="vm-artist__fan-link">Fan app</Link>
        </div>
        <nav className="vm-artist__nav" aria-label="Artist">
          {ARTIST_NAV.map(({ to, label, shortLabel, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `vm-artist__link${isActive ? ' is-active' : ''}`}
            >
              <Icon size={18} />
              <span className="vm-artist__link-full">{label}</span>
              <span className="vm-artist__link-short">{shortLabel ?? label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="vm-artist__foot">
          <Link to="/" className="vm-artist__back">
            <ArrowLeftIcon size={16} /> VinylMode for fans
          </Link>
          <EnvBadge />
        </div>
      </aside>
      <main id="artist-main" className="vm-artist__main">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>
    </div>
  );
}
