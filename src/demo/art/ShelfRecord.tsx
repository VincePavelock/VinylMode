import { forwardRef, type ButtonHTMLAttributes, type CSSProperties } from 'react';
import { artistById, releaseById, type DemoCopy } from '../data';
import './ShelfRecord.css';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  copy: DemoCopy;
  focused?: boolean;
  pulling?: boolean;
}

/**
 * One record standing on the shelf, spine out. Height follows the format
 * (7" < 10" < 12"); a First Press copy carries a thin foil line at the top of
 * its spine; sealed copies keep their shrink-wrap sheen; play count shows as
 * gentle edge wear.
 */
export const ShelfRecord = forwardRef<HTMLButtonElement, Props>(function ShelfRecord({ copy, focused, pulling, className, ...rest }, ref) {
  const r = releaseById(copy.releaseId);
  const a = artistById(r.artistId);
  const style = {
    '--rec-bg': r.cover.bg,
    '--rec-ink': r.cover.ink,
    '--rec-accent': r.cover.accent,
    '--rec-wear': Math.min(0.5, copy.playCount / 90).toFixed(2),
  } as CSSProperties;
  return (
    <button
      ref={ref}
      type="button"
      className={[
        'vm-shelfrec', `vm-shelfrec--${r.format}`,
        focused ? 'is-focus' : '', pulling ? 'is-pulling' : '', copy.sealed ? 'is-sealed' : '', className ?? '',
      ].join(' ')}
      style={style}
      {...rest}
    >
      <span className="vm-shelfrec__spine" aria-hidden="true">
        <span className="vm-shelfrec__text">
          <span className="vm-shelfrec__artist">{a.name}</span>
          <span className="vm-shelfrec__title">{r.title}</span>
        </span>
        <span className="vm-shelfrec__cat">{r.catalog.split('-')[1]}</span>
        {copy.firstPress && <span className="vm-shelfrec__fp" />}
      </span>
    </button>
  );
});
