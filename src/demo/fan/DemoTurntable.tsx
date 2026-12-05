import { useRef, useState, type PointerEvent } from 'react';
import type { DemoRelease, DemoVariant } from '../data';
import { Vinyl } from '../art/Record';

/*
 * Turntable geometry in a 100 × 80 view box: platter centre (40, 40), record radius 34,
 * tonearm pivot (85, 13), arm length 50. Angle 0 = arm at rest, pointing down.
 */
const PIVOT = { x: 85, y: 13 };
const ARM = 50;
const CENTER = { x: 40, y: 40 };
const dist = (deg: number) => {
  const t = (deg * Math.PI) / 180;
  return Math.hypot(PIVOT.x - ARM * Math.sin(t) - CENTER.x, PIVOT.y + ARM * Math.cos(t) - CENTER.y);
};
const solve = (d: number) => {
  let lo = 0, hi = 60;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (dist(m) > d) lo = m; else hi = m; }
  return lo;
};
const OUTER = solve(32.5);
const INNER = solve(15.5);

interface Props {
  release: DemoRelease | null;
  variant: DemoVariant | null;
  side: 'A' | 'B';
  playing: boolean;
  cueing: boolean;
  /** 0–1 through the current side. */
  progress: number;
  onToggle(): void;
  /** Needle dropped at a point on the side (0–1), or lifted (null). */
  onDrop(p: number | null): void;
}

export function DemoTurntable({ release, variant, side, playing, cueing, progress, onToggle, onDrop }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const onRecord = playing && release;
  const angle = drag ?? (onRecord ? OUTER + Math.min(1, Math.max(0, progress)) * (INNER - OUTER) : 0);
  const rpm45 = release?.format === 'single';

  const toAngle = (e: PointerEvent) => {
    const svg = svgRef.current!;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
    const deg = (Math.atan2(-(pt.x - PIVOT.x), pt.y - PIVOT.y) * 180) / Math.PI;
    return Math.max(0, Math.min(INNER + 1.5, deg));
  };
  const down = (e: PointerEvent) => {
    if (!release) return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setDrag(toAngle(e));
  };
  const move = (e: PointerEvent) => { if (drag !== null) setDrag(toAngle(e)); };
  const up = () => {
    if (drag === null) return;
    const a = drag;
    setDrag(null);
    onDrop(a >= OUTER - 1.5 ? Math.min(0.98, Math.max(0, (a - OUTER) / (INNER - OUTER))) : null);
  };

  return (
    <div className={`vm-tt${onRecord ? ' is-on' : ''}`}>
      <svg viewBox="0 0 100 80" className="vm-tt__svg" aria-hidden="true">
        {/* platter */}
        <circle cx={CENTER.x} cy={CENTER.y} r="36.5" fill="#2a2420" />
        <circle cx={CENTER.x} cy={CENTER.y} r="36.5" fill="none" stroke="#000" strokeOpacity="0.5" strokeWidth="0.4" />
        {Array.from({ length: 48 }, (_, i) => {
          const t = (i / 48) * Math.PI * 2;
          return <circle key={i} cx={CENTER.x + Math.cos(t) * 36} cy={CENTER.y + Math.sin(t) * 36} r="0.35" fill="#6b5f55" />;
        })}
        <circle cx={CENTER.x} cy={CENTER.y} r="35" fill="#151110" />
        {!release && (
          <g opacity="0.5">
            {[30, 24, 18].map((r) => <circle key={r} cx={CENTER.x} cy={CENTER.y} r={r} fill="none" stroke="#3a322c" strokeWidth="0.3" />)}
          </g>
        )}
        <circle cx={CENTER.x} cy={CENTER.y} r="1.1" fill="#c9c2b8" />
      </svg>
      {release && variant && (
        <div className={`vm-tt__record${playing ? ' is-spinning' : ''}${rpm45 ? ' is-45' : ''}`}
          style={{ left: `${CENTER.x - 34.5}%`, top: `${((CENTER.y - 34.5) / 80) * 100}%`, width: '69%' }}>
          <Vinyl release={release} variant={variant} side={side} />
        </div>
      )}
      <svg ref={svgRef} viewBox="0 0 100 80" className="vm-tt__svg vm-tt__svg--top" role="group" aria-label="Turntable controls">
        {/* speed + start/stop */}
        <g className="vm-tt__controls">
          <g role="button" tabIndex={release ? 0 : -1} aria-label={playing ? 'Stop' : 'Start'} className="vm-tt__start"
            onClick={release ? onToggle : undefined}
            onKeyDown={(e) => { if (release && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onToggle(); } }}>
            <rect x="4" y="69" width="11" height="6" rx="1" fill="#1b1613" stroke="#3a2f27" strokeWidth="0.3" />
            <text x="9.5" y="73" textAnchor="middle" fontSize="2.2" fill="#c9bfb2" fontFamily="Inter Variable, sans-serif" letterSpacing="0.2">{playing ? 'STOP' : 'START'}</text>
          </g>
          {['33', '45'].map((s, i) => {
            const active = release && ((s === '45') === rpm45);
            return (
              <g key={s}>
                <circle cx={21 + i * 7} cy="72" r="1.7" fill={active ? 'var(--vm-accent)' : '#2a221d'} stroke="#3a2f27" strokeWidth="0.3" />
                <text x={21 + i * 7} y="77.4" textAnchor="middle" fontSize="1.9" fill="#9c9184" fontFamily="Inter Variable, sans-serif">{s}</text>
              </g>
            );
          })}
        </g>

        {/* tonearm rest + pivot base */}
        <rect x="83.5" y="62" width="4" height="4.5" rx="0.8" fill="#1b1613" />
        <circle cx={PIVOT.x} cy={PIVOT.y} r="6" fill="#1d1916" stroke="#3a2f27" strokeWidth="0.4" />
        <g className={`vm-tt__arm${drag !== null ? ' is-drag' : cueing ? ' is-cue' : ''}`} style={{ transform: `rotate(${angle}deg)` }}>
          <line x1={PIVOT.x} y1={PIVOT.y - 7} x2={PIVOT.x} y2={PIVOT.y} stroke="#8d857c" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx={PIVOT.x} cy={PIVOT.y - 8} r="2.4" fill="#2c2622" stroke="#8d857c" strokeWidth="0.4" />
          <path d={`M${PIVOT.x} ${PIVOT.y} L ${PIVOT.x} ${PIVOT.y + ARM - 7} L ${PIVOT.x - 2.2} ${PIVOT.y + ARM - 3}`} fill="none" stroke="#cfc8be" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
          <g className="vm-tt__head" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
            role="slider" tabIndex={release ? 0 : -1} aria-label="Tonearm: drag onto the record to drop the needle"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}
            onKeyDown={(e) => {
              if (!release) return;
              if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onDrop(Math.min(0.98, progress + 0.05));
              if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onDrop(Math.max(0, progress - 0.05));
              if (e.key === 'Escape') onDrop(null);
            }}>
            <rect x={PIVOT.x - 5} y={PIVOT.y + ARM - 6} width="5.5" height="7" rx="0.8" fill="#2a2420" stroke="#cfc8be" strokeWidth="0.35"
              transform={`rotate(20 ${PIVOT.x - 2.2} ${PIVOT.y + ARM - 3})`} />
            <circle cx={PIVOT.x - 2.2} cy={PIVOT.y + ARM - 1} r="6" fill="transparent" />
          </g>
        </g>
      </svg>
    </div>
  );
}
