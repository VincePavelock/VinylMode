import { Link } from 'react-router-dom';
import { artistById, variantOf } from '../data';
import { usePlayer } from '../audio/PlayerContext';
import { Vinyl } from '../art/Record';
import { PlayGlyph, SkipGlyph } from './Controls';
import './MiniPlayer.css';

/** Floating mini-player: the record keeps turning while the fan moves around the app. */
export function MiniPlayer() {
  const p = usePlayer();
  if (!p.now || !p.release) return null;
  const r = p.release;
  const t = r.tracks[p.now.track]!;
  const pct = Math.min(100, (p.position / t.duration) * 100);
  return (
    <div className="vm-mini" role="region" aria-label="Now playing">
      <Link to="/player" className="vm-mini__info" aria-label={`Open Now Playing: ${t.title}`}>
        <span className={`vm-mini__disc${p.playing && !p.cueing ? ' is-spinning' : ''}`}>
          <Vinyl release={r} variant={variantOf(r, p.now.variantId)} />
        </span>
        <span className="vm-mini__text">
          <span className="vm-mini__title">{t.title}</span>
          <span className="vm-mini__artist">{artistById(r.artistId).name}</span>
        </span>
      </Link>
      <div className="vm-mini__controls">
        <button type="button" onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play'}><PlayGlyph playing={p.playing} size={22} /></button>
        <button type="button" onClick={p.next} aria-label="Next"><SkipGlyph dir="next" size={20} /></button>
      </div>
      <span className="vm-mini__progress" style={{ width: `${pct}%` }} aria-hidden="true" />
    </div>
  );
}
