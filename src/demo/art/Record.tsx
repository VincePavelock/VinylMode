import { useId, type CSSProperties } from 'react';
import { artistById, pad4, type DemoArtist, type DemoRelease, type DemoVariant } from '../data';
import { CoverArt } from './CoverArt';
import './Record.css';

/** Deterministic pseudo-random sequence so artwork is identical on every render. */
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

interface VinylProps {
  release: DemoRelease;
  variant: DemoVariant;
  className?: string;
  side?: 'A' | 'B';
  style?: CSSProperties;
}

/** A vinyl disc: variant colour/style, grooves, light sheen and an album-specific label. */
export function Vinyl({ release, variant, className, side = 'A', style }: VinylProps) {
  const uid = useId().replace(/:/g, '');
  const artist = artistById(release.artistId);
  const rnd = seeded(release.id + variant.id);
  const base = variant.disc;
  const alt = variant.disc2 ?? base;
  const clear = variant.style === 'clear';
  return (
    <svg className={`vm-vinyl ${className ?? ''}`} viewBox="-100 -100 200 200" style={style}
      role="img" aria-label={`${variant.name} vinyl, ${release.title}`}>
      <defs>
        <filter id={`m${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed={Math.floor(rnd() * 90)} />
          <feDisplacementMap in="SourceGraphic" scale="38" />
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
        <clipPath id={`c${uid}`}><circle r="98" /></clipPath>
        <path id={`lt${uid}`} d="M -24 0 A 24 24 0 0 1 24 0" />
        <path id={`lb${uid}`} d="M -26 0 A 26 26 0 0 0 26 0" />
      </defs>
      <g clipPath={`url(#c${uid})`}>
        <circle r="98" fill={base} opacity={clear ? 0.62 : 1} />
        {variant.style === 'marble' && (
          <g filter={`url(#m${uid})`} opacity="0.6">
            {Array.from({ length: 7 }, (_, i) => (
              <ellipse key={i} cx={(rnd() - 0.5) * 120} cy={(rnd() - 0.5) * 120} rx={20 + rnd() * 40} ry={8 + rnd() * 18}
                transform={`rotate(${rnd() * 180})`} fill={alt} />
            ))}
          </g>
        )}
        {variant.style === 'split' && <path d="M0 -100 A 100 100 0 0 1 0 100 Z" fill={alt} />}
        {variant.style === 'splatter' &&
          Array.from({ length: 60 }, (_, i) => {
            const a = rnd() * Math.PI * 2, d = 36 + rnd() * 60;
            return <circle key={i} cx={Math.cos(a) * d} cy={Math.sin(a) * d} r={0.6 + rnd() * (i % 9 === 0 ? 5 : 2)} fill={alt} />;
          })}
        {/* grooves */}
        {Array.from({ length: 34 }, (_, i) => (
          <circle key={i} r={38 + i * 1.75} fill="none" stroke={clear ? '#ffffff' : '#000000'} strokeWidth="0.35" opacity={clear ? 0.12 : 0.28} />
        ))}
        {[44, 62, 80].map((r) => (
          <circle key={r} r={r} fill="none" stroke="#000" strokeWidth="1.1" opacity={clear ? 0.12 : 0.35} />
        ))}
        {/* light falling across the grooves */}
        <path d="M0 0 L -40 -100 L 22 -100 Z" fill="#fff" opacity="0.07" />
        <path d="M0 0 L 40 100 L -22 100 Z" fill="#fff" opacity="0.05" />
        <circle r="97.5" fill="none" stroke="#000" strokeWidth="1" opacity="0.5" />
      </g>
      {/* label */}
      <g className="vm-vinyl__label">
        <circle r="34" fill={release.cover.accent} />
        <circle r="34" fill="none" stroke={release.cover.bg} strokeWidth="2.5" opacity="0.6" />
        <circle r="30" fill="none" stroke={release.cover.bg} strokeWidth="0.4" opacity="0.6" />
        <text fill={release.cover.bg} fontSize="5" fontWeight="700" letterSpacing="0.8" fontFamily="Inter Variable, sans-serif">
          <textPath href={`#lt${uid}`} startOffset="50%" textAnchor="middle">{release.label.toUpperCase()}</textPath>
        </text>
        <text y="-9" textAnchor="middle" fill={release.cover.bg} fontSize="5.6" fontFamily="Fraunces Variable, Georgia, serif">
          {release.title.length > 20 ? release.title.slice(0, 19) + '…' : release.title}
        </text>
        <text y="15" textAnchor="middle" fill={release.cover.bg} fontSize="3.6" letterSpacing="0.6" fontFamily="Inter Variable, sans-serif" opacity="0.85">
          {artist.name.toUpperCase()}
        </text>
        <text x="-15" y="4" textAnchor="middle" fill={release.cover.bg} fontSize="4.4" fontWeight="700" fontFamily="Inter Variable, sans-serif">{side}</text>
        <text x="15" y="4" textAnchor="middle" fill={release.cover.bg} fontSize="3.4" fontFamily="Inter Variable, sans-serif">
          {release.format === 'single' ? '45' : '33⅓'}
        </text>
        <text fill={release.cover.bg} fontSize="3.3" letterSpacing="0.5" fontFamily="Inter Variable, sans-serif" opacity="0.85">
          <textPath href={`#lb${uid}`} startOffset="50%" textAnchor="middle">{release.catalog} · VINYLMODE DEMO</textPath>
        </text>
        <circle r="2.6" fill="#0d0b09" />
      </g>
    </svg>
  );
}

const SPINE: Record<DemoRelease['format'], { w: number; h: number }> = {
  single: { w: 17, h: 60 },
  ep: { w: 23, h: 79 },
  album: { w: 31, h: 97 },
};

/** A record spine standing on the shelf. Width and height follow the physical format. */
export function Spine({ release, sealed, firstPress }: { release: DemoRelease; sealed?: boolean; firstPress?: boolean }) {
  const artist = artistById(release.artistId);
  const { w, h } = SPINE[release.format];
  const style = {
    '--spine-bg': release.cover.bg,
    '--spine-ink': release.cover.ink,
    '--spine-accent': release.cover.accent,
    '--spine-w': `${w}px`,
    height: `${h}%`,
  } as CSSProperties;
  return (
    <span className={`vm-spine vm-spine--${release.format}${sealed ? ' is-sealed' : ''}`} style={style}>
      <span className="vm-spine__text">
        <span className="vm-spine__artist">{artist.name}</span>
        <span className="vm-spine__title">{release.title}</span>
      </span>
      {firstPress && <span className="vm-spine__fp" aria-hidden="true" />}
      <span className="vm-spine__cat" aria-hidden="true">{release.catalog.split('-')[1]}</span>
    </span>
  );
}

interface SleeveProps {
  release: DemoRelease;
  sealed?: boolean;
  /** First Press mark and copy serial, printed on the sleeve — never on the artwork. */
  firstPress?: { serial: number; editionSize: number } | null;
  className?: string;
  bare?: boolean;
}

/**
 * The digital sleeve: artwork inside a paper jacket. Sealed copies wear a
 * shrink-wrap sheen. A First Press copy carries a restrained foil-stamped mark
 * on the jacket's lower edge, outside the artist's artwork.
 */
export function Sleeve({ release, sealed, firstPress, className, bare }: SleeveProps) {
  return (
    <div className={`vm-sleeve${sealed ? ' is-sealed' : ''} ${className ?? ''}`}>
      <div className="vm-sleeve__art">
        <CoverArt release={release} bare={bare} />
        {sealed && <span className="vm-sleeve__wrap" aria-hidden="true" />}
      </div>
      {firstPress && (
        <div className="vm-sleeve__fp">
          <span className="vm-fp-mark">First Press</span>
          <span className="vm-sleeve__serial">No. {pad4(firstPress.serial)} / {pad4(firstPress.editionSize)}</span>
        </div>
      )}
    </div>
  );
}

/** Abstract artist mark (no likeness): initials over the artist's palette. */
export function ArtistMark({ artist, size = 64 }: { artist: DemoArtist; size?: number }) {
  const initials = artist.name.replace(/^The /, '').split(/[\s&]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('');
  const [a, b, c] = artist.palette;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="vm-artist-mark" aria-hidden="true">
      <circle cx="32" cy="32" r="32" fill={b} />
      <path d="M0 44 A 40 40 0 0 1 64 30 L 64 64 L 0 64 Z" fill={a} opacity="0.9" />
      <circle cx="46" cy="18" r="7" fill={c} opacity="0.9" />
      <text x="32" y="40" textAnchor="middle" fontFamily="Fraunces Variable, Georgia, serif" fontSize="22" fill={c}>{initials}</text>
    </svg>
  );
}
