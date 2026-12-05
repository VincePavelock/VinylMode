import { Link, NavLink } from 'react-router-dom';
import { FAN_NAV } from '../app/navigation';
import { Brand } from './Brand';
import { EnvBadge } from './EnvBadge';
import './FanNav.css';

/** Desktop/tablet header: wordmark, section links, link to the Artist app. */
export function FanHeader() {
  return (
    <header className="vm-fan-header">
      <div className="vm-fan-header__inner">
        <Brand />
        <nav className="vm-fan-header__nav" aria-label="Primary">
          {FAN_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `vm-fan-header__link${isActive ? ' is-active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="vm-fan-header__aside">
          <EnvBadge />
          <Link to="/artist" className="vm-fan-header__artist">
            For Artists
          </Link>
        </div>
      </div>
    </header>
  );
}

/** Mobile bottom tab bar. */
export function FanBottomNav() {
  return (
    <nav className="vm-bottom-nav" aria-label="Primary">
      {FAN_NAV.map(({ to, label, shortLabel, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `vm-bottom-nav__item${isActive ? ' is-active' : ''}`}
          aria-label={label}
        >
          <Icon size={22} />
          <span className="vm-bottom-nav__label">{shortLabel ?? label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
