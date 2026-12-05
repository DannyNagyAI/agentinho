/**
 * Startsidans bild: Sigge ritar en stjärna (samma program som eleverna kan skriva:
 * upprepa 5 gånger: gå fram 150, sväng höger 144). Ren SVG, inga bilder utifrån.
 */
function starPoints(): string {
  let x = 150, y = 178, h = 72; // startriktning: snett uppåt höger
  const pts = [[x, y]];
  for (let i = 0; i < 5; i++) {
    const r = ((h - 90) * Math.PI) / 180;
    x += Math.cos(r) * 150;
    y += Math.sin(r) * 150;
    pts.push([x, y]);
    h += 144;
  }
  return pts.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' ');
}

export function HeroArt() {
  return (
    <svg className="hero-art" viewBox="0 0 400 320" role="img" aria-label="Sköldpaddan Sigge med robotskal har ritat en rosa stjärna på ett rutat papper.">
      <defs>
        <pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse">
          <path d="M25 0H0V25" fill="none" stroke="#efe6d8" strokeWidth="1.5" />
        </pattern>
        <radialGradient id="steel" cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#a9bdd2" />
          <stop offset="1" stopColor="#5d7590" />
        </radialGradient>
        <filter id="glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="1.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect x="8" y="8" width="384" height="304" rx="26" fill="#fff" stroke="#1b1b2f" strokeWidth="3" />
      <rect x="20" y="20" width="360" height="280" rx="16" fill="url(#grid)" />
      <polyline className="hero-star" points={starPoints()} fill="none" stroke="#c2185b" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
      {/* Koden bakom stjärnan, som block */}
      <g className="hero-label" fontFamily="Lexend, sans-serif" fontWeight="600" fontSize="12.5" fill="#fff">
        <rect x="30" y="232" width="172" height="26" rx="8" fill="#a3367a" />
        <text x="42" y="249">upprepa 5 gånger</text>
        <rect x="44" y="256" width="150" height="24" rx="6" fill="#2f5fb3" />
        <text x="54" y="272">gå fram 150 steg</text>
        <rect x="44" y="278" width="150" height="24" rx="6" fill="#5b3fa8" />
        <text x="54" y="294">sväng höger 144°</text>
      </g>
      {/* Sigge – sköldpadda med robotskal, sedd ovanifrån */}
      <g className="hero-sigge" transform="translate(150 178)">
        <ellipse cx="3" cy="8" rx="30" ry="18" fill="rgba(27,27,47,.15)" />
        <g transform="scale(1.75)" strokeLinejoin="round" strokeLinecap="round">
          <ellipse cx="-12" cy="-7" rx="4.6" ry="3.6" transform="rotate(-29 -12 -7)" fill="#58b36f" stroke="#1b1b2f" strokeWidth="1.8" />
          <ellipse cx="12" cy="-7" rx="4.6" ry="3.6" transform="rotate(29 12 -7)" fill="#58b36f" stroke="#1b1b2f" strokeWidth="1.8" />
          <ellipse cx="-11" cy="8" rx="4.6" ry="3.6" transform="rotate(-29 -11 8)" fill="#58b36f" stroke="#1b1b2f" strokeWidth="1.8" />
          <ellipse cx="11" cy="8" rx="4.6" ry="3.6" transform="rotate(29 11 8)" fill="#58b36f" stroke="#1b1b2f" strokeWidth="1.8" />
          <path d="M-2.5 12 L0 18 L2.5 12 Z" fill="#58b36f" stroke="#1b1b2f" strokeWidth="1.8" />
          <ellipse rx="14" ry="15" fill="url(#steel)" stroke="#1b1b2f" strokeWidth="2" />
          <polygon points="7.36,4.50 0.00,9.00 -7.36,4.50 -7.36,-4.50 -0.00,-9.00 7.36,-4.50" fill="#b4c6d8" stroke="#1b1b2f" strokeWidth="1.4" />
          <path d="M7.36 4.50L11.78 7.30 M0.00 9.00L0.00 14.60 M-7.36 4.50L-11.78 7.30 M-7.36 -4.50L-11.78 -7.30 M-0.00 -9.00L-0.00 -14.60 M7.36 -4.50L11.78 -7.30" stroke="rgba(27,27,47,.45)" strokeWidth="1" />
          <circle cx="6.58" cy="-9.71" r="1.9" fill="#ffd23f" stroke="#1b1b2f" strokeWidth="1" filter="url(#glow)" />
          <circle cx="10.65" cy="3.71" r="1.9" fill="#ffd23f" stroke="#1b1b2f" strokeWidth="1" filter="url(#glow)" />
          <circle cx="0.00" cy="12.00" r="1.9" fill="#ffd23f" stroke="#1b1b2f" strokeWidth="1" filter="url(#glow)" />
          <circle cx="-10.65" cy="3.71" r="1.9" fill="#46566a" stroke="#1b1b2f" strokeWidth="1" />
          <circle cx="-6.58" cy="-9.71" r="1.9" fill="#46566a" stroke="#1b1b2f" strokeWidth="1" />
          <circle r="3.4" fill="#c2185b" stroke="#c2185b" strokeWidth="2" />
          <circle cy="-18.5" r="7" fill="#58b36f" stroke="#1b1b2f" strokeWidth="1.8" />
          <circle cx="-4.6" cy="-16.3" r="1.6" fill="rgba(232,93,117,.6)" />
          <circle cx="4.6" cy="-16.3" r="1.6" fill="rgba(232,93,117,.6)" />
          <path d="M-4.9 -20.2 a2 2 0 0 1 3.8 0 M1.1 -20.2 a2 2 0 0 1 3.8 0" fill="none" stroke="#1b1b2f" strokeWidth="1.6" />
        </g>
        {/* Partyhatt */}
        <g transform="translate(0 -43) scale(1.1)">
          <path d="M-9 0 L0 -22 L9 0 Z" fill="#2f5fb3" stroke="#1b1b2f" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M-6 -6 L6 -4.5 M-3 -13 L3.5 -12" stroke="#ffd23f" strokeWidth="2.2" strokeLinecap="round" />
          <circle cy="-23" r="3.4" fill="#ffd23f" stroke="#1b1b2f" strokeWidth="1.6" />
        </g>
      </g>
      {/* Märken som svävar */}
      <g className="hero-medal" transform="translate(346 266)">
        <circle r="24" fill="#ffd23f" stroke="#b37400" strokeWidth="3" />
        <text y="9" textAnchor="middle" fontSize="24">🔁</text>
      </g>
      <g className="hero-medal two" transform="translate(348 54)">
        <circle r="20" fill="#ffd23f" stroke="#b37400" strokeWidth="3" />
        <text y="8" textAnchor="middle" fontSize="20">📐</text>
      </g>
    </svg>
  );
}
