import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { FAN_NAV, fanSectionIndex } from '../app/navigation';
import { Brand } from './Brand';
import { EnvBadge } from './EnvBadge';
import './FanNav.css';

/**
 * Slim header: wordmark and the link to the Artist app. Section navigation lives
 * in the floating tab bar on every screen size (Build 02).
 */
export function FanHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="vm-fan-header">
      <div className="vm-fan-header__inner">
        <Brand />
        <div className="vm-fan-header__aside">
          <EnvBadge />
          {children}
          <Link to="/artist" className="vm-fan-header__artist">
            For Artists
          </Link>
        </div>
      </div>
    </header>
  );
}

/**
 * Floating translucent tab bar. Tap a section, or slide a finger (or the mouse)
 * along the bar: the highlight follows and the section opens on release.
 */
export function FanTabBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const active = fanSectionIndex(pathname);
  const bar = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [drag, setDrag] = useState<number | null>(null);
  const n = FAN_NAV.length;

  const indexAt = (clientX: number) => {
    const rect = bar.current!.getBoundingClientRect();
    const f = ((clientX - rect.left) / rect.width) * n - 0.5;
    return Math.max(0, Math.min(n - 1, f));
  };
  const onDown = (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    start.current = { x: e.clientX, moved: false };
  };
  const onMove = (e: ReactPointerEvent) => {
    const s = start.current;
    if (!s) return;
    if (!s.moved && Math.abs(e.clientX - s.x) > 10) {
      s.moved = true;
      bar.current?.setPointerCapture(e.pointerId);
    }
    if (s.moved) setDrag(indexAt(e.clientX));
  };
  const onUp = () => {
    const s = start.current;
    start.current = null;
    if (s?.moved && drag !== null) {
      suppressClick.current = true;
      const i = Math.round(drag);
      if (i !== active) navigate(FAN_NAV[i]!.to);
    }
    setDrag(null);
  };

  const pos = drag ?? active;
  return (
    <nav className="vm-tabbar" aria-label="Primary">
      <div
        ref={bar}
        className={`vm-tabbar__glass${drag !== null ? ' is-dragging' : ''}`}
        style={{ ['--n' as string]: n }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => { start.current = null; setDrag(null); }}
        onClickCapture={(e) => {
          if (suppressClick.current) { e.preventDefault(); e.stopPropagation(); suppressClick.current = false; }
        }}
      >
        {pos >= 0 && <span className="vm-tabbar__pill" aria-hidden="true" style={{ ['--pos' as string]: pos }} />}
        {FAN_NAV.map(({ to, label, icon: Icon, end }, i) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            draggable={false}
            className={`vm-tabbar__item${i === active ? ' is-active' : ''}`}
            aria-current={i === active ? 'page' : undefined}
          >
            <Icon size={22} />
            <span className="vm-tabbar__label">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
