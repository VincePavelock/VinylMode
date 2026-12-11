import { artistById, FORMAT_LABEL, pad4, releaseById, variantOf, type DemoCopy } from '../data';
import { Sleeve, Vinyl } from '../art/Record';
import { PlayGlyph } from './Controls';
import './PulledRecord.css';

interface Props {
  copy: DemoCopy;
  /** The shelf has come to rest: the record slides out of its sleeve. */
  settled: boolean;
  onPlay(): void;
  onOpen(): void;
}

/**
 * The record nearest the middle of the shelf, stood face-out on the ledge above
 * it. Tapping the record plays it; "Look inside" opens the sleeve.
 */
export function PulledRecord({ copy, settled, onPlay, onOpen }: Props) {
  const r = releaseById(copy.releaseId);
  const v = variantOf(r, copy.variantId);
  const a = artistById(r.artistId);
  return (
    <div className={`vm-pulled${settled && !copy.sealed ? ' is-out' : ''}`}>
      <button type="button" className="vm-pulled__record" onClick={onPlay} aria-label={`Play ${r.title} by ${a.name}`}>
        <span className="vm-pulled__disc" aria-hidden="true"><Vinyl release={r} variant={v} /></span>
        <span className="vm-pulled__sleeve">
          <Sleeve release={r} sealed={copy.sealed} firstPress={copy.firstPress ? { serial: copy.serial, editionSize: v.editionSize } : null} />
        </span>
      </button>
      <div className="vm-pulled__caption">
        <p className="vm-pulled__title">{r.title}</p>
        <p className="vm-pulled__artist">{a.name}</p>
        <p className="vm-pulled__meta">
          {FORMAT_LABEL[r.format]} · {v.name} · No. {pad4(copy.serial)}{copy.sealed ? ' · Sealed' : ''}
        </p>
        <div className="vm-pulled__actions">
          <button type="button" className="vm-pulled__play" onClick={onPlay}>
            <PlayGlyph playing={false} size={16} /><span>Play</span>
          </button>
          <button type="button" className="vm-pulled__open" onClick={onOpen}>Look inside</button>
        </div>
      </div>
    </div>
  );
}
