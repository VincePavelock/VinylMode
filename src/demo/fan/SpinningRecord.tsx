import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { fmtTime, type DemoRelease, type DemoVariant } from '../data';
import { CoverArt } from '../art/CoverArt';
import { Vinyl } from '../art/Record';
import './SpinningRecord.css';

export type Flick = 'left' | 'right' | 'up' | 'down';

interface Props {
  release: DemoRelease;
  variant: DemoVariant;
  spinning: boolean;
  position: number;
  duration: number;
  playing: boolean;
  onToggle(): void;
  onSeek(seconds: number): void;
  /** A quick straight swipe across the record. */
  onFlick(dir: Flick): void;
}

/** Seconds of music per full turn of the record while scrubbing by hand. */
const SECONDS_PER_TURN = 30;
/** A swipe this fast and this straight is a flick, not a turn. */
const FLICK_MS = 320;
const FLICK_PX = 56;

interface Grab {
  cx: number; cy: number; x0: number; y0: number; t0: number;
  last: number; total: number; from: number; moved: boolean;
  v: number; vt: number;
}

/**
 * The record, filling the screen. It is handled, not tapped:
 * turn it to move through the song (let go mid-turn and it keeps spinning),
 * flick it left or right for the next or previous song, up for lyrics and sides,
 * down to stop or start. A tap also plays or pauses. Rotation is visual only:
 * audio always plays at true pitch and tempo.
 */
export function SpinningRecord({ release, variant, spinning, position, duration, playing, onToggle, onSeek, onFlick }: Props) {
  const el = useRef<HTMLButtonElement>(null);
  const grab = useRef<Grab | null>(null);
  const [scrub, setScrub] = useState<{ angle: number; secs: number } | null>(null);
  const handled = useRef(false);
  const glide = useRef(0);
  useEffect(() => () => cancelAnimationFrame(glide.current), []);

  const clampSecs = (s: number) => Math.max(0, Math.min(duration - 1, s));
  const secsFor = (g: Grab, angle: number) => clampSecs(g.from + (angle / 360) * SECONDS_PER_TURN);
  const angleAt = (x: number, y: number, cx: number, cy: number) => (Math.atan2(y - cy, x - cx) * 180) / Math.PI;

  const onDown = (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    cancelAnimationFrame(glide.current);
    const r = el.current!.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    grab.current = {
      cx, cy, x0: e.clientX, y0: e.clientY, t0: performance.now(),
      last: angleAt(e.clientX, e.clientY, cx, cy), total: 0, from: position, moved: false, v: 0, vt: performance.now(),
    };
    el.current?.setPointerCapture(e.pointerId);
  };

  const onMove = (e: ReactPointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const a = angleAt(e.clientX, e.clientY, g.cx, g.cy);
    let d = a - g.last;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    g.last = a;
    g.total += d;
    const now = performance.now();
    g.v = d / Math.max(1, now - g.vt);
    g.vt = now;
    if (!g.moved && (Math.abs(g.total) > 6 || Math.hypot(e.clientX - g.x0, e.clientY - g.y0) > 10)) g.moved = true;
    // Show the turn only once it is clearly a turn, so a flick does not flash a time.
    if (g.moved && now - g.t0 > 140) setScrub({ angle: g.total, secs: secsFor(g, g.total) });
  };

  const onUp = (e: ReactPointerEvent) => {
    const g = grab.current;
    grab.current = null;
    if (!g) return;
    handled.current = g.moved;
    if (!g.moved) { setScrub(null); return; }
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    const quick = performance.now() - g.t0 < FLICK_MS;
    if (quick && Math.max(Math.abs(dx), Math.abs(dy)) > FLICK_PX) {
      setScrub(null);
      if (Math.abs(dx) > Math.abs(dy) * 1.4) { onFlick(dx < 0 ? 'left' : 'right'); return; }
      if (Math.abs(dy) > Math.abs(dx) * 1.4) { onFlick(dy < 0 ? 'up' : 'down'); return; }
    }
    // Let go while turning and the record spins on, slowing to a stop.
    let angle = g.total;
    let v = Math.abs(g.v) > 0.25 ? g.v * 16 : 0;
    const settle = () => {
      if (Math.abs(v) < 0.3) { setScrub(null); onSeek(secsFor(g, angle)); return; }
      angle += v;
      v *= 0.92;
      setScrub({ angle, secs: secsFor(g, angle) });
      glide.current = requestAnimationFrame(settle);
    };
    settle();
  };

  const onClick = () => {
    // A turn or a flick is not a tap.
    if (handled.current) { handled.current = false; return; }
    onToggle();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); onSeek(Math.min(duration - 1, Math.floor(position) + 10)); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); onSeek(Math.max(0, Math.floor(position) - 10)); }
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
