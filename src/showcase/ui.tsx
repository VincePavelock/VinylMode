/** Small shared pieces for the showcase. */
import { useEffect, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { blobUrl } from './lib/blobStore';
import { gates, useShowcase } from './state';

export function useBlobUrl(key: string | undefined, version?: unknown): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let live = true;
    setUrl(undefined);
    if (key) void blobUrl(key).then((u) => live && setUrl(u));
    return () => {
      live = false;
    };
  }, [key, version]);
  return url;
}

export function useArtwork(ref: string | undefined) {
  return useBlobUrl(ref ? `art:${ref}` : undefined);
}

/** The release artwork for the demonstration single (falls back to the source album's). */
export function useDemoArtwork() {
  const { state } = useShowcase();
  const d = state.pack?.demonstration;
  const basedOn = state.pack?.catalog.find((r) => r.id === d?.basedOnReleaseId);
  return useArtwork(d?.artworkRef ?? basedOn?.artworkRef);
}

export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="v3-mark">
      <circle cx="12" cy="12" r="11" fill="var(--v3-ruby)" />
      <circle cx="12" cy="12" r="8.2" fill="none" stroke="rgb(255 255 255 / .18)" strokeWidth=".6" />
      <circle cx="12" cy="12" r="6" fill="none" stroke="rgb(255 255 255 / .14)" strokeWidth=".6" />
      <circle cx="12" cy="12" r="3.4" fill="#f6f3ef" />
      <circle cx="12" cy="12" r=".9" fill="var(--v3-ruby)" />
    </svg>
  );
}

export const STEPS = [
  { n: 1, to: '/artist', label: 'Recognise', who: 'Artist' },
  { n: 2, to: '/artist/master', label: 'Master', who: 'Artist' },
  { n: 3, to: '/engineer', label: 'VinylCode', who: 'Engineering' },
  { n: 4, to: '/engineer/review', label: 'Review', who: 'Engineering' },
  { n: 5, to: '/artist/audition', label: 'Audition', who: 'Artist' },
  { n: 6, to: '/artist/edition', label: 'Edition', who: 'Artist' },
  { n: 7, to: '/fan', label: 'Fan', who: 'Fan' },
] as const;

export function stepDone(n: number, g: ReturnType<typeof gates>) {
  return [g.rightsOk, g.masterOk, g.rendered, g.engOk, g.artistOk, g.editionOk && g.authorized, g.acquired][n - 1] ?? false;
}

export function JourneyRail({ engineer }: { engineer: boolean }) {
  const { state } = useShowcase();
  const g = gates(state);
  const firstOpen = STEPS.find((s) => !stepDone(s.n, g))?.n ?? 8;
  return (
    <nav className="v3-rail" aria-label="Demonstration journey">
      <ol>
        {STEPS.map((s) => {
          const done = stepDone(s.n, g);
          const hidden = s.who === 'Engineering' && !engineer;
          const cls = done ? 'is-done' : s.n === firstOpen ? 'is-current' : '';
          const body = (
            <>
              <span className="v3-rail__n">{done ? '✓' : s.n}</span>
              <span className="v3-rail__l">
                <span>{s.label}</span>
                <small>{s.who}</small>
              </span>
            </>
          );
          return (
            <li key={s.n} className={cls}>
              {hidden ? <span className="v3-rail__link is-off">{body}</span> : <NavLink end to={s.to} className="v3-rail__link">{body}</NavLink>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function Page({ eyebrow, title, lede, children, aside }: { eyebrow?: string; title: string; lede?: ReactNode; children?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="v3-page">
      <header className="v3-page__head">
        {eyebrow && <p className="v3-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {lede && <p className="v3-lede">{lede}</p>}
      </header>
      {aside ? (
        <div className="v3-split">
          <div>{children}</div>
          <aside>{aside}</aside>
        </div>
      ) : (
        children
      )}
    </div>
  );
}

export function Locked({ children }: { children: ReactNode }) {
  return (
    <div className="v3-locked" role="status">
      <span aria-hidden="true">◌</span>
      <p>{children}</p>
    </div>
  );
}

export function Pill({ tone = 'neutral', children }: { tone?: 'neutral' | 'ruby' | 'good' | 'warn'; children: ReactNode }) {
  return <span className={`v3-pill v3-pill--${tone}`}>{children}</span>;
}

export function Spec({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="v3-spec">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
