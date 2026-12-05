import { useState } from 'react';
import { fmtDate, money, releasesBy } from '../data';
import { useDemo } from '../store';
import { ARTIST_ID } from './analyticsData';
import './artist.css';

interface Campaign { id: string; name: string; release: string; channel: string; status: string; clicks: number; sales: number }

const INITIAL: Campaign[] = [
  { id: 'k1', name: 'Cartographer pre-order announcement', release: 'Cartographer', channel: 'Collector announcement', status: 'Sent Nov 30', clicks: 1184, sales: 212 },
  { id: 'k2', name: 'Harbor Lights — radio session link', release: 'Harbor Lights', channel: 'Partner link', status: 'Active', clicks: 642, sales: 41 },
  { id: 'k3', name: 'Small Hours anniversary listening night', release: 'Small Hours', channel: 'Listening premiere', status: 'Draft', clicks: 0, sales: 0 },
];

export function CommerceDemo() {
  const { soldFor } = useDemo();
  const releases = releasesBy(ARTIST_ID);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [campaigns, setCampaigns] = useState(INITIAL);
  const [name, setName] = useState('');
  return (
    <div>
      <header className="vm-console-head">
        <p className="vm-eyebrow">Commerce</p>
        <h1 className="vm-display vm-display--md">Editions, pricing &amp; campaigns</h1>
        <p className="vm-illustrative">Illustrative. No payments, payouts or sales are real.</p>
      </header>

      <section className="vm-section vm-section--first">
        <div className="vm-section__head"><h2 className="vm-display vm-display--sm">Editions</h2></div>
        <div className="vm-table-wrap">
          <table className="vm-table">
            <thead><tr><th scope="col">Release</th><th scope="col">Edition</th><th scope="col">Size</th><th scope="col">Sold</th><th scope="col">Price</th></tr></thead>
            <tbody>
              {releases.flatMap((r) => r.variants.map((v) => {
                const k = `${r.id}/${v.id}`;
                const sold = soldFor(r.id, v.id);
                const locked = sold > 0 && r.status === 'released';
                return (
                  <tr key={k}>
                    <td>{r.title}</td><td>{v.name}</td><td>{v.editionSize.toLocaleString()}</td>
                    <td><span className="vm-inline-meter"><span style={{ width: `${(sold / v.editionSize) * 100}%` }} /></span>{sold.toLocaleString()}</td>
                    <td>
                      {locked ? money(v.price) : (
                        <label className="vm-price">
                          <span className="vm-visually-hidden">Price for {r.title} {v.name}</span>$
                          <input type="number" min={1} step={1} value={(prices[k] ?? v.price) / 100} onChange={(e) => setPrices({ ...prices, [k]: Math.round(Number(e.target.value) * 100) })} />
                        </label>
                      )}
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
        <p className="vm-help">Edition size and price are fixed once a released edition has sold. Upcoming editions stay editable until release day.</p>
      </section>

      <div className="vm-stat-grid">
        <div className="vm-stat"><p className="vm-stat__label">Next payout</p><p className="vm-stat__value">$4,218</p><p className="vm-stat__note">Dec 15 · illustrative</p></div>
        <div className="vm-stat"><p className="vm-stat__label">Pre-order revenue held</p><p className="vm-stat__value">$13,092</p><p className="vm-stat__note">Released on {fmtDate('2027-02-14')}</p></div>
        <div className="vm-stat"><p className="vm-stat__label">Resale royalties</p><p className="vm-stat__value">$186</p><p className="vm-stat__note">From collector resales</p></div>
      </div>

      <section className="vm-section">
        <div className="vm-section__head"><h2 className="vm-display vm-display--sm">Campaigns &amp; partner links</h2></div>
        <div className="vm-table-wrap">
          <table className="vm-table">
            <thead><tr><th scope="col">Campaign</th><th scope="col">Channel</th><th scope="col">Status</th><th scope="col">Visits</th><th scope="col">Sales</th></tr></thead>
            <tbody>{campaigns.map((c) => <tr key={c.id}><td>{c.name}<span className="vm-table__sub">{c.release}</span></td><td>{c.channel}</td><td>{c.status}</td><td>{c.clicks.toLocaleString()}</td><td>{c.sales.toLocaleString()}</td></tr>)}</tbody>
          </table>
        </div>
        <form className="vm-inline-form" onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          setCampaigns([...campaigns, { id: `k${Date.now()}`, name: name.trim(), release: 'Cartographer', channel: 'Partner link', status: 'Draft', clicks: 0, sales: 0 }]);
          setName('');
        }}>
          <label className="vm-field"><span>New partner link</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Podcast interview link" /></label>
          <button type="submit" className="vm-button vm-button--secondary"><span>Create</span></button>
        </form>
        <p className="vm-help">Collector announcements go only to people who own your records and haven't muted you. You see totals, never names or contact details.</p>
      </section>
    </div>
  );
}
