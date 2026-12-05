import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ARTISTS, artistById, DEMO_TODAY, fmtDate, money, pad4, RELEASES, releaseById, releasesBy, USED_LISTINGS, variantOf } from '../data';
import { ArtistMark, Sleeve, Vinyl } from '../art/Record';
import { firstPressOwners, useDemo } from '../store';
import { ReleaseCard } from './ReleaseCard';
import { PurchaseDialog, type PurchaseIntent } from './PurchaseDialog';

const daysAgo = (iso: string) => (Date.parse(DEMO_TODAY) - Date.parse(iso)) / 86400000;

function Row({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <section className="vm-section" aria-labelledby={id}>
      <div className="vm-section__head">
        <p className="vm-eyebrow">{eyebrow}</p>
        <h2 id={id} className="vm-display vm-display--sm">{title}</h2>
      </div>
      <div className="vm-crate-row">{children}</div>
    </section>
  );
}

export function MarketplaceDemo() {
  const { soldListings, soldFor, extraSold } = useDemo();
  const [q, setQ] = useState('');
  const [buy, setBuy] = useState<PurchaseIntent | null>(null);
  const hero = releaseById('slow-bloom');
  const heroV = hero.variants[0]!;
  const query = q.trim().toLowerCase();
  const match = useMemo(
    () => (r: (typeof RELEASES)[number]) => !query || `${r.title} ${artistById(r.artistId).name} ${artistById(r.artistId).genre}`.toLowerCase().includes(query),
    [query],
  );
  const released = RELEASES.filter((r) => r.status === 'released' && match(r));
  const fresh = [...released].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate)).filter((r) => daysAgo(r.releaseDate) < 200);
  const featured = released.filter((r) => r.featured);
  const limited = released
    .map((r) => ({ r, left: r.variants.reduce((a, v) => a + v.editionSize - soldFor(r.id, v.id), 0) }))
    .filter(({ left }) => left > 0 && left < 300)
    .sort((a, b) => a.left - b.left);
  const fpOpen = released.filter((r) => r.firstPress.open);
  const upcoming = RELEASES.filter((r) => r.status === 'upcoming' && match(r));
  const used = USED_LISTINGS.filter((l) => !soldListings.includes(l.id) && match(releaseById(l.releaseId)));

  return (
    <div className="vm-market">
      <header className="vm-page-head">
        <p className="vm-eyebrow">Marketplace</p>
        <h1 className="vm-display vm-display--lg">The record store</h1>
        <label className="vm-search vm-search--wide">
          <span className="vm-visually-hidden">Search the marketplace</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search artists, records, genres" />
        </label>
      </header>

      {!query && (
        <section className="vm-hero" aria-labelledby="hero-h">
          <div className="vm-hero__art">
            <div className="vm-hero__disc"><Vinyl release={hero} variant={heroV} /></div>
            <Sleeve release={hero} />
          </div>
          <div className="vm-hero__text">
            <p className="vm-eyebrow">New this week · {artistById(hero.artistId).name}</p>
            <h2 id="hero-h" className="vm-display vm-display--md">{hero.title}</h2>
            <p className="vm-lede">{hero.blurb}</p>
            <p className="vm-hero__fp"><span className="vm-fp-mark">First Press</span> {Math.max(0, 100 - firstPressOwners(extraSold, hero.id))} of the first 100 owner places remain.</p>
            <div className="vm-hero__actions">
              <Link to={`/release/${hero.id}`} className="vm-button vm-button--primary"><span>View the record · {money(heroV.price)}</span></Link>
              <Link to={`/artists/${hero.artistId}`} className="vm-button vm-button--secondary"><span>About the artist</span></Link>
            </div>
          </div>
        </section>
      )}

      {featured.length > 0 && <Row id="feat" eyebrow="Staff picks" title="Featured records">{featured.map((r) => <ReleaseCard key={r.id} release={r} />)}</Row>}
      {fresh.length > 0 && <Row id="new" eyebrow="Just in" title="New releases">{fresh.map((r) => <ReleaseCard key={r.id} release={r} note={`Out ${fmtDate(r.releaseDate)}`} />)}</Row>}
      {fpOpen.length > 0 && (
        <Row id="fp" eyebrow="First Press" title="First Press is still open">
          {fpOpen.map((r) => <ReleaseCard key={r.id} release={r} note={`${Math.max(0, 100 - firstPressOwners(extraSold, r.id))} First Press places`} />)}
        </Row>
      )}
      {limited.length > 0 && <Row id="lim" eyebrow="Limited editions" title="Almost gone">{limited.map(({ r, left }) => <ReleaseCard key={r.id} release={r} note={`Only ${left} left`} />)}</Row>}
      {upcoming.length > 0 && (
        <Row id="up" eyebrow="Coming soon" title="Upcoming & pre-orders">
          {upcoming.map((r) => <ReleaseCard key={r.id} release={r} note={`Out ${fmtDate(r.releaseDate)}`} />)}
        </Row>
      )}

      {used.length > 0 && (
        <section className="vm-section" aria-labelledby="used-h">
          <div className="vm-section__head">
            <p className="vm-eyebrow">From other collectors</p>
            <h2 id="used-h" className="vm-display vm-display--sm">Used records</h2>
            <p className="vm-section__note">Each copy keeps its number and full history. A First Press mark travels with the copy; a resale never creates a new one.</p>
          </div>
          <ul className="vm-used">
            {used.map((l) => {
              const r = releaseById(l.releaseId);
              const v = variantOf(r, l.variantId);
              return (
                <li key={l.id} className="vm-used__item">
                  <Link to={`/release/${r.id}`} className="vm-used__sleeve" aria-label={`${r.title} details`}><Sleeve release={r} bare /></Link>
                  <div className="vm-used__info">
                    <span className="vm-rcard__title">{r.title}</span>
                    <span className="vm-rcard__artist">{artistById(r.artistId).name}</span>
                    <span className="vm-used__meta">{v.name} · No. {pad4(l.serial)} of {pad4(v.editionSize)} · played {l.playCount}×</span>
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

      {!query && (
        <section className="vm-section" aria-labelledby="art-h">
          <div className="vm-section__head">
            <p className="vm-eyebrow">On the shelves</p>
            <h2 id="art-h" className="vm-display vm-display--sm">Artists</h2>
          </div>
          <ul className="vm-artist-cards">
            {ARTISTS.map((a) => (
              <li key={a.id} className="vm-artist-card">
                <Link to={`/artists/${a.id}`} className="vm-artist-card__link">
                  <ArtistMark artist={a} size={52} />
                  <span>
                    <span className="vm-artist-card__name">{a.name}</span>
                    <span className="vm-artist-card__meta">{a.genre} · {releasesBy(a.id).length} {releasesBy(a.id).length === 1 ? 'release' : 'releases'}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {buy && <PurchaseDialog intent={buy} onClose={() => setBuy(null)} />}
    </div>
  );
}
