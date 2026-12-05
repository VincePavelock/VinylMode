import { Link } from 'react-router-dom';
import { artistById, FORMAT_LABEL, fmtTime, pad4, releaseById, variantOf } from '../data';
import { Sleeve } from '../art/Record';
import { useDemo } from '../store';
import { usePlayer, type ListeningMode } from '../audio/PlayerContext';
import { DemoTurntable } from './DemoTurntable';
import { PlayGlyph, SkipGlyph, VolumeGlyph } from './Controls';

export function PlayerDemo() {
  const p = usePlayer();
  const { collection } = useDemo();
  const r = p.release;
  const now = p.now;
  const v = r && now ? variantOf(r, now.variantId) : null;
  const copy = now?.copyId ? collection.find((c) => c.id === now.copyId) : undefined;
  const half = r ? Math.ceil(r.tracks.length / 2) : 0;
  const trackIdx = now?.track ?? 0;
  const side: 'A' | 'B' = trackIdx < half ? 'A' : 'B';
  const sideTracks = r ? (side === 'A' ? r.tracks.slice(0, half) : r.tracks.slice(half)) : [];
  const sideStart = side === 'A' ? 0 : half;
  const sideDur = sideTracks.reduce((a, t) => a + t.duration, 0);
  const before = sideTracks.slice(0, trackIdx - sideStart).reduce((a, t) => a + t.duration, 0);
  const sideProgress = sideDur ? (before + p.position) / sideDur : 0;
  const track = r?.tracks[trackIdx];

  const drop = (frac: number | null) => {
    if (!r || !now) return;
    if (frac === null) { p.pause(); return; }
    // Map a point on the side to a track and an offset within it.
    let t = frac * sideDur;
    let i = sideStart;
    for (const tr of sideTracks) { if (t < tr.duration) break; t -= tr.duration; i++; }
    i = Math.min(i, sideStart + sideTracks.length - 1);
    p.playAt(i, t);
  };

  return (
    <div className="vm-player">
      <header className="vm-page-head vm-player__head">
        <p className="vm-eyebrow">Now Playing</p>
        {r ? <h1 className="vm-visually-hidden">{r.title}</h1> : <h1 className="vm-display vm-display--lg">Put a record on</h1>}
      </header>
      <div className="vm-player__grid">
        <div className="vm-player__deck">
          <div className="vm-player__plinth">
            <DemoTurntable release={r} variant={v} side={side} playing={p.playing} cueing={p.cueing} progress={sideProgress}
              onToggle={p.toggle} onDrop={drop} />
          </div>
          {r && <p className="vm-player__hint">Drag the tonearm onto the record to drop the needle anywhere on side {side}. Lift it off to stop.</p>}
        </div>

        {r && v && track ? (
          <div className="vm-player__info">
            <div className="vm-player__title">
              <div className="vm-player__thumb"><Sleeve release={r} bare /></div>
              <div>
                <p className="vm-eyebrow">Side {side} · Track {trackIdx - sideStart + 1}</p>
                <h2 className="vm-display vm-display--md">{track.title}</h2>
                <p className="vm-player__artist">
                  <Link to={`/artists/${r.artistId}`}>{artistById(r.artistId).name}</Link> · <Link to={`/release/${r.id}`}>{r.title}</Link>
                </p>
                <p className="vm-player__copy">{FORMAT_LABEL[r.format]} · {v.name}{copy ? ` · No. ${pad4(copy.serial)}` : ' · Preview'}
                  {copy?.firstPress && <> · <span className="vm-fp-mark">First Press</span></>}</p>
              </div>
            </div>

            <div className="vm-progress">
              <input type="range" min={0} max={track.duration} step={1} value={Math.floor(p.position)} aria-label="Position in track"
                aria-valuetext={`${fmtTime(p.position)} of ${fmtTime(track.duration)}`}
                onChange={(e) => p.seek(Number(e.target.value))} style={{ ['--pct' as string]: `${(p.position / track.duration) * 100}%` }} />
              <div className="vm-progress__times"><span>{fmtTime(p.position)}</span><span>{fmtTime(track.duration)}</span></div>
            </div>

            <div className="vm-transport">
              <button type="button" onClick={p.prev} aria-label="Previous track"><SkipGlyph dir="prev" size={22} /></button>
              <button type="button" className="vm-transport__play" onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play'}><PlayGlyph playing={p.playing} size={26} /></button>
              <button type="button" onClick={p.next} aria-label="Next track"><SkipGlyph dir="next" size={22} /></button>
              <label className="vm-volume">
                <VolumeGlyph />
                <span className="vm-visually-hidden">Volume</span>
                <input type="range" min={0} max={1} step={0.01} value={p.volume} onChange={(e) => p.setVolume(Number(e.target.value))}
                  style={{ ['--pct' as string]: `${p.volume * 100}%` }} />
              </label>
            </div>

            <div className="vm-mode">
              <div className="vm-mode__switch" role="radiogroup" aria-label="Listening mode">
                {(['original', 'vinylmode'] as ListeningMode[]).map((m) => (
                  <button key={m} type="button" role="radio" aria-checked={p.mode === m} className={p.mode === m ? 'is-active' : ''} onClick={() => p.setMode(m)}>
                    {m === 'original' ? 'Original' : 'VinylMode'}
                  </button>
                ))}
              </div>
              <p className="vm-mode__note">
                {p.mode === 'vinylmode'
                  ? 'VinylMode: the artist-approved presentation, rendered by the private VinylMode engine.'
                  : 'Original: the master exactly as the artist delivered it.'}
                {' '}<strong>In this prototype both play the same generated demo audio.</strong>
              </p>
            </div>

            <ol className="vm-tracks vm-tracks--player">
              {r.tracks.map((t, i) => (
                <li key={t.title} className={i === trackIdx ? 'is-current' : ''}>
                  <button type="button" onClick={() => p.selectTrack(i)} aria-current={i === trackIdx ? 'true' : undefined}>
                    <span className="vm-tracks__n">{i < half ? `A${i + 1}` : `B${i + 1 - half}`}</span>
                    <span className="vm-tracks__t">{t.title}</span>
                    <span className="vm-tracks__d">{fmtTime(t.duration)}</span>
                  </button>
                </li>
              ))}
            </ol>
            <p className="vm-notes vm-player__notes">{r.linerNotes}</p>
          </div>
        ) : (
          <div className="vm-player__choose">
            <p className="vm-lede">Choose a record from your shelf.</p>
            <ul className="vm-player__pick">
              {collection.map((c) => {
                const rr = releaseById(c.releaseId);
                return (
                  <li key={c.id}>
                    <button type="button" onClick={() => p.load({ releaseId: rr.id, variantId: c.variantId, copyId: c.id, track: 0 })}
                      aria-label={`Play ${rr.title} by ${artistById(rr.artistId).name}`}>
                      <Sleeve release={rr} sealed={c.sealed} bare />
                      <span>{rr.title}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
