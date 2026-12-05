import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { artistById, FORMAT_LABEL, fmtDate, fmtTime, money, pad4, RELEASES, releasesBy, totalDuration, USED_LISTINGS, variantOf } from '../data';
import { Sleeve, Vinyl } from '../art/Record';
import { BackCover } from '../art/CoverArt';
import { firstPressOwners, useDemo } from '../store';
import { usePlayer } from '../audio/PlayerContext';
import { NotFoundPage } from '../../pages/NotFoundPage';
import { PurchaseDialog, type PurchaseIntent } from './PurchaseDialog';
import { ReleaseCard } from './ReleaseCard';
import { PlayGlyph } from './Controls';

export function ReleaseDemo() {
  const { id } = useParams();
  const r = RELEASES.find((x) => x.id === id);
  const demo = useDemo();
  const player = usePlayer();
  const [variantId, setVariantId] = useState(r?.variants.find((v) => demo.soldFor(r.id, v.id) < v.editionSize)?.id ?? r?.variants[0]?.id ?? '');
  const [buy, setBuy] = useState<PurchaseIntent | null>(null);
  const [back, setBack] = useState(false);
  if (!r) return <NotFoundPage />;
  const a = artistById(r.artistId);
  const v = variantOf(r, variantId);
  const sold = demo.soldFor(r.id, v.id);
  const soldOut = sold >= v.editionSize;
  const owned = demo.collection.filter((c) => c.releaseId === r.id);
  const preordered = demo.preOrders.some((p) => p.releaseId === r.id);
  const used = USED_LISTINGS.filter((l) => l.releaseId === r.id && !demo.soldListings.includes(l.id));
  const more = releasesBy(a.id).filter((x) => x.id !== r.id);
  const upcoming = r.status === 'upcoming';
  const half = Math.ceil(r.tracks.length / 2);

  return (
    <article className="vm-release">
      <Link to="/marketplace" className="vm-back">← Marketplace</Link>
      <div className="vm-release__top">
        <div className="vm-release__art">
          <div className="vm-release__disc" key={v.id}><Vinyl release={r} variant={v} /></div>
          <div className="vm-release__sleeve">
            {back ? <div className="vm-sleeve"><div className="vm-sleeve__art"><BackCover release={r} /></div></div> : <Sleeve release={r} />}
          </div>
          <button type="button" className="vm-chip vm-release__flip" onClick={() => setBack((b) => !b)} aria-pressed={back}>{back ? 'Front cover' : 'Back cover'}</button>
        </div>

        <div className="vm-release__info">
          <p className="vm-eyebrow">{FORMAT_LABEL[r.format]} · {upcoming ? `Out ${fmtDate(r.releaseDate)}` : `Released ${fmtDate(r.releaseDate)}`}</p>
          <h1 className="vm-display vm-display--lg">{r.title}</h1>
          <Link to={`/artists/${a.id}`} className="vm-release__artist">{a.name}</Link>
          <p className="vm-lede">{r.blurb}</p>

          <fieldset className="vm-variants">
            <legend className="vm-eyebrow">Choose an edition</legend>
            {r.variants.map((x) => {
              const s = demo.soldFor(r.id, x.id);
              const out = s >= x.editionSize;
              return (
                <label key={x.id} className={`vm-variant${x.id === v.id ? ' is-active' : ''}${out ? ' is-out' : ''}`}>
                  <input type="radio" name="variant" value={x.id} checked={x.id === v.id} onChange={() => setVariantId(x.id)} />
                  <span className="vm-variant__swatch" style={{ background: x.disc2 ? `conic-gradient(${x.disc} 0 50%, ${x.disc2} 0)` : x.disc, opacity: x.style === 'clear' ? 0.7 : 1 }} />
                  <span className="vm-variant__name">{x.name}<span>Edition of {x.editionSize}</span></span>
                  <span className="vm-variant__price">{money(x.price)}<span>{out ? 'Sold out' : `${x.editionSize - s} left`}</span></span>
                </label>
              );
            })}
          </fieldset>

          <div className="vm-release__buy">
            {owned.length > 0 && <p className="vm-release__owned">You own {owned.length === 1 ? `No. ${pad4(owned[0]!.serial)}` : `${owned.length} copies`} of this record.</p>}
            {upcoming ? (
              <button type="button" className="vm-button vm-button--primary" disabled={soldOut || preordered} onClick={() => setBuy({ kind: 'preorder', releaseId: r.id, variantId: v.id })}>
                <span>{preordered ? 'Pre-ordered' : soldOut ? 'Sold out' : `Pre-order · ${money(v.price)}`}</span>
              </button>
            ) : (
              <button type="button" className="vm-button vm-button--primary" disabled={soldOut} onClick={() => setBuy({ kind: 'new', releaseId: r.id, variantId: v.id })}>
                <span>{soldOut ? 'Sold out' : `Buy · ${money(v.price)}`}</span>
              </button>
            )}
            <button type="button" className="vm-button vm-button--secondary" onClick={() => player.load({ releaseId: r.id, variantId: v.id, track: 0 })}>
              <span>Preview</span><PlayGlyph playing={false} size={14} />
            </button>
          </div>
          <div className="vm-meter vm-meter--lg" aria-label={`${sold} of ${v.editionSize} sold`}><span style={{ width: `${(sold / v.editionSize) * 100}%` }} /></div>
          <p className="vm-release__copies">{soldOut ? 'Every copy of this edition has found a home.' : `Next copy: No. ${pad4(sold + 1)} of ${pad4(v.editionSize)}`}</p>

          <div className="vm-fp-note">
            <span className="vm-fp-mark">First Press</span>
            <p>
              {upcoming
                ? 'Awarded on release day: to copies bought within 24 hours of release, or to the first 100 owners.'
                : r.firstPress.open
                  ? `Open: ${Math.max(0, 100 - firstPressOwners(demo.extraSold, r.id))} of the first 100 owner places remain.`
                  : 'Closed for this release. First Press copies may appear from other collectors.'}
              {' '}A permanent mark on the copy's sleeve and in its provenance. It is not a claim of value.
            </p>
          </div>
        </div>
      </div>

      <div className="vm-release__body">
        <section aria-labelledby="tl-h">
          <h2 id="tl-h" className="vm-eyebrow">Tracklist · {fmtTime(totalDuration(r))}</h2>
          <ol className="vm-tracks">
            {r.tracks.map((t, i) => (
              <li key={t.title}>
                <button type="button" onClick={() => player.load({ releaseId: r.id, variantId: v.id, track: i })}>
                  <span className="vm-tracks__n">{i < half ? `A${i + 1}` : `B${i + 1 - half}`}</span>
                  <span className="vm-tracks__t">{t.title}</span>
                  <span className="vm-tracks__d">{fmtTime(t.duration)}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="ln-h">
          <h2 id="ln-h" className="vm-eyebrow">Liner notes</h2>
          <p className="vm-notes">{r.linerNotes}</p>
          <h2 className="vm-eyebrow vm-release__credits-h">Credits</h2>
          <dl className="vm-credits">{r.credits.map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}</dl>
          <p className="vm-release__label">{r.label} · {r.catalog}</p>
        </section>
      </div>

      {used.length > 0 && (
        <section className="vm-section" aria-labelledby="ru-h">
          <div className="vm-section__head"><h2 id="ru-h" className="vm-display vm-display--sm">From other collectors</h2></div>
          <ul className="vm-used">
            {used.map((l) => {
              const lv = variantOf(r, l.variantId);
              return (
                <li key={l.id} className="vm-used__item">
                  <div className="vm-used__sleeve"><Vinyl release={r} variant={lv} /></div>
                  <div className="vm-used__info">
                    <span className="vm-rcard__title">{lv.name} · No. {pad4(l.serial)}</span>
                    <span className="vm-used__meta">{l.seller} · played {l.playCount}× · listed {fmtDate(l.listedAt)}</span>
                    {l.firstPress && <span className="vm-fp-mark vm-used__fp">First Press</span>}
                  </div>
                  <div className="vm-used__buy">
                    <span className="vm-used__price">{money(l.price)}</span>
                    <button type="button" className="vm-button vm-button--secondary" onClick={() => setBuy({ kind: 'used', listingId: l.id })}><span>Buy</span></button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {more.length > 0 && (
        <section className="vm-section" aria-labelledby="more-h">
          <div className="vm-section__head"><h2 id="more-h" className="vm-display vm-display--sm">More from {a.name}</h2></div>
          <div className="vm-crate-row">{more.map((x) => <ReleaseCard key={x.id} release={x} />)}</div>
        </section>
      )}
      {buy && <PurchaseDialog intent={buy} onClose={() => setBuy(null)} />}
    </article>
  );
}
