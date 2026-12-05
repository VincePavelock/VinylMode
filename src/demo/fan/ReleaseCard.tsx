import { Link } from 'react-router-dom';
import { artistById, FORMAT_SHORT, money, type DemoRelease } from '../data';
import { Sleeve } from '../art/Record';
import { useDemo } from '../store';

/** Remaining copies across all editions of a release. */
export function useAvailability(r: DemoRelease) {
  const { soldFor } = useDemo();
  const total = r.variants.reduce((a, v) => a + v.editionSize, 0);
  const sold = r.variants.reduce((a, v) => a + soldFor(r.id, v.id), 0);
  return { total, sold, left: total - sold };
}

export function ReleaseCard({ release: r, note }: { release: DemoRelease; note?: string }) {
  const a = artistById(r.artistId);
  const { total, sold, left } = useAvailability(r);
  const from = Math.min(...r.variants.map((v) => v.price));
  return (
    <Link to={`/release/${r.id}`} className="vm-rcard">
      <div className="vm-rcard__sleeve">
        <Sleeve release={r} />
        {r.firstPress.open && <span className="vm-rcard__tag">First Press open</span>}
        {r.status === 'upcoming' && <span className="vm-rcard__tag">Pre-order</span>}
      </div>
      <span className="vm-rcard__title">{r.title}</span>
      <span className="vm-rcard__artist">{a.name}</span>
      <span className="vm-rcard__meta">
        <span>{FORMAT_SHORT[r.format]} · from {money(from)}</span>
        <span className={left === 0 ? 'is-sold' : ''}>{left === 0 ? 'Sold out' : note ?? `${left} of ${total} left`}</span>
      </span>
      <span className="vm-meter" aria-hidden="true"><span style={{ width: `${(sold / total) * 100}%` }} /></span>
    </Link>
  );
}
