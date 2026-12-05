import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

/*
 * Small chart kit for the demo, following the dataviz method: thin marks, hairline
 * recessive grid, one axis, legend + direct labels, hover/focus tooltips, and a
 * table view for every chart. Series colours were validated for the dark surface:
 * amber #c08d3a and blue #3f8fd6 (CVD ΔE 22.6, normal-vision ΔE 25.2, both ≥ 3:1).
 */
export const SERIES = { amber: '#c08d3a', blue: '#3f8fd6' };

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.floor(e!.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

const nice = (max: number) => {
  if (max <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(max)));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((v) => v >= max)!;
};
const fmtN = (n: number) => (n >= 10000 ? `${(n / 1000).toFixed(0)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)));
const fmtD = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export interface Series { key: string; label: string; color: string }

interface ChartFrameProps { title: string; subtitle?: string; legend?: Series[]; table: ReactNode; children: ReactNode; legendShape?: 'line' | 'rect' }

export function ChartFrame({ title, subtitle, legend, table, children, legendShape = 'line' }: ChartFrameProps) {
  const [tableView, setTableView] = useState(false);
  return (
    <figure className="vm-chart">
      <figcaption className="vm-chart__head">
        <div>
          <h3 className="vm-chart__title">{title}</h3>
          {subtitle && <p className="vm-chart__sub">{subtitle}</p>}
        </div>
        <button type="button" className="vm-link-btn vm-chart__toggle" onClick={() => setTableView((t) => !t)} aria-pressed={tableView}>
          {tableView ? 'Chart' : 'Table'}
        </button>
      </figcaption>
      {legend && legend.length > 1 && (
        <ul className="vm-chart__legend">
          {legend.map((s) => (
            <li key={s.key}><span className={`vm-chart__key vm-chart__key--${legendShape}`} style={{ background: s.color }} />{s.label}</li>
          ))}
        </ul>
      )}
      {tableView ? <div className="vm-chart__table">{table}</div> : children}
    </figure>
  );
}

interface LineProps {
  data: { date: string; values: Record<string, number> }[];
  series: Series[];
  height?: number;
  area?: boolean;
}

/** Line chart with crosshair tooltip; direct labels at line ends. */
export function LineChart({ data, series, height = 220, area }: LineProps) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const uid = useId();
  const pad = { l: 40, r: series.length > 1 ? 86 : 16, t: 12, b: 26 };
  const iw = w - pad.l - pad.r, ih = height - pad.t - pad.b;
  const max = nice(Math.max(1, ...data.flatMap((d) => series.map((s) => d.values[s.key] ?? 0))));
  const x = (i: number) => pad.l + (data.length < 2 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const xTicks = data.length > 1 ? [0, Math.floor((data.length - 1) / 2), data.length - 1] : [0];
  const move = (clientX: number) => {
    const rect = ref.current!.getBoundingClientRect();
    const i = Math.round(((clientX - rect.left - pad.l) / iw) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };
  const h = hover !== null ? data[hover] : null;
  return (
    <div ref={ref} className="vm-chart__plot" style={{ height }}
      onPointerMove={(e) => move(e.clientX)} onPointerLeave={() => setHover(null)}
      tabIndex={0} role="img" aria-label={`Line chart. ${series.map((s) => s.label).join(', ')}. Use arrow keys to read values.`}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') setHover((v) => Math.min(data.length - 1, (v ?? -1) + 1));
        if (e.key === 'ArrowLeft') setHover((v) => Math.max(0, (v ?? data.length) - 1));
      }}
      onBlur={() => setHover(null)}>
      <svg width={w} height={height} aria-hidden="true">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={pad.l + iw} y1={y(t)} y2={y(t)} stroke="var(--vm-line)" strokeWidth="1" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="vm-chart__tick">{fmtN(t)}</text>
          </g>
        ))}
        {xTicks.map((i) => (
          <text key={i} x={x(i)} y={height - 6} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} className="vm-chart__tick">{fmtD(data[i]!.date)}</text>
        ))}
        {series.map((s) => {
          const pts = data.map((d, i) => `${x(i)},${y(d.values[s.key] ?? 0)}`);
          return (
            <g key={s.key}>
              {area && <path d={`M${x(0)},${y(0)} L${pts.join(' L')} L${x(data.length - 1)},${y(0)} Z`} fill={s.color} opacity="0.12" />}
              <polyline points={pts.join(' ')} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            </g>
          );
        })}
        {series.length > 1 && (() => {
          const last = data[data.length - 1]!;
          const ys = series.map((s) => y(last.values[s.key] ?? 0));
          if (Math.abs(ys[0]! - ys[1]!) < 14) { const m = (ys[0]! + ys[1]!) / 2; ys[0] = ys[0]! < ys[1]! ? m - 7 : m + 7; ys[1] = ys[0]! < m ? m + 7 : m - 7; }
          return series.map((s, k) => <text key={s.key} x={pad.l + iw + 8} y={ys[k]! + 4} className="vm-chart__label">{s.label}</text>);
        })()}
        {h && (
          <g>
            <line x1={x(hover!)} x2={x(hover!)} y1={pad.t} y2={pad.t + ih} stroke="var(--vm-text-muted)" strokeWidth="1" />
            {series.map((s) => (
              <circle key={s.key} cx={x(hover!)} cy={y(h.values[s.key] ?? 0)} r="4.5" fill={s.color} stroke="var(--vm-bg-raised)" strokeWidth="2" />
            ))}
          </g>
        )}
      </svg>
      {h && (
        <div className="vm-chart__tip" id={uid} style={{ left: Math.min(w - 170, Math.max(0, x(hover!) + 12)), top: 8 }}>
          <p className="vm-chart__tip-date">{fmtD(h.date)}</p>
          {series.map((s) => (
            <p key={s.key} className="vm-chart__tip-row">
              <span className="vm-chart__tip-key" style={{ background: s.color }} />
              <strong>{Math.round(h.values[s.key] ?? 0).toLocaleString()}</strong><span>{s.label}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/** Column chart (one series) with per-bar hover/focus tooltip. */
export function ColumnChart({ data, valueKey, label, color = SERIES.amber, height = 220, format = (v: number) => v.toLocaleString() }:
  { data: { date: string; values: Record<string, number> }[]; valueKey: string; label: string; color?: string; height?: number; format?: (v: number) => string }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { l: 40, r: 12, t: 12, b: 26 };
  const iw = w - pad.l - pad.r, ih = height - pad.t - pad.b;
  const max = nice(Math.max(1, ...data.map((d) => d.values[valueKey] ?? 0)));
  const step = iw / data.length;
  const bw = Math.max(2, Math.min(18, step - 2));
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const ticks = [0, 0.5, 1].map((f) => f * max);
  return (
    <div ref={ref} className="vm-chart__plot" style={{ height }} onPointerLeave={() => setHover(null)}>
      <svg width={w} height={height} role="img" aria-label={`Column chart of ${label}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={pad.l + iw} y1={y(t)} y2={y(t)} stroke="var(--vm-line)" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="vm-chart__tick">{fmtN(t)}</text>
          </g>
        ))}
        {[0, data.length - 1].map((i) => (
          <text key={i} x={pad.l + step * i + step / 2} y={height - 6} textAnchor={i === 0 ? 'start' : 'end'} className="vm-chart__tick">{fmtD(data[i]!.date)}</text>
        ))}
        {data.map((d, i) => {
          const v = d.values[valueKey] ?? 0;
          const cx = pad.l + step * i + step / 2;
          const top = y(v), hgt = pad.t + ih - top;
          const r = Math.min(4, bw / 2, hgt);
          return (
            <g key={d.date} onPointerEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0}
              aria-label={`${fmtD(d.date)}: ${format(v)} ${label}`}>
              <rect x={pad.l + step * i} y={pad.t} width={step} height={ih} fill="transparent" />
              {v > 0 && (
                <path d={`M${cx - bw / 2},${pad.t + ih} V${top + r} Q${cx - bw / 2},${top} ${cx - bw / 2 + r},${top} H${cx + bw / 2 - r} Q${cx + bw / 2},${top} ${cx + bw / 2},${top + r} V${pad.t + ih} Z`}
                  fill={color} opacity={hover === null || hover === i ? 1 : 0.55} />
              )}
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div className="vm-chart__tip" style={{ left: Math.min(w - 150, Math.max(0, pad.l + step * hover + step)), top: 8 }}>
          <p className="vm-chart__tip-date">{fmtD(data[hover]!.date)}</p>
          <p className="vm-chart__tip-row"><strong>{format(data[hover]!.values[valueKey] ?? 0)}</strong><span>{label}</span></p>
        </div>
      )}
    </div>
  );
}

/** Ranked horizontal bars, one series, values labelled at bar ends. */
export function BarList({ data, color = SERIES.amber, format = (v: number) => v.toLocaleString() }:
  { data: { label: string; value: number }[]; color?: string; format?: (v: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="vm-barlist">
      {data.map((d) => (
        <li key={d.label} tabIndex={0} aria-label={`${d.label}: ${format(d.value)}`}>
          <span className="vm-barlist__label">{d.label}</span>
          <span className="vm-barlist__track"><span style={{ width: `${(d.value / max) * 100}%`, background: color }} /></span>
          <span className="vm-barlist__value">{format(d.value)}</span>
        </li>
      ))}
    </ul>
  );
}

export function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <table className="vm-table">
      <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{typeof c === 'number' ? c.toLocaleString() : c}</td>)}</tr>)}</tbody>
    </table>
  );
}

export function StatTile({ label, value, delta, note }: { label: string; value: string; delta?: number | null; note?: string }) {
  return (
    <div className="vm-stat">
      <p className="vm-stat__label">{label}</p>
      <p className="vm-stat__value">{value}</p>
      {delta !== undefined && delta !== null && Number.isFinite(delta) && (
        <p className="vm-stat__delta">{delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(0)}% <span>vs previous period</span></p>
      )}
      {note && <p className="vm-stat__note">{note}</p>}
    </div>
  );
}
