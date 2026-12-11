import { Link } from 'react-router-dom';
import { fmtDate, releaseById, releasesBy } from '../data';
import { Sleeve } from '../art/Record';
import { useDemo } from '../store';
import { S, STAGES, withOverrides } from '../production';
import { ARTIST_ID, slice } from './analyticsData';
import { ColumnChart, StatTile } from './Charts';
import { SocialLinksEditor } from './SocialLinksEditor';
import './artist.css';

export function ArtistDashboardDemo() {
  const { engineer, soldFor } = useDemo();
  const prods = withOverrides(engineer).filter((p) => p.releaseId === 'cartographer');
  const carto = releaseById('cartographer');
  const s = slice('30d', 'all');
  const awaitingYou = prods.filter((p) => p.stage === S.audition && p.status === 'in_progress').length;
  const needsMaster = prods.filter((p) => p.status === 'revision').length;
  const pre = carto.variants.reduce((a, v) => a + soldFor(carto.id, v.id), 0);
  const size = carto.variants.reduce((a, v) => a + v.editionSize, 0);

  return (
    <div>
      <header className="vm-console-head">
        <p className="vm-eyebrow">VinylMode Artist</p>
        <h1 className="vm-display vm-display--md">Good evening, Juniper</h1>
        <p className="vm-illustrative">Fictional artist. Every figure on these pages is illustrative.</p>
      </header>

      {(awaitingYou > 0 || needsMaster > 0) && (
        <div className="vm-todo">
          <p className="vm-eyebrow">Needs you</p>
          <ul>
            {awaitingYou > 0 && <li><span>{awaitingYou} {awaitingYou === 1 ? 'track is' : 'tracks are'} ready for your 30-second audition and approval.</span><Link to="/artist/releases" className="vm-link-btn">Listen &amp; approve →</Link></li>}
            {needsMaster > 0 && <li><span>Engineering asked for a new master for "{carto.tracks[7]!.title}".</span><Link to="/artist/releases" className="vm-link-btn">See why →</Link></li>}
          </ul>
        </div>
      )}

      <div className="vm-stat-grid">
        <StatTile label="Records sold · 30 days" value={s.units.toLocaleString()} delta={s.prevUnits ? ((s.units - s.prevUnits) / s.prevUnits) * 100 : null} />
        <StatTile label="Revenue · 30 days" value={`$${Math.round(s.revenue).toLocaleString()}`} />
        <StatTile label="Collectors" value={s.collectors.toLocaleString()} />
        <StatTile label="Cartographer pre-orders" value={`${pre} / ${size}`} />
      </div>

      <div className="vm-dash-grid">
        <section className="vm-panel vm-upcoming">
          <div className="vm-upcoming__sleeve"><Sleeve release={carto} /></div>
          <div>
            <p className="vm-eyebrow">Next release · {fmtDate(carto.releaseDate)}</p>
            <h2 className="vm-display vm-display--sm">{carto.title}</h2>
            <ol className="vm-mini-stages">
              {prods.map((p) => (
                <li key={p.id} title={`${carto.tracks[p.track]!.title}: ${STAGES[p.stage]}`}>
                  <span className="vm-mini-stages__name">{carto.tracks[p.track]!.title}</span>
                  <span className={`vm-pill vm-pill--${p.status === 'revision' ? 'warn' : p.stage >= S.artistApproved ? 'ok' : 'wait'}`}>
                    {p.status === 'revision' ? 'New master needed' : STAGES[p.stage]}
                  </span>
                </li>
              ))}
            </ol>
            <Link to="/artist/releases" className="vm-button vm-button--secondary"><span>Production details</span></Link>
          </div>
        </section>

        <section className="vm-panel">
          <p className="vm-eyebrow">Records sold · last 30 days</p>
          <ColumnChart data={s.sales} valueKey="units" label="records" height={180} />
          <Link to="/artist/analytics" className="vm-link-btn">All analytics →</Link>
        </section>
      </div>

      <div className="vm-section"><SocialLinksEditor artistId={ARTIST_ID} /></div>

      <section className="vm-section">
        <div className="vm-section__head"><h2 className="vm-display vm-display--sm">Your releases</h2></div>
        <div className="vm-crate-row vm-crate-row--wrap">
          {releasesBy(ARTIST_ID).map((r) => (
            <Link key={r.id} to="/artist/releases" className="vm-rcard">
              <div className="vm-rcard__sleeve"><Sleeve release={r} /></div>
              <span className="vm-rcard__title">{r.title}</span>
              <span className="vm-rcard__artist">{r.status === 'upcoming' ? `Out ${fmtDate(r.releaseDate)}` : `Released ${fmtDate(r.releaseDate)}`}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
