import { Link } from 'react-router-dom';
import { artistById, fmtDate, releaseById, variantOf } from '../data';
import { Sleeve } from '../art/Record';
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
            <Toggle label="In-app updates" note="New releases, pre-orders and premieres from artists you own records by." checked={d.prefs.inApp} onChange={(v) => d.setPref('inApp', v)} />
            <Toggle label="Email" note="Off until you choose it. Turning it on records your consent." checked={d.prefs.email} onChange={(v) => d.setPref('email', v)} />
            <Toggle label="Push notifications" note="Off until you choose it. Turning it on records your consent." checked={d.prefs.push} onChange={(v) => d.setPref('push', v)} />
            <p className="vm-setting__note">
              Muted artists ({d.mutes.length}): {d.mutes.length ? d.mutes.map((m) => artistById(m).name).join(', ') : 'none'}. Mute or unmute artists in your <Link to="/">Collection</Link>. Mutes always win, even if you buy their records again. Artists never see your contact details or settings.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
