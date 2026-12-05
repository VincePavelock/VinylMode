import { useMemo, useState } from 'react';
import { releaseById } from '../data';
import { ARTIST_RELEASES, RANGES, slice, type RangeKey } from './analyticsData';
import { BarList, ChartFrame, ColumnChart, DataTable, LineChart, SERIES, StatTile } from './Charts';
import './artist.css';

const usd = (v: number) => `$${Math.round(v).toLocaleString()}`;
const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : null);

export function AnalyticsDemo() {
  const [range, setRange] = useState<RangeKey>('90d');
  const [rel, setRel] = useState('all');
  const s = useMemo(() => slice(range, rel), [range, rel]);
  const fmtDate = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const funnelTop = s.notifications[0]?.value || 1;

  return (
    <div className="vm-analytics">
      <header className="vm-console-head">
        <p className="vm-eyebrow">Artist Intelligence</p>
        <h1 className="vm-display vm-display--md">Analytics</h1>
        <p className="vm-illustrative">Illustrative figures for a fictional artist. In VinylMode these come only from recorded events, with small groups hidden.</p>
      </header>

      <div className="vm-filters" role="group" aria-label="Filters">
        <div className="vm-chips" role="group" aria-label="Date range">
          {RANGES.map(([k, label]) => (
            <button key={k} type="button" className={`vm-chip${range === k ? ' is-active' : ''}`} aria-pressed={range === k} onClick={() => setRange(k)}>{label}</button>
          ))}
        </div>
        <label className="vm-select">
          <span>Release</span>
          <select value={rel} onChange={(e) => setRel(e.target.value)}>
            <option value="all">All releases</option>
            {ARTIST_RELEASES.map((id) => <option key={id} value={id}>{releaseById(id).title}</option>)}
          </select>
        </label>
      </div>

      <div className="vm-stat-grid">
        <StatTile label="Records sold" value={s.units.toLocaleString()} delta={pct(s.units, s.prevUnits)} />
        <StatTile label="Revenue" value={usd(s.revenue)} delta={pct(s.revenue, s.prevRevenue)} note="Gross, before fees" />
        <StatTile label="Collectors" value={s.collectors.toLocaleString()} note={`${s.newCollectors.toLocaleString()} new in period`} />
        <StatTile label="Unique listeners" value={s.listeners.toLocaleString()} />
        <StatTile label="Pre-orders" value={s.preOrders.toLocaleString()} note={s.preOrders ? 'Cartographer' : 'No pre-orders in this selection'} />
        <StatTile label="First Press holders" value={s.firstPress.holders.toLocaleString()} />
      </div>

      <div className="vm-chart-grid">
        <ChartFrame title="Records sold" subtitle={`Per ${s.bucket}`}
          table={<DataTable head={['Period starting', 'Records']} rows={s.sales.map((p) => [fmtDate(p.date), p.values.units ?? 0])} />}>
          <ColumnChart data={s.sales} valueKey="units" label="records" />
        </ChartFrame>

        <ChartFrame title="Collector growth" subtitle="Distinct collectors, cumulative"
          table={<DataTable head={['Date', 'Collectors']} rows={s.collectorsCum.map((p) => [fmtDate(p.date), p.values.collectors ?? 0])} />}>
          <LineChart data={s.collectorsCum} series={[{ key: 'collectors', label: 'Collectors', color: SERIES.amber }]} area />
        </ChartFrame>

        <ChartFrame title="How collectors listen" subtitle={`Plays per ${s.bucket} · VinylMode ${Math.round(s.modeShare * 100)}% of plays`}
          legend={[{ key: 'vinylmode', label: 'VinylMode', color: SERIES.amber }, { key: 'original', label: 'Original', color: SERIES.blue }]}
          table={<DataTable head={['Date', 'VinylMode', 'Original']} rows={s.listening.map((p) => [fmtDate(p.date), p.values.vinylmode ?? 0, p.values.original ?? 0])} />}>
          <LineChart data={s.listening} series={[{ key: 'vinylmode', label: 'VinylMode', color: SERIES.amber }, { key: 'original', label: 'Original', color: SERIES.blue }]} />
          <p className="vm-chart__foot">Observed listening choices, not a controlled preference test.</p>
        </ChartFrame>

        <ChartFrame title="Where collectors are" subtitle="Records sold by country"
          table={<DataTable head={['Country', 'Records']} rows={s.geography.map((g) => [g.label, g.value])} />}>
          <BarList data={s.geography} />
        </ChartFrame>
      </div>

      <section className="vm-section">
        <div className="vm-section__head"><h2 className="vm-display vm-display--sm">Edition sell-through</h2></div>
        <div className="vm-table-wrap">
          <table className="vm-table">
            <thead><tr><th scope="col">Release</th><th scope="col">Edition</th><th scope="col">Sold</th><th scope="col">Sell-through</th></tr></thead>
            <tbody>
              {s.sellThrough.map((e) => (
                <tr key={e.id}>
                  <td>{e.title}</td><td>{e.edition}</td><td>{e.sold.toLocaleString()} / {e.size.toLocaleString()}</td>
                  <td><span className="vm-inline-meter"><span style={{ width: `${(e.sold / e.size) * 100}%` }} /></span>{Math.round((e.sold / e.size) * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="vm-chart-grid">
        <ChartFrame title="First Press" subtitle="How copies qualified"
          table={<DataTable head={['Qualified by', 'Copies']} rows={[['Bought within 24 hours', s.firstPress.first24h], ['Among first 100 owners', s.firstPress.first100]]} />}>
          {s.firstPress.holders ? (
            <BarList data={[{ label: 'Within 24 hours', value: s.firstPress.first24h }, { label: 'First 100 owners', value: s.firstPress.first100 }]} />
          ) : <p className="vm-quiet-empty">First Press is awarded on release day.</p>}
          <p className="vm-chart__foot">A collector's mark. Not a chart-eligibility measure and not a claim of value.</p>
        </ChartFrame>

        <ChartFrame title="Release announcements" subtitle="Sent to collectors who own your records"
          table={<DataTable head={['Stage', 'Collectors', 'Share']} rows={s.notifications.map((n) => [n.label, n.value, `${Math.round((n.value / funnelTop) * 100)}%`])} />}>
          <BarList data={s.notifications} format={(v) => `${v.toLocaleString()} · ${Math.round((v / funnelTop) * 100)}%`} />
        </ChartFrame>

        <ChartFrame title="Secondary market" subtitle="Collector-to-collector resales"
          table={<DataTable head={['Measure', 'Value']} rows={[['Resales', s.secondary.resales], ['Median resale price', usd(s.secondary.median)]]} />}>
          <div className="vm-stat-grid vm-stat-grid--2">
            <StatTile label="Resales" value={s.secondary.resales.toLocaleString()} />
            <StatTile label="Median price" value={usd(s.secondary.median)} />
          </div>
          <p className="vm-chart__foot">{s.secondary.fpPremiumNote}</p>
        </ChartFrame>
      </div>
    </div>
  );
}
