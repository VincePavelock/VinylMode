import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { artistById, fmtTime, releaseById, sideOfTrack, sidesOf, trackCode, variantOf, type DemoCopy } from '../data';
import { Sleeve } from '../art/Record';
import { shelfOrder } from '../shelf';
import { useDemo } from '../store';
import { usePlayer, type ListeningMode } from '../audio/PlayerContext';
import { Disc } from '../../components/Disc';
import { SpinningRecord, type Flick } from './SpinningRecord';
import { PlayGlyph, SkipGlyph } from './Controls';
import './PlayerDemo.css';

type Panel = 'lyrics' | 'sides' | 'next';
const PANELS: [Panel, string][] = [['lyrics', 'Lyrics'], ['sides', 'Sides'], ['next', 'Up Next']];
const HINT_KEY = 'vinylmode-demo-np-hint';

function hintSeen() {
  try { return localStorage.getItem(HINT_KEY) === '1'; } catch { return false; }
}

/**
 * Now Playing: the record is the screen. Turn it to move through the song,
 * flick it for the next or previous song, swipe it up for lyrics, sides and
 * Up Next, flick it down to stop. Buttons are there too, quietly.
 */
export function PlayerDemo() {
  const p = usePlayer();
  const r = p.release;
  const now = p.now;
  const trackIdx = now?.track ?? 0;
  const track = r?.tracks[trackIdx];
  const [panel, setPanel] = useState<Panel>('lyrics');
  const [sheet, setSheet] = useState(false);
  const [hint, setHint] = useState(() => !hintSeen());

  if (!r || !now || !track) return <EmptyDeck />;

  const artist = artistById(r.artistId);
  const v = variantOf(r, now.variantId);
  const side = sideOfTrack(r, trackIdx);
  // Whole seconds, counted the same way on both sides so they always add up to the song.
  const elapsed = Math.min(track.duration, Math.floor(p.position));
  const remaining = track.duration - elapsed;

  const learned = () => {
    if (!hint) return;
    setHint(false);
    try { localStorage.setItem(HINT_KEY, '1'); } catch { /* private mode */ }
  };
  const onFlick = (dir: Flick) => {
    learned();
    if (dir === 'left') p.next();
    else if (dir === 'right') p.prev();
    else if (dir === 'up') setSheet(true);
    else if (sheet) setSheet(false);
    else p.toggle();
  };
  const open = (id: Panel) => { setPanel(id); setSheet(true); };
  const style = { '--np-tint': r.cover.bg } as CSSProperties;

  return (
    <div className={`vm-np${sheet ? ' has-sheet' : ''}`} style={style}>
      <div className="vm-np__stage">
        <div className="vm-np__record">
          <SpinningRecord release={r} variant={v} spinning={p.playing && !p.cueing} playing={p.playing} position={p.position}
            duration={track.duration} onToggle={p.toggle} onSeek={(s) => { learned(); p.seek(s); }} onFlick={onFlick} />
        </div>
        {hint && (
          <p className="vm-np__hint">
            <span className="vm-np__hint-narrow">Turn the record to move through the song. Flick it for the next one. Swipe up for lyrics.</span>
            <span className="vm-np__hint-wide">Turn the record to move through the song. Flick it sideways for the next one.</span>
          </p>
        )}
      </div>

      <div className="vm-np__deck">
        <div className="vm-np__meta">
          <h1 className="vm-np__title">{track.title}</h1>
          <p className="vm-np__artist">
            <Link to={`/artists/${r.artistId}`}>{artist.name}</Link>
            <span aria-hidden="true"> · </span>
            <Link to={`/release/${r.id}`}>{r.title}</Link>
            <span className="vm-np__code"> · {trackCode(r, trackIdx)}{p.cueing ? ' · cueing' : ''}</span>
          </p>
        </div>

        <div className="vm-np__progress">
          <input type="range" min={0} max={track.duration} step={1} value={elapsed} aria-label="Position in song"
            aria-valuetext={`${fmtTime(elapsed)} of ${fmtTime(track.duration)}`}
            onChange={(e) => p.seek(Number(e.target.value))} style={{ ['--pct' as string]: `${(elapsed / track.duration) * 100}%` }} />
          <div className="vm-np__times"><span>{fmtTime(elapsed)}</span><span>−{fmtTime(remaining)}</span></div>
        </div>

        <div className="vm-np__transport">
          <button type="button" onClick={p.prev} aria-label="Previous song"><SkipGlyph dir="prev" size={26} /></button>
          <button type="button" className="vm-np__play" onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play'}><PlayGlyph playing={p.playing} size={30} /></button>
          <button type="button" onClick={p.next} aria-label="Next song"><SkipGlyph dir="next" size={26} /></button>
        </div>

        <div className="vm-np__foot">
          <div className="vm-np__mode" role="radiogroup" aria-label="Listening mode" aria-describedby="np-mode-note">
            {(['original', 'vinylmode'] as ListeningMode[]).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={p.mode === m} className={p.mode === m ? 'is-active' : ''} onClick={() => p.setMode(m)}>
                {m === 'original' ? 'Original' : 'VinylMode'}
              </button>
            ))}
          </div>
          <div className="vm-np__open">
            <button type="button" onClick={() => open('lyrics')} aria-label="Lyrics"><LyricsGlyph /></button>
            <button type="button" onClick={() => open('next')} aria-label="Sides and Up Next"><QueueGlyph /></button>
          </div>
        </div>
        <p className="vm-np__note" id="np-mode-note">Prototype: Original and VinylMode play the same demo audio.</p>
      </div>

      <RecordSheet panel={panel} setPanel={setPanel} open={sheet} onClose={() => setSheet(false)} sideLabel={side.label} />
    </div>
  );
}

/** Lyrics, Sides and Up Next. A sheet that rises over the controls on phones; a column beside the record on wide screens. */
function RecordSheet({ panel, setPanel, open, onClose, sideLabel }: {
  panel: Panel; setPanel(p: Panel): void; open: boolean; onClose(): void; sideLabel: string;
}) {
  const p = usePlayer();
  const { collection } = useDemo();
  const [showPrev, setShowPrev] = useState(false);
  const [adding, setAdding] = useState(false);
  const drag = useRef<{ y: number } | null>(null);
  const r = p.release!;
  const now = p.now!;
  const trackIdx = now.track;
  const track = r.tracks[trackIdx]!;
  const sides = sidesOf(r);
  const sideIdx = sides.findIndex((s) => s.label === sideLabel);
  const queued = p.queue.map((id) => collection.find((c) => c.id === id)).filter((c): c is DemoCopy => !!c);
  const addable = shelfOrder(collection).filter((c) => c.id !== now.copyId && !p.queue.includes(c.id));
  const elapsed = Math.floor(p.position);

  useEffect(() => { setShowPrev(false); setAdding(false); }, [now.releaseId]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Pull the sheet down by its handle to put it away.
  const onDown = (e: ReactPointerEvent) => { drag.current = { y: e.clientY }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); };
  const onUp = (e: ReactPointerEvent) => {
    if (drag.current && e.clientY - drag.current.y > 36) onClose();
    else if (drag.current && Math.abs(e.clientY - drag.current.y) < 6) onClose();
    drag.current = null;
  };

  return (
    <section className={`vm-np__sheet${open ? ' is-open' : ''}`} aria-label="Lyrics, sides and Up Next" data-swipe-ignore>
      <button type="button" className="vm-np__handle" onPointerDown={onDown} onPointerUp={onUp} aria-label="Close" />
      <div className="vm-np__tabs" role="tablist" aria-label="About this record">
        {PANELS.map(([id, text]) => (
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
          ) : (
            <div className="vm-np__nolyrics">
              <p className="vm-np__none">No lyrics for this song</p>
              <p className="vm-np__quiet">{artistById(r.artistId).name} hasn’t added lyrics for “{track.title}”.</p>
            </div>
          )
        )}

        {panel === 'sides' && (
          <div className="vm-np__sides">
            {sideIdx > 0 && (
              <button type="button" className="vm-np__more" onClick={() => setShowPrev((x) => !x)} aria-expanded={showPrev}>
                {showPrev ? 'Hide previous sides' : 'Show previous sides'}
              </button>
            )}
            {sides.map((s, si) => (si < sideIdx && !showPrev ? null : (
              <section key={s.label} aria-label={`Side ${s.label}`}>
                <h2 className="vm-np__side">Side {s.label}</h2>
                <ol>
                  {s.tracks.map((t, k) => {
                    const i = s.start + k;
                    const cur = i === trackIdx;
                    return (
                      <li key={t.title} className={cur ? 'is-current' : i < trackIdx ? 'is-past' : ''}>
                        <button type="button" onClick={() => p.selectTrack(i)} aria-current={cur ? 'true' : undefined}>
                          <span className="vm-np__n">{s.label}{k + 1}</span>
                          <span className="vm-np__t">{t.title}</span>
                          <span className="vm-np__d">{cur ? `−${fmtTime(t.duration - Math.min(t.duration, elapsed))}` : fmtTime(t.duration)}</span>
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
            {(queued.length > 0 || p.upNext) && (
              <ul>
                {queued.map((c) => <UpNextItem key={c.id} copy={c} onRemove={() => p.dequeue(c.id)} />)}
                {p.upNext?.from === 'shelf' && <UpNextItem copy={p.upNext.copy} note="Next on your shelf" />}
              </ul>
            )}
            {!p.upNext && <p className="vm-np__quiet">When this record ends, the music stops.</p>}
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
              <button type="button" className="vm-np__add" onClick={() => setAdding(true)}>Add a record from your shelf</button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function UpNextItem({ copy, note, onRemove }: { copy: DemoCopy; note?: string; onRemove?: () => void }) {
  const r = releaseById(copy.releaseId);
  return (
    <li className="vm-np__item">
      <span className="vm-np__thumb"><Sleeve release={r} sealed={copy.sealed} bare /></span>
      <span className="vm-np__item-text">
        <b>{r.title}</b>
        <span>{artistById(r.artistId).name} · {note ?? 'Side A'}</span>
      </span>
      {onRemove && (
        <button type="button" className="vm-np__remove" onClick={onRemove} aria-label={`Remove ${r.title} from Up Next`}>
          <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      )}
    </li>
  );
}

function LyricsGlyph() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M5 6h10M5 10.5h10M5 15h6" /><circle cx="17.5" cy="16.5" r="2" /><path d="M19.5 16.5V8l2-1" />
    </svg>
  );
}
function QueueGlyph() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M4 6.5h16M4 12h16M4 17.5h10" />
    </svg>
  );
}

/** Nothing on the platter yet: a quiet record and a few from the shelf. One tap plays. */
function EmptyDeck() {
  const p = usePlayer();
  const navigate = useNavigate();
  const { collection, history } = useDemo();
  const recent = history.map((h) => collection.find((c) => c.id === h.copyId)).filter((c): c is DemoCopy => !!c);
  const picks = [...new Map([...recent, ...shelfOrder(collection)].map((c) => [c.id, c])).values()].slice(0, 4);
  return (
    <div className="vm-np vm-np--empty">
      <div className="vm-np__stage">
        <div className="vm-np__record vm-np__record--still">
          <Disc appearance={{ size: 12, rpm: 33, material: { kind: 'solid', color: '#141110', finish: 'gloss' } }} />
        </div>
      </div>
      <div className="vm-np__deck">
        <h1 className="vm-np__title">Put a record on</h1>
        <ul className="vm-np__picks">
          {picks.map((c) => {
            const r = releaseById(c.releaseId);
            return (
              <li key={c.id}>
                <button type="button" onClick={() => p.load({ releaseId: r.id, variantId: c.variantId, copyId: c.id, track: 0 })}
                  aria-label={`Play ${r.title} by ${artistById(r.artistId).name}`}>
                  <Sleeve release={r} sealed={c.sealed} bare />
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" className="vm-np__shelf" onClick={() => navigate('/')}>Your collection</button>
      </div>
    </div>
  );
}
