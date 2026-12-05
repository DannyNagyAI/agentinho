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
    <svg className="hero-art" viewBox="0 0 400 320" role="img" aria-label="Sköldpaddan Sigge med solglasögon har ritat en rosa stjärna på ett rutat papper.">
      <defs>
        <pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse">
          <path d="M25 0H0V25" fill="none" stroke="#efe6d8" strokeWidth="1.5" />
        </pattern>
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
      {/* Sigge – en cool sköldpadda med solglasögon, sedd ovanifrån */}
      <g className="hero-sigge" transform="translate(150 178)">
        <ellipse cx="3" cy="8" rx="30" ry="18" fill="rgba(27,27,47,.15)" />
        <g transform="scale(1.75)" strokeLinejoin="round" strokeLinecap="round">
          <ellipse cx="-12" cy="-7" rx="4.6" ry="3.6" transform="rotate(-29 -12 -7)" fill="#8fcf6a" stroke="#1b1b2f" strokeWidth="1.8" />
          <ellipse cx="12" cy="-7" rx="4.6" ry="3.6" transform="rotate(29 12 -7)" fill="#8fcf6a" stroke="#1b1b2f" strokeWidth="1.8" />
          <ellipse cx="-11" cy="8" rx="4.6" ry="3.6" transform="rotate(-29 -11 8)" fill="#8fcf6a" stroke="#1b1b2f" strokeWidth="1.8" />
          <ellipse cx="11" cy="8" rx="4.6" ry="3.6" transform="rotate(29 11 8)" fill="#8fcf6a" stroke="#1b1b2f" strokeWidth="1.8" />
          <path d="M-2.5 12 L0 18 L2.5 12 Z" fill="#8fcf6a" stroke="#1b1b2f" strokeWidth="1.8" />
          <ellipse rx="14" ry="15" fill="#2f7d4a" stroke="#1b1b2f" strokeWidth="2" />
          <polygon points="-3.6,-2.6 3.6,-2.6 4.2,2.4 -4.2,2.4" transform="rotate(36) translate(0 -9.8)" fill="#ffc61a" stroke="#1b1b2f" strokeWidth="1.1" />
          <polygon points="-3.6,-2.6 3.6,-2.6 4.2,2.4 -4.2,2.4" transform="rotate(108) translate(0 -9.8)" fill="#ffc61a" stroke="#1b1b2f" strokeWidth="1.1" />
          <polygon points="-3.6,-2.6 3.6,-2.6 4.2,2.4 -4.2,2.4" transform="rotate(180) translate(0 -9.8)" fill="#ffc61a" stroke="#1b1b2f" strokeWidth="1.1" />
          <polygon points="-3.6,-2.6 3.6,-2.6 4.2,2.4 -4.2,2.4" transform="rotate(252) translate(0 -9.8)" fill="#4f9f55" stroke="#1b1b2f" strokeWidth="1.1" />
          <polygon points="-3.6,-2.6 3.6,-2.6 4.2,2.4 -4.2,2.4" transform="rotate(324) translate(0 -9.8)" fill="#4f9f55" stroke="#1b1b2f" strokeWidth="1.1" />
          <polygon points="4.85,3.00 0.00,6.00 -4.85,3.00 -4.85,-3.00 0.00,-6.00 4.85,-3.00" fill="#4f9f55" stroke="#1b1b2f" strokeWidth="1.1" />
          <circle r="3.4" fill="#c2185b" stroke="#c2185b" strokeWidth="2" />
          <circle cy="-18.5" r="7" fill="#8fcf6a" stroke="#1b1b2f" strokeWidth="1.8" />
          <ellipse cx="-3.1" cy="-19.3" rx="2.9" ry="2.3" fill="#1b1b2f" />
          <ellipse cx="3.1" cy="-19.3" rx="2.9" ry="2.3" fill="#1b1b2f" />
          <path d="M-0.6 -19.9 H0.6 M-5.8 -18.9 L-6.8 -16.3 M5.8 -18.9 L6.8 -16.3" stroke="#1b1b2f" strokeWidth="1.3" />
          <path d="M-4.7 -19.1 L-3.5 -20.5 M1.5 -19.1 L2.7 -20.5" stroke="rgba(255,255,255,.85)" strokeWidth="0.9" />
          <path d="M-1.4 -24.4 A2.6 2.6 0 0 1 1.4 -24.4" fill="none" stroke="#1b1b2f" strokeWidth="1.3" />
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
