import { Link, useParams } from 'react-router-dom';
import { ARTISTS, releasesBy } from '../data';
import { ArtistMark } from '../art/Record';
import { useCollectedArtists, useDemo } from '../store';
import { NotFoundPage } from '../../pages/NotFoundPage';
import { ReleaseCard } from './ReleaseCard';

/** Artist page. There is no follow button: owning a record is the connection. */
export function ArtistPageDemo() {
  const { id } = useParams();
  const a = ARTISTS.find((x) => x.id === id);
  const collected = useCollectedArtists();
  const { mutes, toggleMute } = useDemo();
  if (!a) return <NotFoundPage />;
  const owned = collected.get(a.id) ?? 0;
  const muted = mutes.includes(a.id);
  const rel = releasesBy(a.id).sort((x, y) => y.releaseDate.localeCompare(x.releaseDate));
  return (
    <article className="vm-artist-page">
      <Link to="/marketplace" className="vm-back">← Marketplace</Link>
      <header className="vm-artist-page__head">
        <ArtistMark artist={a} size={132} />
        <div>
          <p className="vm-eyebrow">{a.genre} · {a.home}</p>
          <h1 className="vm-display vm-display--lg">{a.name}</h1>
          <p className="vm-lede">{a.bio}</p>
          <div className="vm-connection">
            {owned > 0 ? (
              <>
                <p>You own {owned} {owned === 1 ? 'record' : 'records'} by {a.name}. {muted ? 'Updates are muted.' : "You'll hear when they release something new."}</p>
                <button type="button" className="vm-mute" role="switch" aria-checked={!muted} onClick={() => toggleMute(a.id)} aria-label={`Updates from ${a.name}`}>
                  <span className="vm-mute__track"><span className="vm-mute__thumb" /></span>
                  <span className="vm-mute__text">{muted ? 'Muted' : 'Updates on'}</span>
                </button>
              </>
            ) : (
              <p>Own one of {a.name}'s records and you'll hear about their next release. No follows, no feeds.</p>
            )}
          </div>
        </div>
      </header>
      <section className="vm-section" aria-labelledby="disc-h">
        <div className="vm-section__head"><h2 id="disc-h" className="vm-display vm-display--sm">Discography</h2></div>
        <div className="vm-crate-row vm-crate-row--wrap">{rel.map((r) => <ReleaseCard key={r.id} release={r} />)}</div>
      </section>
    </article>
  );
}
