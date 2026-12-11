import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDemo } from './store';
import { usePlayer } from './audio/PlayerContext';

export const ENGINEER_DEMO = import.meta.env.DEV && import.meta.env.VITE_ENABLE_ENGINEER_PREVIEW === 'true';

/** Permanent strip: this is a demonstration with fictional data, plus environment switcher. */
export function DemoBanner() {
  const { reset } = useDemo();
  const { pause } = usePlayer();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!confirming) return;
    const t = window.setTimeout(() => setConfirming(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirming]);
  const env = pathname.startsWith('/artist') ? 'artist' : pathname.startsWith('/engineer') ? 'engineer' : 'fan';
  return (
    <div className="vm-demo-banner" role="note" aria-label="Demonstration notice">
      <p className="vm-demo-banner__text">
        <strong>Interactive prototype.</strong>
        <span className="vm-demo-banner__long"> Fictional artists, records, purchases and statistics — nothing here is real commercial activity.</span>
        <span className="vm-demo-banner__short"> Fictional data; nothing is real.</span>
      </p>
      <nav className="vm-demo-banner__envs" aria-label="Environment">
        <Link to="/" className={env === 'fan' ? 'is-active' : ''} aria-current={env === 'fan' ? 'true' : undefined}>Fan</Link>
        <Link to="/artist" className={env === 'artist' ? 'is-active' : ''} aria-current={env === 'artist' ? 'true' : undefined}>Artist</Link>
        {ENGINEER_DEMO && (
          <Link to="/engineer" className={env === 'engineer' ? 'is-active' : ''} aria-current={env === 'engineer' ? 'true' : undefined}>Engineer</Link>
        )}
      </nav>
      <button
        type="button"
        className={`vm-demo-banner__reset${confirming ? ' is-confirming' : ''}`}
        onClick={() => {
          // Two-step confirm (window.confirm is unavailable in sandboxed viewers).
          if (!confirming) { setConfirming(true); return; }
          setConfirming(false);
          pause();
          reset();
          navigate('/');
        }}
      >
        {confirming ? 'Click again to reset' : 'Reset demo'}
      </button>
    </div>
  );
}
