import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { artistById, FORMAT_SHORT, releaseById, type DemoCopy } from '../data';
import { ShelfRecord } from '../art/ShelfRecord';
import { arrangeShelf, fileName, SHELF_SORTS, type ShelfSort } from '../shelf';
import { useDemo } from '../store';
import { usePlayer } from '../audio/PlayerContext';
import { PulledRecord } from './PulledRecord';
import { RecordViewer } from './RecordViewer';
import { useShelfScroll } from './useShelfScroll';
import './CollectionDemo.css';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/** Where the fan was on the shelf, kept while they visit other screens. */
const shelfMemory: { sort: ShelfSort; copyId: string | null } = { sort: 'artist', copyId: null };

function label(c: DemoCopy) {
  const r = releaseById(c.releaseId);
  return `${r.title} by ${artistById(r.artistId).name}, ${FORMAT_SHORT[r.format]}${c.firstPress ? ', First Press' : ''}${c.sealed ? ', sealed' : ''}`;
}

/**
 * Collection: the whole screen is the record room. Slide along the shelf; the
 * record nearest the middle is drawn out and stood on the ledge. One tap on any
 * record plays it.
 */
export function CollectionDemo() {
  const { collection } = useDemo();
  const player = usePlayer();
  const navigate = useNavigate();
  const [sort, setSort] = useState<ShelfSort>(shelfMemory.sort);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [pulling, setPulling] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return collection;
    return collection.filter((c) => {
      const r = releaseById(c.releaseId);
      const a = artistById(r.artistId);
      return `${r.title} ${a.name} ${a.genre} ${r.label} ${r.tracks.map((t) => t.title).join(' ')}`.toLowerCase().includes(q);
    });
  }, [collection, query]);
  const groups = useMemo(() => arrangeShelf(filtered, sort), [filtered, sort]);
  const flat = useMemo(() => groups.flatMap((g) => g.copies), [groups]);
  const shelf = useShelfScroll(flat.length);
  const { scrollToItem } = shelf;
  const focused = flat[shelf.focus];

  // Coming back to the shelf returns to the record you were looking at.
  useLayoutEffect(() => {
    const i = shelfMemory.copyId ? flat.findIndex((c) => c.id === shelfMemory.copyId) : -1;
    if (i > 0) scrollToItem(i, false);
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { shelfMemory.sort = sort; }, [sort]);
  useEffect(() => { if (focused) shelfMemory.copyId = focused.id; }, [focused]);

  // A new arrangement starts at the beginning of the shelf.
  const arranged = useRef(`${sort}|${query}`);
  useEffect(() => {
    const now = `${sort}|${query}`;
    if (arranged.current === now) return;
    arranged.current = now;
    scrollToItem(0, false);
  }, [sort, query, scrollToItem]);

  // Almanac: A–Z when the shelf is alphabetical, otherwise its sections.
  const almanac = useMemo(() => {
    if (sort === 'artist' || sort === 'title') {
      const key = (c: DemoCopy) => {
        const r = releaseById(c.releaseId);
        return fileName(sort === 'artist' ? artistById(r.artistId).name : r.title).charAt(0).toUpperCase();
      };
      return LETTERS.map((l) => ({ label: l, index: flat.findIndex((c) => key(c) === l) })).filter((a) => a.index >= 0);
    }
    let i = 0;
    return groups.map((g) => { const at = i; i += g.copies.length; return { label: g.label, index: at }; });
  }, [sort, flat, groups]);

  const play = (c: DemoCopy) => {
    if (shelf.consumeDrag()) return;
    // Start within the tap (browsers require it for sound), then follow the record to Now Playing.
    player.load({ releaseId: c.releaseId, variantId: c.variantId, copyId: c.id, track: 0 });
    shelfMemory.copyId = c.id;
    setPulling(c.id);
    window.setTimeout(() => navigate('/player'), 260);
  };

  const onShelfKey = (e: KeyboardEvent, i: number) => {
    const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? flat.length - 1 : null;
    if (to === null || to < 0 || to >= flat.length) return;
    e.preventDefault();
    shelf.items.current[to]?.focus({ preventScroll: true });
  };

  // Slide a finger down the almanac to scan through it.
  const almanacRef = useRef<HTMLDivElement>(null);
  const scanning = useRef(false);
  const scanTo = (clientY: number) => {
    const el = almanacRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const k = Math.max(0, Math.min(almanac.length - 1, Math.floor(((clientY - rect.top) / rect.height) * almanac.length)));
    const entry = almanac.slice(k).find((a) => a.index >= 0) ?? [...almanac].reverse().find((a) => a.index >= 0);
    if (entry) scrollToItem(entry.index, false);
  };
  const onScanDown = (e: ReactPointerEvent) => { if (e.pointerType !== 'mouse') { scanning.current = true; almanacRef.current?.setPointerCapture(e.pointerId); scanTo(e.clientY); } };
  const onScanMove = (e: ReactPointerEvent) => { if (scanning.current) scanTo(e.clientY); };

  const openCopy = openId ? collection.find((c) => c.id === openId) : undefined;
  let idx = -1;

  return (
    <div className="vm-room">
      <h1 className="vm-visually-hidden">Your collection</h1>
      <div className="vm-room__bar">
        <p className="vm-room__counts">
          {collection.length} records
        </p>
        <div className="vm-room__tools">
          {searching ? (
            <label className="vm-room__search">
              <span className="vm-visually-hidden">Search your collection</span>
              <input type="search" autoFocus value={query} placeholder="Artists, records, songs" onChange={(e) => setQuery(e.target.value)}
                onBlur={() => { if (!query.trim()) setSearching(false); }}
                onKeyDown={(e) => { if (e.key === 'Escape') { setQuery(''); setSearching(false); } }} />
            </label>
          ) : (
            <button type="button" className="vm-room__icon" aria-label="Search your collection" onClick={() => setSearching(true)}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
            </button>
          )}
          <label className="vm-room__sort">
            <span className="vm-visually-hidden">Arrange the shelf by</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as ShelfSort)}>
              {SHELF_SORTS.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
            </select>
          </label>
        </div>
      </div>

      <section className="vm-room__ledge" aria-label="Record drawn from the shelf">
        {focused ? (
          <PulledRecord key={focused.id} copy={focused} settled={shelf.settled}
            onPlay={() => play(focused)} onOpen={() => setOpenId(focused.id)} />
        ) : (
          <p className="vm-room__empty">{query ? 'No records on your shelf match that.' : 'Your shelf is empty.'}</p>
        )}
      </section>

      <div className="vm-room__shelf">
        <div className="vm-room__scroller" ref={shelf.scroller} data-swipe-ignore role="list" aria-label="Records on your shelf">
          {flat.length > 0 && <span className="vm-room__bookend" aria-hidden="true" />}
          {groups.map((g) => (
            <Fragment key={g.label || 'all'}>
              {g.label && (
                <span className="vm-room__divider" role="presentation">
                  <span className="vm-room__divider-tab">{g.label}</span>
                </span>
              )}
              {g.copies.map((c) => {
                const i = ++idx;
                return (
                  <span key={c.id} role="listitem" className="vm-room__slot">
                    <ShelfRecord
                      ref={(el) => { shelf.items.current[i] = el; }}
                      copy={c}
                      focused={i === shelf.focus}
                      pulling={pulling === c.id}
                      aria-label={`Play ${label(c)}`}
                      title={label(c)}
                      onClick={() => play(c)}
                      onFocus={() => scrollToItem(i)}
                      onKeyDown={(e) => onShelfKey(e, i)}
                    />
                  </span>
                );
              })}
            </Fragment>
          ))}
          {flat.length > 0 && <span className="vm-room__bookend" aria-hidden="true" />}
        </div>
        <div className="vm-room__board" aria-hidden="true" />
      </div>

      <div className="vm-almanac" ref={almanacRef} role="navigation" aria-label="Jump along the shelf"
        onPointerDown={onScanDown} onPointerMove={onScanMove}
        onPointerUp={() => { scanning.current = false; }} onPointerCancel={() => { scanning.current = false; }}
        data-swipe-ignore data-long={almanac.length > 12 ? 'true' : undefined}>
        {almanac.map((a) => (
          <button key={a.label} type="button" onClick={() => scrollToItem(a.index)}
            aria-label={`Jump to ${a.label}`}>
            {a.label}
          </button>
        ))}
      </div>

      {openCopy && <RecordViewer copy={openCopy} onClose={() => setOpenId(null)} />}
    </div>
  );
}
