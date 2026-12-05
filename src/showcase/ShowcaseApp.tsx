import { Suspense, lazy, useState, type ComponentType } from 'react';
import { Link, NavLink, Navigate, Outlet, RouterProvider, createHashRouter, useLocation, type RouteObject } from 'react-router-dom';
import { Disc } from '../components/Disc';
import { DEFAULT_PRYSM, RUBY_REFERENCE_DISC } from '../models/edition';
import { Audition } from './artist/Audition';
import { Edition } from './artist/Edition';
import { Onboarding } from './artist/Onboarding';
import { Status } from './artist/Status';
import { Fan } from './fan/Fan';
import { ShowcaseProvider, gates, useShowcase } from './state';
import { JourneyRail, Mark, STEPS, stepDone } from './ui';

/** The Engineering environment is local-only: compiled in only for DEV + engineer flag. */
export const ENGINEER = import.meta.env.DEV && import.meta.env.VITE_ENABLE_ENGINEER_PREVIEW === 'true';

const EngineerShowcase: ComponentType | null =
  import.meta.env.DEV && import.meta.env.VITE_ENABLE_ENGINEER_PREVIEW === 'true'
    ? lazy(() => import('./engineer/EngineerShowcase'))
    : null;

function Shell() {
  const { state, reset } = useShowcase();
  const loc = useLocation();
  const [arm, setArm] = useState(false);
  const env = loc.pathname.startsWith('/engineer') ? 'engineer' : loc.pathname.startsWith('/fan') ? 'fan' : loc.pathname.startsWith('/artist') ? 'artist' : 'home';
  return (
    <div className={`v3 v3--${env}`}>
      <header className="v3-top">
        <Link to="/" className="v3-brand" aria-label="VinylMode home">
          <Mark />
          <span>VinylMode</span>
        </Link>
        <nav className="v3-envs" aria-label="Environment">
          <NavLink to="/artist">Artist</NavLink>
          {ENGINEER && <NavLink to="/engineer">Engineering</NavLink>}
          <NavLink to="/fan">Fan</NavLink>
        </nav>
        <div className="v3-top__right">
          <span className="v3-private" title="Runs only on this Mac. Not deployed.">Private demonstration</span>
          <button
            type="button"
            className="v3-link"
            onClick={() => {
              if (!arm) {
                setArm(true);
                setTimeout(() => setArm(false), 4000);
                return;
              }
              setArm(false);
              void reset(false);
            }}
          >
            {arm ? 'Click again: clears everything on this Mac' : 'Clear'}
          </button>
        </div>
      </header>
      {(state.pack || state.master) && env !== 'home' && <JourneyRail engineer={ENGINEER} />}
      <main id="main" className="v3-main">
        <Suspense fallback={<p className="v3-muted">Loading…</p>}>
          <Outlet />
        </Suspense>
      </main>
      <footer className="v3-foot">
        VinylMode 3.0.1 · private demonstration on this Mac · artist files never leave this browser except to the configured VinylCode engine
      </footer>
    </div>
  );
}

function Home() {
  const { state } = useShowcase();
  const g = gates(state);
  const next = STEPS.find((s) => !stepDone(s.n, g) && (ENGINEER || s.who !== 'Engineering'));
  return (
    <div className="v3-home">
      <section className="v3-home__hero">
        <div className="v3-home__text">
          <p className="v3-eyebrow">VinylMode 3.0.1</p>
          <h1>The record, reimagined for the way you listen now.</h1>
          <p className="v3-lede">Upload a genuine master, hear it through VinylCode, approve how it sounds and looks, and put a numbered record into a listener's hands.</p>
          <div className="v3-actions">
            <Link className="v3-btn v3-btn--primary" to={next?.to ?? '/fan/play'}>{state.pack || state.master ? `Continue: ${next ? `${next.n}. ${next.label}` : 'play the record'}` : 'Upload a master'}</Link>
            {state.pack && <Link className="v3-btn" to="/fan">Fan view</Link>}
          </div>
        </div>
        <div className="v3-home__discs" aria-hidden="true">
          <div className="v3-home__ruby"><Disc appearance={RUBY_REFERENCE_DISC} spinning label={{ color: '#f6f3ef', title: 'VinylMode', subtitle: 'Reference' }} /></div>
          <div className="v3-home__prysm"><Disc appearance={{ size: 7, rpm: 45, material: { kind: 'prysm', prysm: DEFAULT_PRYSM } }} spinning label={{ color: '#f6f3ef', title: 'PRYSM' }} /></div>
        </div>
      </section>
      <ol className="v3-steps">
        {STEPS.filter((s) => ENGINEER || s.who !== 'Engineering').map((s) => (
          <li key={s.n} className={stepDone(s.n, g) ? 'is-done' : ''}>
            <Link to={s.to}>
              <span className="v3-steps__n">{stepDone(s.n, g) ? '✓' : s.n}</span>
              <strong>{s.label}</strong>
              <small>{s.who}</small>
            </Link>
          </li>
        ))}
      </ol>
      {!ENGINEER && <p className="v3-fine">Engineering steps run in the local Engineering build (<code>npm run showcase</code>).</p>}
    </div>
  );
}

function NotFound() {
  return (
    <div className="v3-page">
      <h1>Nothing here</h1>
      <Link to="/">Back to the start</Link>
    </div>
  );
}

function routes(): RouteObject[] {
  const children: RouteObject[] = [
    { index: true, element: <Home /> },
    { path: 'artist', element: <Onboarding /> },
    { path: 'artist/details', element: <Onboarding /> },
    { path: 'artist/master', element: <Navigate to="/artist" replace /> },
    { path: 'artist/status', element: <Status /> },
    { path: 'artist/audition', element: <Audition /> },
    { path: 'artist/edition', element: <Edition /> },
    { path: 'fan/*', element: <Fan /> },
    { path: '*', element: <NotFound /> },
  ];
  if (EngineerShowcase) children.push({ path: 'engineer/*', element: <EngineerShowcase /> });
  return [{ path: '/', element: <Shell />, children }];
}

export function ShowcaseApp() {
  const [router] = useState(() => createHashRouter(routes()));
  return (
    <ShowcaseProvider>
      <RouterProvider router={router} />
    </ShowcaseProvider>
  );
}
