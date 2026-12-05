/**
 * ILLUSTRATIVE analytics for the fictional artist Juniper Hale. Generated
 * deterministically for the demonstration; not derived from any real activity.
 * Totals are scaled to agree with the demo catalogue (editions sold, pre-orders).
 */
import { DEMO_TODAY, releaseById } from '../data';

export const ARTIST_ID = 'juniper-hale';
export const ARTIST_RELEASES = ['small-hours', 'harbor-lights', 'cartographer'] as const;
export type RangeKey = '30d' | '90d' | '12m';
export const RANGES: [RangeKey, string, number][] = [['30d', 'Last 30 days', 30], ['90d', 'Last 90 days', 90], ['12m', 'Last 12 months', 365]];

const DAY = 86400000;
const today = Date.parse(DEMO_TODAY);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

function noise(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

/** Daily unit sales for the last 365 days, per release, scaled to the catalogue's sold counts. */
function dailySales(releaseId: string): number[] {
  const r = releaseById(releaseId);
  const total = r.variants.reduce((a, v) => a + v.sold, 0);
  const start = Date.parse(r.status === 'upcoming' ? '2026-11-30' : r.releaseDate); // pre-orders opened Nov 30
  const rnd = noise(releaseId.length * 7919);
  const raw = Array.from({ length: 365 }, (_, i) => {
    const t = today - (364 - i) * DAY;
    const d = (t - start) / DAY;
    if (d < 0) return 0;
    const shape = r.status === 'upcoming' ? 0.6 * Math.exp(-d / 2.5) + 0.25 : Math.exp(-d / 4) + 0.04 * Math.exp(-d / 90) + 0.004;
    return shape * (0.7 + rnd() * 0.6);
  });
  const sum = raw.reduce((a, b) => a + b, 0) || 1;
  // Small Hours launched before the window opened? It did not (Apr 2026) — fine.
  const scaled = raw.map((x) => (x / sum) * total);
  // round while preserving the total
  let carry = 0;
  return scaled.map((x) => { const v = Math.round(x + carry); carry += x - v; return Math.max(0, v); });
}

const SALES: Record<string, number[]> = Object.fromEntries(ARTIST_RELEASES.map((id) => [id, dailySales(id)]));
const avgPrice = (id: string) => {
  const r = releaseById(id);
  const n = r.variants.reduce((a, v) => a + v.sold, 0);
  return r.variants.reduce((a, v) => a + v.sold * v.price, 0) / n / 100;
};

export interface Point { date: string; values: Record<string, number> }

export interface Slice {
  range: RangeKey;
  releases: string[];
  bucket: 'day' | 'week';
  sales: Point[];          // units per bucket
  revenue: number;
  units: number;
  prevUnits: number;
  prevRevenue: number;
  collectorsCum: Point[];  // distinct collectors, cumulative
  collectors: number;
  newCollectors: number;
  listening: Point[];      // plays per bucket by mode
  listeners: number;
  modeShare: number;       // VinylMode share of plays
  preOrders: number;
  sellThrough: { id: string; title: string; sold: number; size: number; edition: string }[];
  geography: { label: string; value: number }[];
  firstPress: { first24h: number; first100: number; holders: number };
  notifications: { label: string; value: number }[];
  secondary: { resales: number; median: number; fpPremiumNote: string };
}

export function slice(range: RangeKey, releaseFilter: string): Slice {
  const days = RANGES.find((r) => r[0] === range)![2];
  const releases = releaseFilter === 'all' ? [...ARTIST_RELEASES] : [releaseFilter];
  const bucket = days > 90 ? 'week' : 'day';
  const size = bucket === 'week' ? 7 : 1;
  const startIdx = 365 - days;
  const unitsAt = (i: number) => releases.reduce((a, id) => a + (SALES[id]![i] ?? 0), 0);
  const revAt = (i: number) => releases.reduce((a, id) => a + (SALES[id]![i] ?? 0) * avgPrice(id), 0);

  const sales: Point[] = [];
  const listening: Point[] = [];
  const collectorsCum: Point[] = [];
  const allTimeBefore = Array.from({ length: startIdx }, (_, i) => unitsAt(i)).reduce((a, b) => a + b, 0);
  let cum = allTimeBefore * 0.86;
  const rnd = noise(days * 31 + releases.length);
  let plays = 0, vm = 0;
  for (let i = startIdx; i < 365; i += size) {
    let u = 0;
    for (let k = i; k < Math.min(365, i + size); k++) u += unitsAt(k);
    cum += u * 0.86; // some collectors buy more than one edition
    const date = iso(today - (364 - i) * DAY);
    sales.push({ date, values: { units: u } });
    collectorsCum.push({ date, values: { collectors: Math.round(cum) } });
    const progress = (i - startIdx) / days;
    const base = cum * 0.32 * size * (0.85 + rnd() * 0.3);
    const share = 0.58 + progress * 0.1 + (rnd() - 0.5) * 0.04;
    const v = Math.round(base * share), o = Math.round(base * (1 - share));
    plays += v + o; vm += v;
    listening.push({ date, values: { vinylmode: v, original: o } });
  }
  let units = 0, revenue = 0, prevUnits = 0, prevRevenue = 0;
  for (let i = startIdx; i < 365; i++) { units += unitsAt(i); revenue += revAt(i); }
  for (let i = Math.max(0, startIdx - days); i < startIdx; i++) { prevUnits += unitsAt(i); prevRevenue += revAt(i); }
  const collectors = Math.round(cum);
  const pre = releases.includes('cartographer') ? releaseById('cartographer').variants.reduce((a, v) => a + v.sold, 0) : 0;

  const sellThrough = releases.flatMap((id) => {
    const r = releaseById(id);
    return r.variants.map((v) => ({ id: `${id}/${v.id}`, title: r.title, edition: v.name, sold: v.sold, size: v.editionSize }));
  });
  const geoBase: [string, number][] = [['United States', 0.46], ['United Kingdom', 0.14], ['Canada', 0.09], ['Germany', 0.07], ['Australia', 0.06], ['Japan', 0.05], ['Netherlands', 0.04], ['Other', 0.09]];
  const firstPress = {
    first24h: releases.reduce((a, id) => a + (id === 'small-hours' ? 71 : id === 'harbor-lights' ? 58 : 0), 0),
    first100: releases.reduce((a, id) => a + (id === 'small-hours' ? 29 : id === 'harbor-lights' ? 34 : 0), 0),
    holders: 0,
  };
  firstPress.holders = firstPress.first24h + firstPress.first100;
  const delivered = Math.round(collectors * 0.92);
  return {
    range, releases, bucket, sales, revenue, units, prevUnits, prevRevenue, collectorsCum, collectors,
    newCollectors: Math.round(units * 0.86), listening, listeners: Math.round(collectors * 0.81), modeShare: plays ? vm / plays : 0,
    preOrders: pre, sellThrough,
    geography: geoBase.map(([label, p]) => ({ label, value: Math.round(units * p) })),
    firstPress,
    notifications: [
      { label: 'Delivered', value: delivered },
      { label: 'Opened', value: Math.round(delivered * 0.58) },
      { label: 'Viewed the release', value: Math.round(delivered * 0.34) },
      { label: 'Bought or pre-ordered', value: Math.round(delivered * 0.11) },
    ],
    secondary: { resales: Math.round(units * 0.04) + 3, median: 31, fpPremiumNote: 'Resale prices are set by collectors. VinylMode makes no claim about value.' },
  };
}
