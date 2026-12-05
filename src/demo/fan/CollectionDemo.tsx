import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { WoodShelf } from '../../components/WoodShelf';
import { artistById, FORMAT_SHORT, releaseById, type DemoCopy, type DemoFormat } from '../data';
import { ArtistMark, Sleeve, Spine } from '../art/Record';
import { useCollectedArtists, useDemo } from '../store';
import { RecordViewer } from './RecordViewer';

type Filter = 'all' | DemoFormat | 'firstPress' | 'sealed';
type Sort = 'added' | 'artist' | 'title' | 'released' | 'plays';

const FILTERS: [Filter, string][] = [['all', 'All'], ['album', 'Albums'], ['ep', 'EPs'], ['single', 'Singles'], ['firstPress', 'First Press'], ['sealed', 'Sealed']];
const SHELVES: [DemoFormat, string][] = [['album', '12-inch · Albums'], ['ep', '10-inch · EPs'], ['single', '7-inch · Singles']];

function label(c: DemoCopy) {
  const r = releaseById(c.releaseId);
  return `${r.title} by ${artistById(r.artistId).name}, ${FORMAT_SHORT[r.format]}${c.firstPress ? ', First Press' : ''}${c.sealed ? ', sealed' : ''}`;
}

export function CollectionDemo() {
  const { collection, mutes, toggleMute } = useDemo();
  const collected = useCollectedArtists();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('added');
  const [open, setOpen] = useState<DemoCopy | null>(null);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = collection.filter((c) => {
      const r = releaseById(c.releaseId);
      const a = artistById(r.artistId);
      if (q && !`${r.title} ${a.name} ${a.genre} ${r.label} ${r.tracks.map((t) => t.title).join(' ')}`.toLowerCase().includes(q)) return false;
      if (filter === 'firstPress') return !!c.firstPress;
      if (filter === 'sealed') return c.sealed;
      if (filter !== 'all') return r.format === filter;
      return true;
    });
    const key = (c: DemoCopy) => {
      const r = releaseById(c.releaseId);
      return { added: c.acquiredAt, artist: artistById(r.artistId).name, title: r.title, released: r.releaseDate, plays: String(c.playCount).padStart(5, '0') }[sort];
    };
    out.sort((a, b) => (sort === 'added' || sort === 'released' || sort === 'plays' ? key(b).localeCompare(key(a)) : key(a).localeCompare(key(b))));
    return out;
  }, [collection, query, filter, sort]);

  const recent = [...collection].sort((a, b) => b.acquiredAt.localeCompare(a.acquiredAt)).slice(0, 4);
  const fpCount = collection.filter((c) => c.firstPress).length;
  const filtering = query.trim() !== '' || filter !== 'all';

  return (
    <div className="vm-collection">
      <header className="vm-page-head">
        <p className="vm-eyebrow">My Shelf</p>
        <h1 className="vm-display vm-display--lg">Your collection</h1>
        <p className="vm-collection__stats">
          <span><strong>{collection.length}</strong> records</span>
          <span><strong>{collected.size}</strong> artists</span>
          <span><strong>{fpCount}</strong> First Press</span>
          <span><strong>{collection.filter((c) => c.sealed).length}</strong> still sealed</span>
        </p>
      </header>

      {!filtering && (
        <section className="vm-shelf-section" aria-labelledby="recent-h">
          <h2 id="recent-h" className="vm-shelf-label">Recently added</h2>
          <WoodShelf label="Recently added records, facing out">
            <div className="vm-faceout">
              {recent.map((c, i) => {
                const r = releaseById(c.releaseId);
                return (
                  <button key={c.id} type="button" className="vm-faceout__item" style={{ ['--lean' as string]: `${[-2.5, 1.5, -1, 2][i]}deg` }}
                    onClick={() => setOpen(c)} aria-label={`Open ${label(c)}`}>
                    <Sleeve release={r} sealed={c.sealed} />
                  </button>
                );
              })}
            </div>
          </WoodShelf>
        </section>
      )}

      <div className="vm-toolbar" role="search">
        <label className="vm-search">
          <span className="vm-visually-hidden">Search your collection</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search artists, records, songs" />
        </label>
        <div className="vm-chips" role="group" aria-label="Filter">
          {FILTERS.map(([id, text]) => (
            <button key={id} type="button" className={`vm-chip${filter === id ? ' is-active' : ''}`} aria-pressed={filter === id} onClick={() => setFilter(id)}>{text}</button>
          ))}
        </div>
        <label className="vm-select">
          <span>Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="added">Recently added</option>
            <option value="artist">Artist A–Z</option>
            <option value="title">Title A–Z</option>
            <option value="released">Release date</option>
            <option value="plays">Most played</option>
          </select>
        </label>
      </div>

      {list.length === 0 && <p className="vm-quiet-empty">No records on your shelves match that.</p>}

      <div className="vm-shelves">
        {SHELVES.map(([fmt, title]) => {
          const items = list.filter((c) => releaseById(c.releaseId).format === fmt);
          if (!items.length) return null;
          return (
            <section key={fmt} className={`vm-shelf-section vm-shelf-section--${fmt}`} aria-label={title}>
              <h2 className="vm-shelf-label">{title} <span>{items.length}</span></h2>
              <WoodShelf label={`${title} shelf`}>
                <div className="vm-spines">
                  {items.slice(1).map((c) => (
                    <button key={c.id} type="button" className="vm-spine-btn" onClick={() => setOpen(c)} aria-label={`Open ${label(c)}`} title={label(c)}>
                      <Spine release={releaseById(c.releaseId)} sealed={c.sealed} firstPress={!!c.firstPress} />
                    </button>
                  ))}
                  {items[0] && (
                    <button type="button" className="vm-spines__front" onClick={() => setOpen(items[0]!)} aria-label={`Open ${label(items[0])}`}>
                      <Sleeve release={releaseById(items[0].releaseId)} sealed={items[0].sealed} bare />
                    </button>
                  )}
                </div>
              </WoodShelf>
            </section>
          );
        })}
      </div>

      <section className="vm-section" aria-labelledby="aiyc-h">
        <div className="vm-section__head">
          <p className="vm-eyebrow">Artists in Your Collection</p>
          <h2 id="aiyc-h" className="vm-display vm-display--sm">You hear from artists because you own their records.</h2>
        </div>
        <ul className="vm-artist-cards">
          {[...collected.entries()].map(([id, count]) => {
            const a = artistById(id);
            const muted = mutes.includes(id);
            return (
              <li key={id} className={`vm-artist-card${muted ? ' is-muted' : ''}`}>
                <Link to={`/artists/${id}`} className="vm-artist-card__link">
                  <ArtistMark artist={a} size={52} />
                  <span>
                    <span className="vm-artist-card__name">{a.name}</span>
                    <span className="vm-artist-card__meta">{count} {count === 1 ? 'record' : 'records'} · {a.genre}</span>
                  </span>
                </Link>
                <button type="button" className="vm-mute" role="switch" aria-checked={!muted} onClick={() => toggleMute(id)}
                  aria-label={`Updates from ${a.name}`}>
                  <span className="vm-mute__track"><span className="vm-mute__thumb" /></span>
                  <span className="vm-mute__text">{muted ? 'Muted' : 'Updates on'}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {open && <RecordViewer copy={collection.find((c) => c.id === open.id) ?? open} onClose={() => setOpen(null)} />}
    </div>
  );
}

