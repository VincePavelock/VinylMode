import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { artistById, FORMAT_SHORT, money, type DemoRelease } from '../data';
import { Sleeve } from '../art/Record';
import { useAvailability } from './ReleaseCard';
import './RecordBin.css';

export interface Bin { id: string; label: string; releases: DemoRelease[]; note?: (r: DemoRelease) => string | undefined }

/**
 * A record-store bin: sleeves stand one behind another; flick sideways (or use
 * the arrows) to flip through, tap the front record to pull it out.
 */
export function RecordBin({ bins }: { bins: Bin[] }) {
  const navigate = useNavigate();
  const [binId, setBinId] = useState(bins[0]?.id ?? '');
  const [front, setFront] = useState(0);
  const [pulled, setPulled] = useState<string | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const flicked = useRef(false);
  const bin = bins.find((b) => b.id === binId) ?? bins[0];
  const list = bin?.releases ?? [];
  useEffect(() => { setFront(0); }, [binId]);

  const go = (i: number) => setFront(Math.max(0, Math.min(list.length - 1, i)));
  const pull = (r: DemoRelease) => {
    setPulled(r.id);
    window.setTimeout(() => navigate(`/release/${r.id}`), 300);
  };
  const onDown = (e: ReactPointerEvent) => { start.current = { x: e.clientX, y: e.clientY }; flicked.current = false; };
  const onUp = (e: ReactPointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(e.clientY - s.y)) {
      flicked.current = true;
      go(front + (dx < 0 ? 1 : -1));
    }
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go(front + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(front - 1); }
  };
  if (!bin || list.length === 0) return null;
  const current = list[Math.min(front, list.length - 1)]!;

  return (
    <section className="vm-bin" aria-label="Record bins">
      <div className="vm-bin__tabs" role="tablist" aria-label="Bins">
        {bins.map((b) => (
          <button key={b.id} type="button" role="tab" aria-selected={b.id === bin.id} className={b.id === bin.id ? 'is-active' : ''} onClick={() => setBinId(b.id)}>
            {b.label}
          </button>
        ))}
      </div>

      <div className="vm-bin__stage">
        <div className="vm-bin__crate" role="group" aria-roledescription="record bin" aria-label={`${bin.label}: ${list.length} records`}
          tabIndex={0} onKeyDown={onKey} onPointerDown={onDown} onPointerUp={onUp} data-swipe-ignore>
          {list.map((r, i) => {
            const d = i - front;
            if (d < -2 || d > 6) return null;
            return (
              <button key={r.id} type="button" tabIndex={-1}
                className={`vm-bin__sleeve${d < 0 ? ' is-flipped' : ''}${d === 0 ? ' is-front' : ''}${pulled === r.id ? ' is-pulled' : ''}`}
                style={{ '--d': d, zIndex: 20 - d } as CSSProperties}
                aria-hidden={d !== 0}
                onClick={() => { if (flicked.current) return; if (d === 0) pull(r); else go(i); }}>
                <Sleeve release={r} />
              </button>
            );
          })}
          <span className="vm-bin__box" aria-hidden="true" />
        </div>
      </div>

      <BinCaption release={current} note={bin.note?.(current)} index={front} total={list.length}
        onPrev={() => go(front - 1)} onNext={() => go(front + 1)} onPull={() => pull(current)} />
    </section>
  );
}

function BinCaption({ release: r, note, index, total, onPrev, onNext, onPull }: {
  release: DemoRelease; note?: string; index: number; total: number; onPrev(): void; onNext(): void; onPull(): void;
}) {
  const { total: size, sold, left } = useAvailability(r);
  const from = Math.min(...r.variants.map((v) => v.price));
  return (
    <div className="vm-bin__caption" aria-live="polite">
      <button type="button" className="vm-bin__arrow" onClick={onPrev} disabled={index === 0} aria-label="Previous record">‹</button>
      <div className="vm-bin__text">
        <p className="vm-bin__title">{r.title}</p>
        <p className="vm-bin__artist">{artistById(r.artistId).name}</p>
        <p className="vm-bin__meta">
          {FORMAT_SHORT[r.format]} · from {money(from)} · {left === 0 ? 'Sold out' : note ?? `${left} of ${size} left`}
          {r.firstPress.open && <> · <span className="vm-fp-mark">First Press open</span></>}
        </p>
        <span className="vm-meter vm-bin__meter" aria-hidden="true"><span style={{ width: `${(sold / size) * 100}%` }} /></span>
        <button type="button" className="vm-bin__pull" onClick={onPull}>Pull it out</button>
        <p className="vm-bin__count">{index + 1} of {total}</p>
      </div>
      <button type="button" className="vm-bin__arrow" onClick={onNext} disabled={index >= total - 1} aria-label="Next record">›</button>
    </div>
  );
}
