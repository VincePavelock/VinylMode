import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { artistById, fmtDate, pad4, releaseById, variantOf, type DemoCopy } from '../data';
import { BackCover, CoverArt } from '../art/CoverArt';
import { Vinyl } from '../art/Record';
import { useDemo } from '../store';
import { usePlayer } from '../audio/PlayerContext';
import { PlayGlyph } from './Controls';
import './RecordViewer.css';

type View = 'front' | 'back' | 'inside';

const FP_REASON = {
  first_24_hours: 'Bought within 24 hours of release',
  first_100_owners: 'Among the first 100 owners of this release',
};
const ORIGIN = { purchase: 'Original purchase', pre_order: 'Pre-order', resale: 'Bought from a collector', gift: 'Received as a gift' };

/**
 * The record as an object: turn the jacket over to read the back, open the
 * gatefold to find the liner notes and this copy's numbered insert, and pull the
 * disc from the sleeve to play it.
 */
export function RecordViewer({ copy, onClose }: { copy: DemoCopy; onClose: () => void }) {
  const r = releaseById(copy.releaseId);
  const v = variantOf(r, copy.variantId);
  const artist = artistById(r.artistId);
  const { unseal } = useDemo();
  const player = usePlayer();
  const navigate = useNavigate();
  const [view, setView] = useState<View>('front');
  const [discOut, setDiscOut] = useState(false);
  const [drag, setDrag] = useState(0);
  const [fit, setFit] = useState(1);
  const dragStart = useRef<number | null>(null);
  const swipe = useRef<{ x: number; y: number; t: number } | null>(null);
  const objRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, []);
  // The disc eases out of the sleeve once the jacket is facing you.
  useEffect(() => {
    if (view !== 'front' || copy.sealed) { setDiscOut(false); return; }
    const t = window.setTimeout(() => setDiscOut(true), 380);
    return () => window.clearTimeout(t);
  }, [view, copy.sealed]);
  // An open gatefold is twice as wide: scale it to the screen.
  useEffect(() => {
    const measure = () => {
      const s = objRef.current?.offsetWidth ?? 400;
      setFit(Math.min(1, (window.innerWidth * 0.94) / (s * 2)));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const play = () => {
    player.load({ releaseId: r.id, variantId: v.id, copyId: copy.id, track: 0 });
    onClose();
    navigate('/player');
  };
  const open = (next: View) => {
    if (next === 'inside' && copy.sealed) unseal(copy.id);
    setView(next);
  };

  // Drag the jacket sideways to turn it over; swipe it up to open it, down to close it.
  const onDown = (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    swipe.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (view === 'inside') return;
    dragStart.current = e.clientX;
  };
  const onSwipeEnd = (e: ReactPointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || performance.now() - s.t > 500) return false;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dy) < 50 || Math.abs(dy) < Math.abs(dx) * 1.3) return false;
    if (dy < 0 && view !== 'inside') open('inside');
    else if (dy > 0 && view === 'inside') setView('front');
    else if (dy > 0) onClose();
    else return false;
    return true;
  };
  const onMove = (e: ReactPointerEvent) => {
    if (dragStart.current === null) return;
    const dx = e.clientX - dragStart.current;
    if (!drag && Math.abs(dx) < 8) return;
    if (swipe.current && !drag && Math.abs(e.clientY - swipe.current.y) > Math.abs(dx)) return;
    // Capture only once it is clearly a drag, so a tap on the disc still plays.
    const el = e.currentTarget as HTMLElement;
    if (!el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
    setDrag(Math.max(-180, Math.min(180, dx * 0.6)) || 0.01);
  };
  const onUp = (e: ReactPointerEvent) => {
    if (onSwipeEnd(e)) { dragStart.current = null; setDrag(0); return; }
    if (dragStart.current === null) return;
    dragStart.current = null;
    if (Math.abs(drag) > 70) setView((cur) => (cur === 'front' ? 'back' : 'front'));
    setDrag(0);
  };

  const style = { '--fit': fit, '--drag': `${drag}deg` } as CSSProperties;
  const half = Math.ceil(r.tracks.length / 2);

  return createPortal(
    <div className="vm-objview" role="dialog" aria-modal="true" aria-label={`${r.title} by ${artist.name}`}>
      <div className="vm-objview__backdrop" onClick={onClose} />
      <header className="vm-objview__head">
        <div>
          <p className="vm-objview__title">{r.title}</p>
          <Link to={`/artists/${artist.id}`} className="vm-objview__artist" onClick={onClose}>{artist.name}</Link>
        </div>
        <button ref={closeRef} type="button" className="vm-objview__close" onClick={onClose} aria-label="Put the record back on the shelf">
          <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </header>

      <div className="vm-objview__stage">
        <div ref={objRef} className={`vm-obj${drag ? ' is-dragging' : ''}`} data-view={view} style={style}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { dragStart.current = null; swipe.current = null; setDrag(0); }}>
          <button type="button" className={`vm-obj__disc${discOut ? ' is-out' : ''}`} onClick={play}
            aria-label={`Play ${r.title}`} tabIndex={discOut ? 0 : -1}>
            <Vinyl release={r} variant={v} />
          </button>
          <div className="vm-obj__book">
            <div className="vm-obj__base">
              <section className="vm-obj__face vm-obj__face--inner-right" aria-hidden={view !== 'inside'}>
                <div className="vm-obj__insert">
                  <p className="vm-obj__kicker">This copy</p>
                  <p className="vm-obj__serial">No. {pad4(copy.serial)} <span>of {pad4(v.editionSize)}</span></p>
                  {copy.firstPress && (
                    <p className="vm-obj__fp"><span className="vm-fp-mark">First Press</span> {FP_REASON[copy.firstPress.reason]}, {fmtDate(copy.firstPress.qualifiedAt)}. Permanent; it stays with this copy if gifted or resold.</p>
                  )}
                  <dl className="vm-obj__facts">
                    <div><dt>Edition</dt><dd>{v.name}</dd></div>
                    <div><dt>Condition</dt><dd>{copy.sealed ? 'Sealed' : `Played ${copy.playCount}×`}</dd></div>
                    <div><dt>Released</dt><dd>{fmtDate(r.releaseDate)}</dd></div>
                    <div><dt>Label</dt><dd>{r.label} · {r.catalog}</dd></div>
                  </dl>
                  <ol className="vm-obj__prov">
                    {copy.provenance.map((p, i) => <li key={i}>{fmtDate(p.date)} · {p.owner} · {ORIGIN[p.type]}</li>)}
                  </ol>
                </div>
                <dl className="vm-obj__credits">
                  {r.credits.map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}
                </dl>
              </section>
              <section className="vm-obj__face vm-obj__face--back" aria-hidden={view !== 'back'}>
                <BackCover release={r} />
              </section>
            </div>
            <div className="vm-obj__leaf">
              <section className="vm-obj__face vm-obj__face--front" aria-hidden={view !== 'front'}>
                <CoverArt release={r} />
                {copy.sealed && <span className="vm-sleeve__wrap" aria-hidden="true" />}
              </section>
              <section className="vm-obj__face vm-obj__face--inner-left" aria-hidden={view !== 'inside'}>
                <p className="vm-obj__kicker">Liner notes</p>
                <p className="vm-obj__notes">{r.linerNotes}</p>
                <p className="vm-obj__sides">
                  {r.tracks.map((t, i) => (
                    <span key={t.title}><b>{i < half ? `A${i + 1}` : `B${i + 1 - half}`}</b> {t.title}</span>
                  ))}
                </p>
              </section>
            </div>
          </div>
        </div>
        <p className="vm-objview__plate">
          {view === 'inside' ? 'Swipe down to close it' : 'Drag to turn it over · swipe up to open it'}
        </p>
      </div>

      <div className="vm-objview__controls">
        <div className="vm-objview__views" role="group" aria-label="Look at">
          {(['front', 'back', 'inside'] as View[]).map((x) => (
            <button key={x} type="button" aria-pressed={view === x} className={view === x ? 'is-active' : ''} onClick={() => open(x)}>
              {{ front: 'Front', back: 'Back', inside: 'Open' }[x]}
            </button>
          ))}
        </div>
        <button type="button" className="vm-objview__play" onClick={play}>
          <PlayGlyph playing={false} size={16} /><span>{copy.sealed ? 'Unseal & play' : 'Play'}</span>
        </button>
      </div>
    </div>,
    document.body,
  );
}
