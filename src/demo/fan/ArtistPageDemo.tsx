import { Link, useParams } from 'react-router-dom';
import { SOCIAL_KINDS, SOCIAL_LABEL, type SocialKind } from '../../models/identity';
import { ARTISTS, releasesBy } from '../data';
import { ArtistMark } from '../art/Record';
import { useArtistSocials, useCollectedArtists, useDemo } from '../store';
import { NotFoundPage } from '../../pages/NotFoundPage';
import { ReleaseCard } from './ReleaseCard';
import './ArtistPageDemo.css';

function SocialGlyph({ kind }: { kind: SocialKind }) {
  const common = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, 'aria-hidden': true };
  switch (kind) {
    case 'instagram': return <svg {...common}><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.6" /><circle cx="17" cy="7" r="0.6" fill="currentColor" /></svg>;
    case 'tiktok': return <svg {...common}><path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5" /><path d="M14 4c.6 2.4 2.2 3.8 4.5 4" /></svg>;
    case 'youtube': return <svg {...common}><rect x="3.5" y="6" width="17" height="12" rx="3.5" /><path d="M10.5 9.5v5l4-2.5z" fill="currentColor" stroke="none" /></svg>;
    case 'website': return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="M4 12h16M12 4c2.5 2.5 2.5 13.5 0 16M12 4c-2.5 2.5-2.5 13.5 0 16" /></svg>;
  }
}

const handle = (kind: SocialKind, url: string) => {
  try {
    const u = new URL(url);
    return kind === 'website' ? u.hostname.replace(/^www\./, '') : u.pathname.replace(/^\//, '').replace(/^@?/, '@');
  } catch {
    return url;
  }
};

/**
 * Artist page: bio, records, the artist's own social links. No follow button and
 * no streaming links. Owning a record is the connection; the fan can turn the
 * artist's updates off here.
 */
export function ArtistPageDemo() {
  const { id } = useParams();
  const a = ARTISTS.find((x) => x.id === id);
  const collected = useCollectedArtists();
  const { mutes, toggleMute, prefs } = useDemo();
  const socials = useArtistSocials(id ?? '');
  if (!a) return <NotFoundPage />;
  const owned = collected.get(a.id) ?? 0;
  const muted = mutes.includes(a.id);
  const rel = releasesBy(a.id).sort((x, y) => y.releaseDate.localeCompare(x.releaseDate));
  const links = SOCIAL_KINDS.filter((k) => socials[k]);
  return (
    <article className="vm-artist-page">
      <Link to="/marketplace" className="vm-back">← Marketplace</Link>
      <header className="vm-artist-page__head">
        <ArtistMark artist={a} size={132} />
        <div>
          <p className="vm-eyebrow">{a.genre} · {a.home}</p>
          <h1 className="vm-display vm-display--lg">{a.name}</h1>
          <p className="vm-lede">{a.bio}</p>
          {links.length > 0 && (
            <ul className="vm-socials" aria-label={`${a.name} elsewhere`}>
              {links.map((k) => (
                <li key={k}>
                  {/* Demo handles are invented and may belong to real people: shown, never linked. */}
                  <span className="vm-socials__link" title="Links are switched off in this prototype">
                    <SocialGlyph kind={k} />
                    <span className="vm-visually-hidden">{SOCIAL_LABEL[k]}: </span>
                    <span>{handle(k, socials[k]!)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      <section className="vm-updates" aria-labelledby="upd-h">
        <div>
          <h2 id="upd-h" className="vm-updates__title">Updates from {a.name}</h2>
          <p className="vm-updates__note">
            {owned > 0
              ? muted
                ? `Off. You own ${owned === 1 ? 'a record' : `${owned} records`} by ${a.name}; turn updates back on any time.`
                : `On since you bought their record. New releases, pre-orders and premieres appear in From Your Artists${prefs.inApp ? '' : ' when artist updates are on in Profile'}.`
              : `Buy one of ${a.name}'s records and their updates turn on. No follows, no feeds.`}
          </p>
        </div>
        {owned > 0 && (
          <button type="button" className="vm-mute" role="switch" aria-checked={!muted} onClick={() => toggleMute(a.id)} aria-label={`Updates from ${a.name}`}>
            <span className="vm-mute__track"><span className="vm-mute__thumb" /></span>
            <span className="vm-mute__text">{muted ? 'Off' : 'On'}</span>
          </button>
        )}
      </section>

      <section className="vm-section" aria-labelledby="disc-h">
        <div className="vm-section__head"><h2 id="disc-h" className="vm-display vm-display--sm">Records</h2></div>
        <div className="vm-crate-row vm-crate-row--wrap">{rel.map((r) => <ReleaseCard key={r.id} release={r} />)}</div>
      </section>
    </article>
  );
}
