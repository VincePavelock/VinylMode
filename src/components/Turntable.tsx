import './Turntable.css';

/**
 * Empty turntable, drawn as a static object: walnut plinth, bare platter with mat,
 * tonearm parked on its rest. No audio, no interaction — the playable deck
 * (spinning record, interactive tonearm, needle drop) arrives in Build 06.
 */
export function Turntable() {
  return (
    <div className="vm-turntable" aria-hidden="true">
      <svg viewBox="0 0 520 380" className="vm-turntable__svg">
        <defs>
          <filter id="vm-tt-grain" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.004 0.2" numOctaves="4" seed="11" />
            <feColorMatrix values="0 0 0 0 0.13  0 0 0 0 0.07  0 0 0 0 0.035  0 0 0 1.35 -0.42" />
            <feComposite in2="SourceGraphic" operator="in" />
          </filter>
          <radialGradient id="vm-tt-mat" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#1c1714" />
            <stop offset="1" stopColor="#141110" />
          </radialGradient>
        </defs>

        {/* Shadow */}
        <ellipse cx="260" cy="362" rx="236" ry="12" fill="#000" opacity="0.55" filter="blur(6px)" />

        {/* Plinth: walnut body + grain + lit top edge */}
        <rect x="20" y="20" width="480" height="332" rx="10" fill="#5a3a24" />
        <rect x="20" y="20" width="480" height="332" rx="10" fill="#5a3a24" filter="url(#vm-tt-grain)" />
        <rect x="20.5" y="20.5" width="479" height="331" rx="9.5" fill="none" stroke="rgb(255 214 170 / 0.22)" />
        <rect x="20" y="330" width="480" height="22" rx="0" fill="#000" opacity="0.18" />

        {/* Top deck plate */}
        <rect x="36" y="36" width="448" height="292" rx="6" fill="#1b1613" stroke="#2e2620" />

        {/* Platter */}
        <circle cx="200" cy="182" r="128" fill="#0d0b09" />
        <circle cx="200" cy="182" r="128" fill="none" stroke="#3d332b" strokeWidth="1.5" />
        <circle cx="200" cy="182" r="122" fill="none" stroke="#2a231d" strokeWidth="5" strokeDasharray="1.2 3.2" />
        {/* Felt mat */}
        <circle cx="200" cy="182" r="114" fill="url(#vm-tt-mat)" />
        <circle cx="200" cy="182" r="114" fill="none" stroke="#241e19" />
        {/* Spindle */}
        <circle cx="200" cy="182" r="6" fill="#3a332d" />
        <circle cx="200" cy="182" r="3.2" fill="#a69c8f" />

        {/* Tonearm base & counterweight */}
        <circle cx="404" cy="86" r="30" fill="#14110f" stroke="#3d332b" />
        <circle cx="404" cy="86" r="16" fill="#2a2420" stroke="#4a4038" />
        <rect x="418" y="54" width="22" height="16" rx="3" fill="#2a2420" stroke="#4a4038" transform="rotate(-24 404 86)" />
        {/* Arm rest */}
        <rect x="436" y="226" width="16" height="22" rx="3" fill="#14110f" stroke="#3d332b" />

        {/* Tonearm parked on its rest */}
        <path d="M404 86 L438 214 L440 238" fill="none" stroke="#bdb4a7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M404 86 L438 214 L440 238" fill="none" stroke="rgb(255 255 255 / 0.35)" strokeWidth="1" strokeLinecap="round" />
        {/* Headshell */}
        <rect x="430" y="236" width="20" height="30" rx="3" fill="#2a2420" stroke="#4a4038" transform="rotate(8 440 250)" />
        <rect x="436" y="258" width="8" height="10" rx="1.5" fill="var(--vm-accent)" transform="rotate(8 440 250)" />

        {/* Speed selector and start/stop — static, in the clear corner right of the platter */}
        <circle cx="300" cy="300" r="10" fill="#14110f" stroke="#3d332b" />
        <circle cx="300" cy="300" r="2.5" fill="#756c62" />
        <rect x="324" y="292" width="34" height="16" rx="3" fill="#14110f" stroke="#3d332b" />
        <text x="341" y="303.5" textAnchor="middle" fontSize="8" fill="#756c62" fontFamily="Inter Variable, sans-serif" letterSpacing="1">33</text>
        <rect x="364" y="292" width="34" height="16" rx="3" fill="#14110f" stroke="#3d332b" />
        <text x="381" y="303.5" textAnchor="middle" fontSize="8" fill="#756c62" fontFamily="Inter Variable, sans-serif" letterSpacing="1">45</text>
      </svg>
    </div>
  );
}
