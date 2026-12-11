import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { artistById, releaseById, variantOf, type DemoCopy } from '../data';
import { Sleeve, Vinyl } from '../art/Record';
import './PulledRecord.css';

interface Props {
  copy: DemoCopy;
  /** The shelf has come to rest: the record slides partway out of its sleeve. */
  settled: boolean;
  onPlay(): void;
  onOpen(): void;
}

/**
 * The record nearest the middle of the shelf, stood face-out on the ledge.
 * Tap it, or draw the record out of its sleeve, and it plays.
 * Swipe it up to look inside the sleeve.
 */
export function PulledRecord({ copy, settled, onPlay, onOpen }: Props) {
  const r = releaseById(copy.releaseId);
  const v = variantOf(r, copy.variantId);
  const a = artistById(r.artistId);
  const el = useRef<HTMLButtonElement>(null);
  const g = useRef<{ x: number; y: number; t: number; w: number; moved: boolean } | null>(null);
  const [pull, setPull] = useState<number | null>(null);
  const handled = useRef(false);

  const onDown = (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    g.current = { x: e.clientX, y: e.clientY, t: performance.now(), w: el.current?.offsetWidth ?? 300, moved: false };
    el.current?.setPointerCapture(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent) => {
    const s = g.current;
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.moved && Math.hypot(dx, dy) > 8) s.moved = true;
    if (s.moved && Math.abs(dx) > Math.abs(dy)) setPull(Math.max(0, Math.min(1, dx / s.w)));
  };
  const onUp = (e: ReactPointerEvent) => {
    const s = g.current;
    g.current = null;
    if (!s) return;
    handled.current = s.moved;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    const quick = performance.now() - s.t < 400;
    if (s.moved && dy < -50 && Math.abs(dy) > Math.abs(dx) * 1.3) { setPull(null); onOpen(); return; }
    if (s.moved && (dx > s.w * 0.28 || (quick && dx > 50))) { setPull(1); onPlay(); return; }
    setPull(null);
  };
  const onClick = () => {
    if (handled.current) { handled.current = false; return; }
    onPlay();
  };

  const style = pull === null ? undefined : ({ '--pull': pull } as CSSProperties);
  return (
    <div className={`vm-pulled${settled && !copy.sealed ? ' is-out' : ''}${pull !== null ? ' is-pulling' : ''}`} style={style}>
      <button
        ref={el}
        type="button"
        className="vm-pulled__record"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => { g.current = null; setPull(null); }}
        onClick={onClick}
        aria-label={`Play ${r.title} by ${a.name}`}
        data-swipe-ignore
      >
        <span className="vm-pulled__disc" aria-hidden="true"><Vinyl release={r} variant={v} /></span>
        <span className="vm-pulled__sleeve">
          <Sleeve release={r} sealed={copy.sealed} firstPress={copy.firstPress ? { serial: copy.serial, editionSize: v.editionSize } : null} />
        </span>
      </button>
      <div className="vm-pulled__caption">
        <p className="vm-pulled__title">{r.title}</p>
        <p className="vm-pulled__artist">{a.name}</p>
        <button type="button" className="vm-pulled__open" onClick={onOpen}>Look inside</button>
      </div>
    </div>
  );
}
