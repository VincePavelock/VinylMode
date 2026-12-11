import { Link } from 'react-router-dom';
import { artistById, fmtDate, releaseById, variantOf } from '../data';
import { ArtistMark, Sleeve } from '../art/Record';
import { useCollectedArtists, useDemo } from '../store';

function Toggle({ checked, onChange, label, note }: { checked: boolean; onChange(v: boolean): void; label: string; note: string }) {
  return (
    <div className="vm-setting">
      <div>
        <p className="vm-setting__label">{label}</p>
        <p className="vm-setting__note">{note}</p>
      </div>
      <button type="button" className="vm-mute" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}>
        <span className="vm-mute__track"><span className="vm-mute__thumb" /></span>
        <span className="vm-mute__text">{checked ? 'On' : 'Off'}</span>
      </button>
    </div>
  );
}

const fmtListen = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export function ProfileDemo() {
  const d = useDemo();
  const collected = useCollectedArtists();
  const plays = d.collection.reduce((a, c) => a + c.playCount, 0);
  const fp = d.collection.filter((c) => c.firstPress);
  const since = [...d.collection].sort((a, b) => a.acquiredAt.localeCompare(b.acquiredAt))[0]?.acquiredAt;
  return (
    <div className="vm-profile">
      <header className="vm-page-head">
        <p className="vm-eyebrow">Profile</p>
        <h1 className="vm-display vm-display--lg">Demo Collector</h1>
        <p className="vm-lede">Collecting since {since ? fmtDate(since) : 'today'}. A fictional collector created for this demonstration.</p>
      </header>

      <dl className="vm-stats">
        <div><dt>Records</dt><dd>{d.collection.length}</dd></div>
        <div><dt>Artists</dt><dd>{collected.size}</dd></div>
        <div><dt>First Press</dt><dd>{fp.length}</dd></div>
        <div><dt>Plays</dt><dd>{plays}</dd></div>
      </dl>

      {fp.length > 0 && (
        <section className="vm-section" aria-labelledby="fp-h">
          <div className="vm-section__head">
            <p className="vm-eyebrow">First Press</p>
            <h2 id="fp-h" className="vm-display vm-display--sm">Copies you were early for</h2>
          </div>
          <ul className="vm-fp-grid">
            {fp.map((c) => {
              const r = releaseById(c.releaseId);
              const v = variantOf(r, c.variantId);
              return (
                <li key={c.id}>
                  <Sleeve release={r} sealed={c.sealed} firstPress={{ serial: c.serial, editionSize: v.editionSize }} />
                  <span className="vm-rcard__title">{r.title}</span>
                  <span className="vm-rcard__artist">{artistById(r.artistId).name}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="vm-section" aria-labelledby="aiyc-h">
        <div className="vm-section__head">
          <p className="vm-eyebrow">Artists in Your Collection</p>
          <h2 id="aiyc-h" className="vm-display vm-display--sm">You hear from artists because you own their records.</h2>
          <p className="vm-section__note">Updates turn on when you buy a record. Turn them off for any artist on their page.</p>
        </div>
        <ul className="vm-artist-cards">
          {[...collected.entries()].map(([id, count]) => {
            const a = artistById(id);
            const muted = d.mutes.includes(id);
            return (
              <li key={id} className={`vm-artist-card${muted ? ' is-muted' : ''}`}>
                <Link to={`/artists/${id}`} className="vm-artist-card__link">
                  <ArtistMark artist={a} size={52} />
                  <span>
                    <span className="vm-artist-card__name">{a.name}</span>
                    <span className="vm-artist-card__meta">{count} {count === 1 ? 'record' : 'records'} · updates {muted ? 'off' : 'on'}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="vm-profile__cols">
        <section className="vm-section" aria-labelledby="pre-h">
          <div className="vm-section__head"><h2 id="pre-h" className="vm-display vm-display--sm">Pre-orders</h2></div>
          {d.preOrders.length === 0 ? (
            <p className="vm-quiet-empty">No pre-orders. <Link to="/marketplace">See what's coming</Link>.</p>
          ) : (
            <ul className="vm-list">
              {d.preOrders.map((p) => {
                const r = releaseById(p.releaseId);
                return <li key={p.id}><span>{r.title} · {variantOf(r, p.variantId).name}</span><span>Arrives {fmtDate(r.releaseDate)}</span></li>;
              })}
            </ul>
          )}
          <div className="vm-section__head vm-profile__activity-h">
            <h2 className="vm-display vm-display--sm">Listening history</h2>
            <p className="vm-section__note">Only you see this. Each listen adds to a copy's play count.</p>
          </div>
          {d.history.length === 0 ? (
            <p className="vm-quiet-empty">Nothing played yet. Tap a record on your shelf.</p>
          ) : (
            <ul className="vm-list">
              {d.history.slice(0, 12).map((h) => {
                const r = releaseById(h.releaseId);
                return <li key={h.id}><span>{r.title} · {artistById(r.artistId).name}</span><span>{fmtListen(h.at)}</span></li>;
              })}
            </ul>
          )}
          <div className="vm-section__head vm-profile__activity-h"><h2 className="vm-display vm-display--sm">Recent activity</h2></div>
          {d.activity.length === 0 ? (
            <p className="vm-quiet-empty">Nothing yet in this session. Buy a record in the Marketplace to see it here.</p>
          ) : (
            <ul className="vm-list">{d.activity.map((a) => <li key={a.id}><span>{a.text}</span><span>{fmtDate(a.date)}</span></li>)}</ul>
          )}
        </section>

        <section className="vm-section" aria-labelledby="set-h">
          <div className="vm-section__head">
            <p className="vm-eyebrow">Settings</p>
            <h2 id="set-h" className="vm-display vm-display--sm">Hearing from your artists</h2>
          </div>
          <div className="vm-panel vm-settings">
            <Toggle label="Artist updates in the app" note="On when you buy a record: new releases, pre-orders and premieres from artists you own records by." checked={d.prefs.inApp} onChange={(v) => d.setPref('inApp', v)} />
            <Toggle label="Email" note="Off until you choose it. Turning it on records your consent." checked={d.prefs.email} onChange={(v) => d.setPref('email', v)} />
            <Toggle label="Push notifications" note="Off until you choose it. Turning it on records your consent." checked={d.prefs.push} onChange={(v) => d.setPref('push', v)} />
            <p className="vm-setting__note">
              Artists with updates off ({d.mutes.length}): {d.mutes.length ? d.mutes.map((m) => artistById(m).name).join(', ') : 'none'}. Change this on each artist's page. Turning an artist off always wins, even if you buy another of their records. Artists never see your contact details or settings.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
