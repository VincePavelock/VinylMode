import { useId } from 'react';
import { artistById, fmtTime, type DemoRelease } from '../data';

/**
 * Generative album artwork for the fictional demo catalogue. Each cover is drawn
 * from a small spec (motif + palette), so the demo ships with no image files and
 * nothing to license.
 */
interface CoverProps {
  release: DemoRelease;
  className?: string;
  /** Hide the printed title/artist (e.g. on tiny thumbnails). */
  bare?: boolean;
  title?: string;
}

function Motif({ release }: { release: DemoRelease }) {
  const { motif, bg, ink, accent, accent2 } = release.cover;
  switch (motif) {
    case 'sun':
      return (
        <g>
          <rect width="300" height="300" fill={bg} />
          <circle cx="150" cy="168" r="78" fill={accent} />
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x="0" y={168 + i * 9} width="300" height={2.2 + i * 0.6} fill={bg} />
          ))}
          <rect x="0" y="246" width="300" height="54" fill={accent2} opacity="0.85" />
          <path d="M0 246 Q75 236 150 246 T300 246" fill="none" stroke={ink} strokeWidth="1" opacity="0.5" />
        </g>
      );
    case 'waves':
      return (
        <g>
          <rect width="300" height="300" fill={bg} />
          {Array.from({ length: 14 }, (_, i) => (
            <path
              key={i}
              d={`M-10 ${90 + i * 15} Q 40 ${78 + i * 15} 90 ${90 + i * 15} T 190 ${90 + i * 15} T 310 ${90 + i * 15}`}
              fill="none"
              stroke={i % 4 === 0 ? accent2 : accent}
              strokeWidth={i % 4 === 0 ? 2.4 : 1.4}
              opacity={0.35 + (i / 14) * 0.6}
            />
          ))}
          <circle cx="222" cy="58" r="16" fill={ink} opacity="0.9" />
        </g>
      );
    case 'bauhaus':
      return (
        <g>
          <rect width="300" height="300" fill={bg} />
          <rect x="30" y="30" width="120" height="240" fill={accent} />
          <circle cx="198" cy="102" r="66" fill={ink} />
          <path d="M150 270 L270 270 L270 150 Z" fill={accent2} opacity="0.92" />
          <rect x="150" y="30" width="4" height="240" fill={bg} />
          <circle cx="90" cy="150" r="22" fill={bg} />
        </g>
      );
    case 'type': {
      const word = release.title.split(' ')[0]!.toUpperCase();
      return (
        <g>
          <rect width="300" height="300" fill={bg} />
          {Array.from({ length: 6 }, (_, i) => (
            <text key={i} x="-8" y={58 + i * 46} fontFamily="Inter Variable, sans-serif" fontWeight="800" fontSize="52"
              fill={i === 2 ? accent : ink} opacity={i === 2 ? 1 : 0.14} letterSpacing="-2">
              {word} {word}
            </text>
          ))}
          <rect x="0" y="150" width="300" height="3" fill={accent2} />
        </g>
      );
    }
    case 'rings':
      return (
        <g>
          <rect width="300" height="300" fill={bg} />
          {Array.from({ length: 11 }, (_, i) => (
            <circle key={i} cx="150" cy="150" r={18 + i * 12} fill="none" stroke={i % 3 === 0 ? accent2 : accent}
              strokeWidth={i % 3 === 0 ? 3 : 1.2} opacity={0.95 - i * 0.06} />
          ))}
          <circle cx="150" cy="150" r="12" fill={ink} />
        </g>
      );
    case 'blocks':
      return (
        <g>
          <rect width="300" height="300" fill={bg} />
          {[[0, 0, 3, 1], [0, 1, 1, 2], [1, 1, 2, 1], [1, 2, 1, 1], [2, 2, 1, 1]].map(([x, y, w, h], i) => (
            <rect key={i} x={24 + x! * 84} y={24 + y! * 84} width={w! * 84 - 8} height={h! * 84 - 8}
              fill={[accent, accent2, ink, accent2, accent][i]} opacity={i === 2 ? 0.9 : 1} />
          ))}
        </g>
      );
    case 'arches':
      return (
        <g>
          <rect width="300" height="300" fill={bg} />
          {Array.from({ length: 5 }, (_, i) => {
            const w = 220 - i * 40;
            return (
              <path key={i} d={`M${150 - w / 2} 270 V ${170 - i * 6} A ${w / 2} ${w / 2} 0 0 1 ${150 + w / 2} ${170 - i * 6} V 270 Z`}
                fill={[accent2, accent, bg, accent, ink][i]} opacity={i === 2 ? 1 : 0.95} />
            );
          })}
          <rect x="30" y="270" width="240" height="2" fill={ink} opacity="0.6" />
        </g>
      );
    case 'dots':
      return (
        <g>
          <rect width="300" height="300" fill={bg} />
          {Array.from({ length: 81 }, (_, i) => {
            const x = i % 9, y = Math.floor(i / 9);
            const d = Math.hypot(x - 4, y - 4);
            return <circle key={i} cx={30 + x * 30} cy={30 + y * 30} r={Math.max(1.5, 11 - d * 2.2)} fill={d < 2.2 ? accent : accent2} opacity={d < 2.2 ? 1 : 0.55} />;
          })}
        </g>
      );
    case 'grid':
      return (
        <g>
          <rect width="300" height="300" fill={bg} />
          {Array.from({ length: 13 }, (_, i) => (
            <g key={i} opacity="0.35">
              <line x1={i * 25} y1="0" x2={i * 25} y2="300" stroke={accent} strokeWidth="0.6" />
              <line x1="0" y1={i * 25} x2="300" y2={i * 25} stroke={accent} strokeWidth="0.6" />
            </g>
          ))}
          <path d="M0 210 C 60 210 70 90 120 90 S 180 190 220 160 S 270 60 300 70" fill="none" stroke={accent2} strokeWidth="3" />
          <path d="M0 230 C 60 230 80 140 130 140 S 190 220 230 200 S 280 120 300 120" fill="none" stroke={accent} strokeWidth="1.5" />
          <circle cx="120" cy="90" r="5" fill={ink} />
        </g>
      );
  }
}

export function CoverArt({ release, className, bare, title }: CoverProps) {
  const uid = useId().replace(/:/g, '');
  const artist = artistById(release.artistId);
  const { ink, type } = release.cover;
  const font = type === 'serif' ? 'Fraunces Variable, Georgia, serif' : 'Inter Variable, sans-serif';
  const light = release.cover.motif === 'arches' && release.cover.bg.startsWith('#e');
  return (
    <svg className={className} viewBox="0 0 300 300" role="img" aria-label={title ?? `${release.title} by ${artist.name}, cover artwork`}
      preserveAspectRatio="xMidYMid slice">
      <defs>
        <filter id={`g${uid}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0.09 0" />
        </filter>
      </defs>
      <Motif release={release} />
      {!bare && (
        <g fill={ink}>
          <text x="20" y="34" fontFamily={font} fontSize={type === 'serif' ? 22 : 15} fontWeight={type === 'serif' ? 500 : 700}
            letterSpacing={type === 'serif' ? 0 : 2} opacity={light ? 1 : 0.95} style={{ textTransform: type === 'sans' ? 'uppercase' : 'none' }}>
            {type === 'sans' ? release.title.toUpperCase() : release.title}
          </text>
          <text x="20" y={type === 'serif' ? 54 : 52} fontFamily="Inter Variable, sans-serif" fontSize="9.5" fontWeight="600" letterSpacing="2.2" opacity="0.8">
            {artist.name.toUpperCase()}
          </text>
        </g>
      )}
      <rect width="300" height="300" filter={`url(#g${uid})`} />
    </svg>
  );
}

/** Back cover: tracklist by side, catalogue number and a fictional barcode panel. */
export function BackCover({ release, className }: { release: DemoRelease; className?: string }) {
  const artist = artistById(release.artistId);
  const { bg, ink, accent } = release.cover;
  const half = Math.ceil(release.tracks.length / 2);
  const sides = [release.tracks.slice(0, half), release.tracks.slice(half)];
  return (
    <svg className={className} viewBox="0 0 300 300" role="img" aria-label={`${release.title}, back cover with tracklist`}>
      <rect width="300" height="300" fill={bg} />
      <rect x="0" y="0" width="300" height="300" fill="#000" opacity="0.18" />
      <text x="20" y="34" fill={ink} fontFamily="Fraunces Variable, Georgia, serif" fontSize="17">{release.title}</text>
      <text x="20" y="50" fill={ink} opacity="0.7" fontFamily="Inter Variable, sans-serif" fontSize="7.5" letterSpacing="1.6">{artist.name.toUpperCase()}</text>
      {sides.map((side, s) => (
        <g key={s} transform={`translate(20 ${74 + s * (half * 15 + 26)})`}>
          <text fill={accent} fontFamily="Inter Variable, sans-serif" fontSize="7.5" fontWeight="700" letterSpacing="1.8">SIDE {s === 0 ? 'A' : 'B'}</text>
          {side.map((t, i) => (
            <g key={t.title} transform={`translate(0 ${14 + i * 15})`}>
              <text fill={ink} fontFamily="Inter Variable, sans-serif" fontSize="9">{`${s === 0 ? 'A' : 'B'}${i + 1}  ${t.title}`}</text>
              <text x="260" textAnchor="end" fill={ink} opacity="0.65" fontFamily="Inter Variable, sans-serif" fontSize="8.5">{fmtTime(t.duration)}</text>
            </g>
          ))}
        </g>
      ))}
      <g transform="translate(20 262)" fill={ink} opacity="0.7" fontFamily="Inter Variable, sans-serif" fontSize="6.5">
        <text>{release.label} · {release.catalog}</text>
        <text y="10">Demonstration artwork · fictional release</text>
      </g>
      <g transform="translate(222 256)">
        <rect width="58" height="28" fill="#f2ede4" />
        {Array.from({ length: 24 }, (_, i) => (
          <rect key={i} x={4 + i * 2.1} y="4" width={i % 3 === 0 ? 1.4 : 0.7} height="16" fill="#171310" />
        ))}
        <text x="29" y="26" textAnchor="middle" fontSize="4" fill="#171310" fontFamily="Inter Variable, sans-serif">DEMO</text>
      </g>
    </svg>
  );
}
