import { Link } from 'react-router-dom';
import { artistById, variantOf } from '../data';
import { usePlayer } from '../audio/PlayerContext';
import { Vinyl } from '../art/Record';
import { PlayGlyph, SkipGlyph } from './Controls';

/** Persistent mini-player: follows the fan across the app while a record plays. */
export function MiniPlayer() {
  const p = usePlayer();
  if (!p.now || !p.release) return null;
  const r = p.release;
  const t = r.tracks[p.now.track]!;
  const pct = Math.min(100, (p.position / t.duration) * 100);
  return (
    <div className="vm-mini" role="region" aria-label="Now playing">
      <div className="vm-mini__progress" style={{ width: `${pct}%` }} />
      <Link to="/player" className="vm-mini__info" aria-label="Open the player">
        <span className={`vm-mini__disc${p.playing && !p.cueing ? ' is-spinning' : ''}`}>
          <Vinyl release={r} variant={variantOf(r, p.now.variantId)} />
        </span>
        <span className="vm-mini__text">
          <span className="vm-mini__title">{t.title}</span>
          <span className="vm-mini__artist">{artistById(r.artistId).name} · {r.title}</span>
        </span>
      </Link>
      <div className="vm-mini__controls">
        <button type="button" onClick={p.prev} aria-label="Previous track" className="vm-mini__skip"><SkipGlyph dir="prev" /></button>
        <button type="button" onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play'} className="vm-mini__play"><PlayGlyph playing={p.playing} /></button>
        <button type="button" onClick={p.next} aria-label="Next track" className="vm-mini__skip"><SkipGlyph dir="next" /></button>
      </div>
      <span className="vm-mini__mode">{p.mode === 'vinylmode' ? 'VinylMode' : 'Original'}</span>
    </div>
  );
}
