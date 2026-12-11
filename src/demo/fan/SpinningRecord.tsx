import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { fmtTime, type DemoRelease, type DemoVariant } from '../data';
import { CoverArt } from '../art/CoverArt';
import { Vinyl } from '../art/Record';
import './SpinningRecord.css';

interface Props {
  release: DemoRelease;
  variant: DemoVariant;
  spinning: boolean;
  position: number;
  duration: number;
  playing: boolean;
  onToggle(): void;
  onSeek(seconds: number): void;
}

/** Seconds of music per full turn of the record while scrubbing by hand. */
const SECONDS_PER_TURN = 30;

/**
 * The record on the platter, filling the screen. Tap to play or pause; turn it
 * with a finger to move through the song. Rotation is visual only: audio always
 * plays at true pitch and tempo.
 */
export function SpinningRecord({ release, variant, spinning, position, duration, playing, onToggle, onSeek }: Props) {
  const el = useRef<HTMLButtonElement>(null);
  const grab = useRef<{ cx: number; cy: number; last: number; total: number; from: number; moved: boolean } | null>(null);
  const [scrub, setScrub] = useState<{ angle: number; secs: number } | null>(null);
  const turned = useRef(false);

  const angleAt = (e: ReactPointerEvent, cx: number, cy: number) => (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
  const onDown = (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    const r = el.current!.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    grab.current = { cx, cy, last: angleAt(e, cx, cy), total: 0, from: position, moved: false };
  };
  const onMove = (e: ReactPointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const a = angleAt(e, g.cx, g.cy);
    let d = a - g.last;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    g.last = a;
    g.total += d;
    if (!g.moved && Math.abs(g.total) > 6) {
      g.moved = true;
      el.current?.setPointerCapture(e.pointerId);
    }
    if (g.moved) {
      const secs = Math.max(0, Math.min(duration - 1, g.from + (g.total / 360) * SECONDS_PER_TURN));
      setScrub({ angle: g.total, secs });
    }
  };
  const onUp = () => {
    const g = grab.current;
    grab.current = null;
    if (!g) return;
    turned.current = g.moved;
    if (g.moved && scrub) onSeek(scrub.secs);
    setScrub(null);
  };
  const onClick = () => {
    // A turn of the record is not a tap.
    if (turned.current) { turned.current = false; return; }
    onToggle();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); onSeek(Math.min(duration - 1, position + 10)); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); onSeek(Math.max(0, position - 10)); }
  };

  const style = {
    '--spr': release.format === 'single' ? '1.333s' : '1.8s',
    '--turn': `${scrub?.angle ?? 0}deg`,
  } as CSSProperties;
  return (
    <button
      ref={el}
      type="button"
      className={`vm-spinrec${spinning && !scrub ? ' is-spinning' : ''}${scrub ? ' is-scrubbing' : ''}`}
      style={style}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={() => { grab.current = null; setScrub(null); }}
      onClick={onClick}
      onKeyDown={onKey}
      aria-label={`${playing ? 'Pause' : 'Play'} ${release.title}. Turn the record, or use the arrow keys, to move through the song.`}
      data-swipe-ignore
    >
      <span className="vm-spinrec__turn">
        <span className="vm-spinrec__disc">
          <Vinyl release={release} variant={variant} />
          <span className="vm-spinrec__label" aria-hidden="true"><CoverArt release={release} bare /></span>
          <span className="vm-spinrec__hole" aria-hidden="true" />
        </span>
      </span>
      <span className="vm-spinrec__sheen" aria-hidden="true" />
      {scrub && <span className="vm-spinrec__time" aria-hidden="true">{fmtTime(scrub.secs)}</span>}
    </button>
  );
}
