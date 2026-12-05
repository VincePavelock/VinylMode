import type { CSSProperties } from 'react';
import {
  DISC_GEOMETRY,
  secondsPerRevolution,
  type DiscAppearance,
  type DiscFinish,
  type DiscMaterial,
  type PrysmCalibration,
} from '../models/edition';
import './Disc.css';

export interface DiscLabel {
  imageUrl?: string;
  color?: string;
  title?: string;
  subtitle?: string;
}

interface DiscProps {
  appearance: DiscAppearance;
  label?: DiscLabel;
  spinning?: boolean;
  /** Scale the disc to its true size relative to a 12-inch platter. */
  trueScale?: boolean;
  className?: string;
  /** Accessible description; the disc is decorative when omitted. */
  title?: string;
}

/**
 * A rendered record: geometry by size, rotation by speed, material by edition.
 * Visual only. It renders light and colour, never sound.
 */
export function Disc({ appearance, label, spinning = false, trueScale = false, className, title }: DiscProps) {
  const g = DISC_GEOMETRY[appearance.size];
  const m = appearance.material;
  const finish = finishOf(m);
  const style = {
    '--disc-spr': `${secondsPerRevolution(appearance.rpm)}s`,
    '--disc-label': `${g.label * 100}%`,
    '--disc-groove-out': `${(g.grooveOuter / 2) * 100}%`,
    '--disc-groove-in': `${(g.grooveInner / 2) * 100}%`,
    '--disc-hole': appearance.largeHole && appearance.size === 7 ? '21.4%' : `${(0.29 / appearance.size) * 100}%`,
    width: trueScale ? `${(appearance.size / 12) * 100}%` : undefined,
  } as CSSProperties;
  const translucent = m.kind === 'prysm' || m.kind === 'translucent';

  return (
    <div
      className={['vm-disc', `vm-disc--${m.kind}`, `vm-disc--${finish}`, translucent ? 'vm-disc--clear' : '', className ?? ''].join(' ')}
      style={style}
      data-spinning={spinning ? 'true' : 'false'}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <div className="vm-disc__body">
        {translucent && <div className="vm-disc__depth" style={{ background: materialBackground(m) }} />}
        <div className="vm-disc__color" style={{ background: materialBackground(m) }} />
        {m.kind === 'prysm' && <div className="vm-disc__caustic" style={{ background: causticBackground(m.prysm) }} />}
        <div className="vm-disc__grooves" />
        <div className="vm-disc__label" style={{ background: label?.color ?? '#efe9df' }}>
          {label?.imageUrl ? (
            <img src={label.imageUrl} alt="" draggable={false} />
          ) : (
            <span className="vm-disc__label-text">
              {label?.title && <strong>{label.title}</strong>}
              {label?.subtitle && <span>{label.subtitle}</span>}
            </span>
          )}
        </div>
      </div>
      {m.kind === 'prysm' && (
        <div className="vm-disc__irid" style={{ background: iridescence(m.prysm) }} />
      )}
      <div className="vm-disc__light" />
      <div className="vm-disc__rim" />
      <div className="vm-disc__hole" />
    </div>
  );
}

function finishOf(m: DiscMaterial): DiscFinish {
  return m.kind === 'prysm' ? m.prysm.finish : m.finish;
}

/* ---------- colour ---------- */

export function hexToHsl(hex: string): [number, number, number] {
  const n = hex.replace('#', '');
  const v = n.length === 3 ? n.split('').map((c) => c + c).join('') : n.padEnd(6, '0');
  const r = parseInt(v.slice(0, 2), 16) / 255;
  const gr = parseInt(v.slice(2, 4), 16) / 255;
  const b = parseInt(v.slice(4, 6), 16) / 255;
  const max = Math.max(r, gr, b);
  const min = Math.min(r, gr, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (gr - b) / d + (gr < b ? 6 : 0) : max === gr ? (b - r) / d + 2 : (r - gr) / d + 4;
  h *= 60;
  return [h, s * 100, l * 100];
}

const hsla = (h: number, s: number, l: number, a: number) =>
  `hsla(${((h % 360) + 360) % 360} ${Math.max(0, Math.min(100, s))}% ${Math.max(0, Math.min(100, l))}% / ${Math.max(0, Math.min(1, a))})`;

function withAlpha(hex: string, a: number) {
  const [h, s, l] = hexToHsl(hex);
  return hsla(h, s, l, a);
}

function shade(hex: string, dl: number, a = 1) {
  const [h, s, l] = hexToHsl(hex);
  return hsla(h, s, l + dl, a);
}

/** The spectral colour field of a PRYSM disc (rotates with the record). */
export function prysmField(p: PrysmCalibration): string {
  const [h, , l0] = hexToHsl(p.dominant);
  const sat = 35 + p.saturation * 65;
  const alpha = 1 - p.translucency * 0.72;
  const spread = 26 + Math.abs(p.spectralBias) * 70;
  const dir = p.spectralBias >= 0 ? -1 : 1; // warm bias spreads toward red/orange, cool toward blue
  const stops: string[] = [];
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const wave = Math.sin(t * Math.PI * 4) * 0.6 + Math.sin(t * Math.PI * 6 + 1.1) * 0.4;
    const hue = h + dir * spread * (0.5 + 0.5 * wave) - dir * spread * 0.25;
    const light = Math.max(28, Math.min(68, l0 + wave * 10));
    stops.push(`${hsla(hue, sat, light, alpha)} ${(t * 360).toFixed(1)}deg`);
  }
  const core = hsla(h, sat, Math.min(78, l0 + 18), alpha * 0.85);
  const edge = hsla(h + dir * spread * 0.6, sat, Math.max(20, l0 - 14), Math.min(1, alpha + 0.12));
  return [
    `radial-gradient(circle, ${core} 0 18%, transparent 46%)`,
    `radial-gradient(circle, transparent 0 60%, ${edge} 100%)`,
    `conic-gradient(from 17deg, ${stops.join(', ')})`,
  ].join(', ');
}

function causticBackground(p: PrysmCalibration): string {
  const [h] = hexToHsl(p.dominant);
  const a = 0.18 + p.saturation * 0.2;
  return `conic-gradient(from 90deg, transparent 0deg, ${hsla(h + 40, 100, 70, a)} 30deg, transparent 70deg, transparent 150deg, ${hsla(h - 50, 100, 65, a)} 190deg, transparent 230deg, transparent 290deg, ${hsla(h + 160, 90, 70, a * 0.7)} 320deg, transparent 350deg)`;
}

/** Thin-film iridescence: a fixed spectral sheen the rotating colour passes under. */
function iridescence(p: PrysmCalibration): string {
  const a = 0.1 + p.saturation * 0.16;
  const band = (from: number) =>
    `${hsla(190, 100, 70, 0)} ${from}deg, ${hsla(190, 100, 70, a)} ${from + 6}deg, ${hsla(300, 100, 75, a)} ${from + 11}deg, ${hsla(50, 100, 70, a)} ${from + 16}deg, ${hsla(50, 100, 70, 0)} ${from + 22}deg`;
  return `conic-gradient(from -8deg, transparent 0deg, ${band(26)}, transparent 70deg, transparent 200deg, ${band(206)}, transparent 250deg)`;
}

function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function marbleSvg(base: string, second: string): string {
  const [h, s, l] = hexToHsl(second);
  const r = hslToRgb(h, s, l);
  const seed = hashStr(base + second) % 97;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><filter id='m'><feTurbulence type='turbulence' baseFrequency='0.011 0.017' numOctaves='3' seed='${seed}'/><feColorMatrix values='0 0 0 0 ${r[0]} 0 0 0 0 ${r[1]} 0 0 0 0 ${r[2]} -2.4 0 0 0 1.25'/></filter><rect width='200' height='200' fill='${base}'/><rect width='200' height='200' filter='url(%23m)'/></svg>`;
  return `url("data:image/svg+xml;utf8,${svg.replace(/#/g, '%23')}") center / cover`;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((x) => Number(x.toFixed(3))) as [number, number, number];
}

function splatter(base: string, second: string): string {
  let seed = hashStr(base + second);
  const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0) % 10000) / 10000;
  const dots: string[] = [];
  for (let i = 0; i < 46; i++) {
    const ang = rnd() * Math.PI * 2;
    const rad = 22 + rnd() * 26;
    const x = 50 + Math.cos(ang) * rad;
    const y = 50 + Math.sin(ang) * rad;
    const size = 0.5 + rnd() * rnd() * 3.4;
    dots.push(`radial-gradient(circle at ${x.toFixed(1)}% ${y.toFixed(1)}%, ${second} 0 ${size.toFixed(2)}%, transparent ${(size + 0.35).toFixed(2)}%)`);
  }
  return [...dots, `radial-gradient(circle, ${shade(base, 6)} 0, ${base} 60%, ${shade(base, -6)} 100%)`].join(', ');
}

export function materialBackground(m: DiscMaterial): string {
  switch (m.kind) {
    case 'solid':
      return `radial-gradient(circle, ${shade(m.color, 4)} 0, ${m.color} 55%, ${shade(m.color, -7)} 100%)`;
    case 'translucent': {
      const a = 1 - m.translucency * 0.72;
      return `radial-gradient(circle, ${shade(m.color, 14, a * 0.8)} 0, ${withAlpha(m.color, a)} 55%, ${shade(m.color, -10, Math.min(1, a + 0.15))} 100%)`;
    }
    case 'marble':
      return marbleSvg(m.color, m.second);
    case 'splatter':
      return splatter(m.color, m.second);
    case 'split':
      return `conic-gradient(from 0deg, ${m.color} 0 180deg, ${m.second} 180deg 360deg)`;
    case 'prysm':
      return prysmField(m.prysm);
  }
}

/** The dominant swatch colour of a material (for chips and spines). */
export function materialSwatch(m: DiscMaterial): string {
  return m.kind === 'prysm' ? m.prysm.dominant : m.color;
}
