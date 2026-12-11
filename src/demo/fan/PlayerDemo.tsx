import { useEffect, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { artistById, FORMAT_LABEL, fmtTime, pad4, releaseById, sideOfTrack, sidesOf, trackCode, variantOf, type DemoCopy } from '../data';
import { Sleeve } from '../art/Record';
import { shelfOrder } from '../shelf';
import { useDemo } from '../store';
import { usePlayer, type ListeningMode } from '../audio/PlayerContext';
import { Disc } from '../../components/Disc';
import { SpinningRecord } from './SpinningRecord';
import { PlayGlyph, SkipGlyph, VolumeGlyph } from './Controls';
import './PlayerDemo.css';

type Panel = 'lyrics' | 'sides' | 'next';

/** Now Playing: the record fills the screen; everything else is quiet around it. */
export function PlayerDemo() {
  const p = usePlayer();
  const { collection } = useDemo();
  const r = p.release;
  const now = p.now;
  const trackIdx = now?.track ?? 0;
  const track = r?.tracks[trackIdx];
  const [panel, setPanel] = useState<Panel>('sides');
  const [showPrev, setShowPrev] = useState(false);
  const [adding, setAdding] = useState(false);

  // Lyrics sit beside the record whenever the song has them.
  useEffect(() => { setPanel(track?.lyrics ? 'lyrics' : 'sides'); }, [track?.lyrics, now?.releaseId]);
  useEffect(() => { setShowPrev(false); }, [now?.releaseId]);

  if (!r || !now || !track) return <EmptyDeck />;

  const v = variantOf(r, now.variantId);
  const copy = now.copyId ? collection.find((c) => c.id === now.copyId) : undefined;
  const sides = sidesOf(r);
  const side = sideOfTrack(r, trackIdx);
  const sideIdx = sides.indexOf(side);
  const queued = p.queue.map((id) => collection.find((c) => c.id === id)).filter((c): c is DemoCopy => !!c);
  const addable = shelfOrder(collection).filter((c) => c.id !== now.copyId && !p.queue.includes(c.id));
  const style = { '--np-tint': r.cover.bg } as CSSProperties;

  return (
    <div className="vm-np" style={style}>
      <div className="vm-np__stage">
        <p className="vm-np__where">Side {side.label} · {trackCode(r, trackIdx)}{p.cueing ? ' · finding the groove' : ''}</p>
        <div className="vm-np__record">
          <SpinningRecord release={r} variant={v} spinning={p.playing} playing={p.playing} position={p.position} duration={track.duration}
            onToggle={p.toggle} onSeek={p.seek} />
        </div>
      </div>

      <div className="vm-np__panel">
        <div className="vm-np__meta">
          <h1 className="vm-np__title">{track.title}</h1>
          <p className="vm-np__artist">
            <Link to={`/artists/${r.artistId}`}>{artistById(r.artistId).name}</Link> · <Link to={`/release/${r.id}`}>{r.title}</Link>
          </p>
          <p className="vm-np__copy">
            {FORMAT_LABEL[r.format]} · {v.name}{copy ? ` · No. ${pad4(copy.serial)}` : ' · Preview'}
            {copy?.firstPress && <> · <span className="vm-fp-mark">First Press</span></>}
          </p>
        </div>

        <div className="vm-np__progress">
          <input type="range" min={0} max={track.duration} step={1} value={Math.floor(p.position)} aria-label="Position in song"
            aria-valuetext={`${fmtTime(p.position)} of ${fmtTime(track.duration)}`}
            onChange={(e) => p.seek(Number(e.target.value))} style={{ ['--pct' as string]: `${(p.position / track.duration) * 100}%` }} />
          <div className="vm-np__times"><span>{fmtTime(p.position)}</span><span>-{fmtTime(Math.max(0, track.duration - p.position))}</span></div>
        </div>

        <div className="vm-np__transport">
          <button type="button" onClick={p.prev} aria-label="Previous song"><SkipGlyph dir="prev" size={24} /></button>
          <button type="button" className="vm-np__play" onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play'}><PlayGlyph playing={p.playing} size={28} /></button>
          <button type="button" onClick={p.next} aria-label="Next song"><SkipGlyph dir="next" size={24} /></button>
        </div>

        <div className="vm-np__row">
          <div className="vm-np__mode" role="radiogroup" aria-label="Listening mode">
            {(['original', 'vinylmode'] as ListeningMode[]).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={p.mode === m} className={p.mode === m ? 'is-active' : ''} onClick={() => p.setMode(m)}>
                {m === 'original' ? 'Original' : 'VinylMode'}
              </button>
            ))}
          </div>
          <label className="vm-np__volume">
            <VolumeGlyph />
            <span className="vm-visually-hidden">Volume</span>
            <input type="range" min={0} max={1} step={0.01} value={p.volume} onChange={(e) => p.setVolume(Number(e.target.value))}
              style={{ ['--pct' as string]: `${p.volume * 100}%` }} />
          </label>
        </div>
        <p className="vm-np__note">
          {p.mode === 'vinylmode' ? 'The artist-approved presentation, rendered by the private VinylMode engine.' : 'The master exactly as the artist delivered it.'}
          {' '}In this prototype both play the same generated demo audio.
        </p>

        <div className="vm-np__tabs" role="tablist" aria-label="About this record">
          {([['lyrics', 'Lyrics'], ['sides', 'Sides'], ['next', 'Up Next']] as [Panel, string][]).map(([id, text]) => (
            <button key={id} type="button" role="tab" aria-selected={panel === id} className={panel === id ? 'is-active' : ''} onClick={() => setPanel(id)}>{text}</button>
          ))}
        </div>

        <div className="vm-np__body" role="tabpanel">
          {panel === 'lyrics' && (
            track.lyrics ? (
              <div className="vm-np__lyrics">
                <p>{track.lyrics}</p>
                <span className="vm-np__credit">Lyrics provided by {artistById(r.artistId).name}</span>
              </div>
            ) : <p className="vm-np__quiet">No lyrics for this song yet.</p>
          )}

          {panel === 'sides' && (
            <div className="vm-np__sides">
              {sideIdx > 0 && (
                <button type="button" className="vm-np__more" onClick={() => setShowPrev((x) => !x)} aria-expanded={showPrev}>
                  {showPrev ? 'Hide previous sides ↓' : 'Show previous sides ↑'}
                </button>
              )}
              {sides.map((s, si) => (si < sideIdx && !showPrev ? null : (
                <section key={s.label} aria-label={`Side ${s.label}`}>
                  <h2 className="vm-np__side">Side {s.label}{si === sideIdx && <span className="vm-np__dot" aria-label="playing" />}</h2>
                  <ol>
                    {s.tracks.map((t, k) => {
                      const i = s.start + k;
                      const cur = i === trackIdx;
                      return (
                        <li key={t.title} className={cur ? 'is-current' : i < trackIdx ? 'is-past' : ''}>
                          <button type="button" onClick={() => p.selectTrack(i)} aria-current={cur ? 'true' : undefined}>
                            <span className="vm-np__code">{s.label}{k + 1}</span>
                            <span className="vm-np__t">{t.title}</span>
                            <span className="vm-np__d">{cur ? `-${fmtTime(Math.max(0, t.duration - p.position))}` : fmtTime(t.duration)}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              )))}
            </div>
          )}

          {panel === 'next' && (
            <div className="vm-np__next">
              <ul>
                {queued.map((c) => <UpNextItem key={c.id} copy={c} onRemove={() => p.dequeue(c.id)} />)}
                {p.upNext?.from === 'shelf' && <UpNextItem copy={p.upNext.copy} note="Next on your shelf" />}
              </ul>
              {!p.upNext && <p className="vm-np__quiet">When this record ends, the music stops. Add a record from your shelf.</p>}
              {adding ? (
                <ul className="vm-np__picker" aria-label="Your shelf">
                  {addable.map((c) => {
                    const rr = releaseById(c.releaseId);
                    return (
                      <li key={c.id}>
                        <button type="button" onClick={() => { p.enqueue(c.id); setAdding(false); }}>
                          <span className="vm-np__thumb"><Sleeve release={rr} sealed={c.sealed} bare /></span>
                          <span><b>{rr.title}</b><span>{artistById(rr.artistId).name}</span></span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <button type="button" className="vm-np__add" onClick={() => setAdding(true)}>
                  <span aria-hidden="true">+</span> Add a record from your shelf
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function UpNextItem({ copy, note, onRemove }: { copy: DemoCopy; note?: string; onRemove?: () => void }) {
  const r = releaseById(copy.releaseId);
  return (
    <li className="vm-np__item">
      <span className="vm-np__thumb"><Sleeve release={r} sealed={copy.sealed} bare /></span>
      <span className="vm-np__item-text">
        <b>{r.title}</b>
        <span>{artistById(r.artistId).name}{note ? ` · ${note}` : ''}</span>
      </span>
      <span className="vm-np__item-side">Side A</span>
      {onRemove && (
        <button type="button" className="vm-np__remove" onClick={onRemove} aria-label={`Remove ${r.title} from Up Next`}>
          <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      )}
    </li>
  );
}

/** Nothing on the platter yet: a quiet record and the shelf, one tap from playing. */
function EmptyDeck() {
  const p = usePlayer();
  const navigate = useNavigate();
  const { collection, history } = useDemo();
  const recent = history.map((h) => collection.find((c) => c.id === h.copyId)).filter((c): c is DemoCopy => !!c);
  const picks = [...new Map([...recent, ...shelfOrder(collection)].map((c) => [c.id, c])).values()].slice(0, 8);
  return (
    <div className="vm-np vm-np--empty">
      <div className="vm-np__stage">
        <div className="vm-np__record vm-np__record--still">
          <Disc appearance={{ size: 12, rpm: 33, material: { kind: 'solid', color: '#141110', finish: 'gloss' } }} />
        </div>
      </div>
      <div className="vm-np__panel">
        <h1 className="vm-np__title">Put a record on</h1>
        <p className="vm-np__quiet">Tap any record on your shelf and it starts playing here.</p>
        <ul className="vm-np__picks">
          {picks.map((c) => {
            const r = releaseById(c.releaseId);
            return (
              <li key={c.id}>
                <button type="button" onClick={() => p.load({ releaseId: r.id, variantId: c.variantId, copyId: c.id, track: 0 })}
                  aria-label={`Play ${r.title} by ${artistById(r.artistId).name}`}>
                  <Sleeve release={r} sealed={c.sealed} bare />
                  <span>{r.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" className="vm-np__add" onClick={() => navigate('/')}>Go to your collection</button>
      </div>
    </div>
  );
}
