import type { CSSProperties } from 'react';
import { fmtDuration } from './lib/inspect';
import type { useAB } from './useAB';

/** Transport and A/B switch shared by engineering review and the artist audition. */
export function ABControls({ ab, compact }: { ab: ReturnType<typeof useAB>; compact?: boolean }) {
  const start = ab.region?.start ?? 0;
  const end = ab.region?.end ?? ab.duration;
  const span = Math.max(0.001, end - start);
  const rel = Math.min(1, Math.max(0, (ab.pos - start) / span));
  return (
    <div className={`v3-ab${compact ? ' v3-ab--compact' : ''}`}>
      <div className="v3-ab__switch" role="radiogroup" aria-label="Compare">
        <button type="button" role="radio" aria-checked={ab.side === 'original'} onClick={() => ab.choose('original')}>
          Original master
        </button>
        <button type="button" role="radio" aria-checked={ab.side === 'vinylmode'} onClick={() => ab.choose('vinylmode')}>
          VinylMode
        </button>
      </div>
      <div className="v3-ab__transport">
        <button type="button" className="v3-play" onClick={() => void ab.toggle()} aria-label={ab.playing ? 'Pause' : 'Play'} disabled={ab.loading}>
          {ab.loading ? <span className="v3-spinner" aria-hidden="true" /> : ab.playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <div className="v3-ab__bar">
          <input
            type="range"
            min={0}
            max={1000}
            value={Math.round(rel * 1000)}
            aria-label="Position"
            aria-valuetext={fmtDuration(ab.pos)}
            onChange={(e) => ab.seek(start + (Number(e.target.value) / 1000) * span)}
            disabled={!ab.ready}
            style={{ '--p': `${rel * 100}%` } as CSSProperties}
          />
          <div className="v3-ab__times">
            <span>{fmtDuration(ab.ready ? ab.pos : start)}</span>
            <span>{ab.region ? `30-second audition · ${fmtDuration(start)}–${fmtDuration(end)}` : fmtDuration(end)}</span>
          </div>
        </div>
        <label className="v3-vol">
          <span className="v3-sr">Volume</span>
          <input type="range" min={0} max={1} step={0.01} value={ab.volume} onChange={(e) => ab.setVolume(Number(e.target.value))} />
        </label>
      </div>
      {ab.loading && <p className="v3-fine">Preparing both files for synchronised playback…</p>}
      {ab.error && <p className="v3-error" role="alert">{ab.error}</p>}
      <p className="v3-fine">Same instant, same passage, loudness-matched from the engine's measurements. Switching is seamless.</p>
    </div>
  );
}

export const PlayIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
);
export const PauseIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" /></svg>
);
