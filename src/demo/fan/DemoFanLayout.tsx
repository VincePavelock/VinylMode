import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { FAN_NAV } from '../../app/navigation';
import { Brand } from '../../components/Brand';
import { FanBottomNav } from '../../components/FanNav';
import { PageTransition } from '../../components/PageTransition';
import { artistById, fmtDate } from '../data';
import { useDemo } from '../store';
import { MiniPlayer } from './MiniPlayer';
import { ArtistMark } from '../art/Record';
import '../../app/FanLayout.css';
import '../../components/FanNav.css';

function BellIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
      <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

/** "From Your Artists": announcements from artists the fan owns records by. Not a social feed. */
function FromYourArtists() {
  const { notifications, mutes, prefs, markRead } = useDemo();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  const visible = prefs.inApp ? notifications.filter((n) => !mutes.includes(n.artistId)) : [];
  const unread = visible.filter((n) => !n.read).length;
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  return (
    <div className="vm-fya" ref={ref}>
      <button type="button" className="vm-fya__btn" aria-expanded={open} aria-haspopup="dialog"
        aria-label={`From Your Artists${unread ? `, ${unread} new` : ''}`} onClick={() => setOpen((o) => !o)}>
        <BellIcon />
        {unread > 0 && <span className="vm-fya__dot">{unread}</span>}
      </button>
      {open && (
        <div className="vm-fya__panel" role="dialog" aria-label="From Your Artists">
          <div className="vm-fya__head">
            <p className="vm-eyebrow">From Your Artists</p>
            {unread > 0 && <button type="button" className="vm-link-btn" onClick={() => markRead()}>Mark all read</button>}
          </div>
          {visible.length === 0 ? (
            <p className="vm-fya__empty">
              {prefs.inApp ? 'Nothing new from the artists in your collection.' : 'In-app updates are off. Turn them on in Profile.'}
            </p>
          ) : (
            <ul className="vm-fya__list">
              {visible.map((n) => {
                const a = artistById(n.artistId);
                return (
                  <li key={n.id} className={n.read ? '' : 'is-unread'}>
                    <Link to={n.releaseId ? `/release/${n.releaseId}` : `/artists/${n.artistId}`} onClick={() => markRead(n.id)}>
                      <ArtistMark artist={a} size={36} />
                      <span>
                        <span className="vm-fya__artist">{a.name} · {fmtDate(n.date)}</span>
                        <span className="vm-fya__title">{n.title}</span>
                        <span className="vm-fya__body">{n.body}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="vm-fya__foot">
            You hear from artists because you own their records. Mute any artist in your Collection.
          </p>
        </div>
      )}
    </div>
  );
}

export function DemoFanLayout() {
  const { pathname } = useLocation();
  return (
    <div className="vm-fan vm-demo-fan">
      <a href="#main" className="vm-skip">Skip to content</a>
      <header className="vm-fan-header">
        <div className="vm-fan-header__inner">
          <Brand />
          <nav className="vm-fan-header__nav" aria-label="Primary">
            {FAN_NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end}
                className={({ isActive }) => `vm-fan-header__link${isActive || (item.to === '/marketplace' && /^\/(release|artists)\//.test(pathname)) ? ' is-active' : ''}`}>
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="vm-fan-header__aside">
            <FromYourArtists />
            <Link to="/artist" className="vm-fan-header__artist">For Artists</Link>
          </div>
        </div>
      </header>
      <main id="main" className="vm-fan__main">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>
      {pathname !== '/player' && <MiniPlayer />}
      <FanBottomNav />
    </div>
  );
}
