import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { artistById, FORMAT_LABEL, fmtDate, fmtTime, pad4, releaseById, variantOf, type DemoCopy } from '../data';
import { BackCover } from '../art/CoverArt';
import { Sleeve, Vinyl } from '../art/Record';
import { useDemo } from '../store';
import { usePlayer } from '../audio/PlayerContext';
import { PlayGlyph } from './Controls';

type Tab = 'notes' | 'tracks' | 'credits' | 'lyrics' | 'provenance';

const FP_REASON = {
  first_24_hours: 'Bought within 24 hours of release',
  first_100_owners: 'Among the first 100 owners of this release',
};

/** A record pulled from the shelf: sleeve, disc sliding out, and everything printed on and in the jacket. */
export function RecordViewer({ copy, onClose }: { copy: DemoCopy; onClose: () => void }) {
  const r = releaseById(copy.releaseId);
  const v = variantOf(r, copy.variantId);
  const artist = artistById(r.artistId);
  const { unseal } = useDemo();
  const player = usePlayer();
  const navigate = useNavigate();
  const [flipped, setFlipped] = useState(false);
  const [out, setOut] = useState(false);
  const [tab, setTab] = useState<Tab>('notes');
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const hasLyrics = r.tracks.some((t) => t.lyrics);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, []);
  // The record slides out of its sleeve shortly after it is pulled from the shelf.
  useEffect(() => {
    if (copy.sealed) return;
    const t = window.setTimeout(() => setOut(true), 420);
    return () => window.clearTimeout(t);
  }, [copy.id, copy.sealed]);

  const play = (track = 0) => {
    player.load({ releaseId: r.id, variantId: v.id, copyId: copy.id, track });
    onClose();
    navigate('/player');
  };

  const tabs: [Tab, string][] = [['notes', 'Liner notes'], ['tracks', 'Tracklist'], ['credits', 'Credits'], ...(hasLyrics ? [['lyrics', 'Lyrics'] as [Tab, string]] : []), ['provenance', 'Provenance']];

  return createPortal(
    <div className="vm-viewer" role="dialog" aria-modal="true" aria-label={`${r.title} by ${artist.name}`}>
      <div className="vm-viewer__backdrop" onClick={onClose} />
      <div className="vm-viewer__panel">
        <button ref={closeRef} type="button" className="vm-viewer__close" onClick={onClose} aria-label="Return record to the shelf">
          <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <div className="vm-viewer__stage">
          <div className={`vm-viewer__record${out ? ' is-out' : ''}`}>
            <div className="vm-viewer__disc"><Vinyl release={r} variant={v} /></div>
            <div className={`vm-viewer__flip${flipped ? ' is-flipped' : ''}`}>
              <div className="vm-viewer__face vm-viewer__face--front">
                <Sleeve release={r} sealed={copy.sealed} firstPress={copy.firstPress ? { serial: copy.serial, editionSize: v.editionSize } : null} />
              </div>
              <div className="vm-viewer__face vm-viewer__face--back">
                <div className="vm-sleeve"><div className="vm-sleeve__art"><BackCover release={r} /></div></div>
              </div>
            </div>
          </div>
          <div className="vm-viewer__stage-actions">
            <button type="button" className="vm-chip" onClick={() => setFlipped((f) => !f)} aria-pressed={flipped}>
              {flipped ? 'Front cover' : 'Back cover'}
            </button>
            {!copy.sealed && (
              <button type="button" className="vm-chip" onClick={() => setOut((o) => !o)} aria-pressed={out}>
                {out ? 'Slide record in' : 'Slide record out'}
              </button>
            )}
          </div>
        </div>

        <div className="vm-viewer__info">
          <p className="vm-eyebrow">{FORMAT_LABEL[r.format]} · {v.name}</p>
          <h2 className="vm-display vm-display--md">{r.title}</h2>
          <Link to={`/artists/${artist.id}`} className="vm-viewer__artist" onClick={onClose}>{artist.name}</Link>

          <dl className="vm-facts">
            <div><dt>Copy</dt><dd>No. {pad4(copy.serial)} of {pad4(v.editionSize)}</dd></div>
            <div><dt>Condition</dt><dd>{copy.sealed ? 'Sealed' : `Played ${copy.playCount} ${copy.playCount === 1 ? 'time' : 'times'}`}</dd></div>
            <div><dt>Released</dt><dd>{fmtDate(r.releaseDate)}</dd></div>
            <div><dt>Label</dt><dd>{r.label} · {r.catalog}</dd></div>
          </dl>

          {copy.firstPress && (
            <div className="vm-fp-note">
              <span className="vm-fp-mark">First Press</span>
              <p>{FP_REASON[copy.firstPress.reason]} · {fmtDate(copy.firstPress.qualifiedAt)}. The mark is permanent and stays with this copy if it is gifted or resold.</p>
            </div>
          )}

          <div className="vm-viewer__actions">
            {copy.sealed ? (
              <>
                <button type="button" className="vm-button vm-button--primary" onClick={() => play()}><span>Unseal &amp; play</span><PlayGlyph playing={false} size={16} /></button>
                <button type="button" className="vm-button vm-button--secondary" onClick={() => { unseal(copy.id); setOut(true); }}><span>Unseal</span></button>
              </>
            ) : (
              <button type="button" className="vm-button vm-button--primary" onClick={() => play()}><span>Play record</span><PlayGlyph playing={false} size={16} /></button>
            )}
          </div>

          <div className="vm-tabs" role="tablist" aria-label="Inside the sleeve">
            {tabs.map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'is-active' : ''} onClick={() => setTab(id)}>{label}</button>
            ))}
          </div>
          <div className="vm-tabpanel" role="tabpanel">
            {tab === 'notes' && <p className="vm-notes">{r.linerNotes}</p>}
            {tab === 'tracks' && (
              <ol className="vm-tracks">
                {r.tracks.map((t, i) => (
                  <li key={t.title}>
                    <button type="button" onClick={() => play(i)}>
                      <span className="vm-tracks__n">{i < Math.ceil(r.tracks.length / 2) ? 'A' : 'B'}{i < Math.ceil(r.tracks.length / 2) ? i + 1 : i + 1 - Math.ceil(r.tracks.length / 2)}</span>
                      <span className="vm-tracks__t">{t.title}</span>
                      <span className="vm-tracks__d">{fmtTime(t.duration)}</span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
            {tab === 'credits' && (
              <dl className="vm-credits">{r.credits.map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}</dl>
            )}
            {tab === 'lyrics' && (
              <div className="vm-lyrics">
                {r.tracks.filter((t) => t.lyrics).map((t) => (
                  <section key={t.title}><h3>{t.title}</h3><p>{t.lyrics}</p></section>
                ))}
              </div>
            )}
            {tab === 'provenance' && (
              <ol className="vm-provenance">
                {copy.provenance.map((p, i) => (
                  <li key={i}>
                    <span className="vm-provenance__date">{fmtDate(p.date)}</span>
                    <span>{p.owner} · {{ purchase: 'Original purchase', pre_order: 'Pre-order', resale: 'Bought from a collector', gift: 'Received as a gift' }[p.type]}
                      {i === 0 && copy.firstPress ? ' · First Press awarded' : ''}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
