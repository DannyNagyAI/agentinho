/**
 * Startsidans bild: Dutt ritar en stjärna (samma program som eleverna kan skriva:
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
    <svg className="hero-art" viewBox="0 0 400 320" role="img" aria-label="Dutt, en gul rund figur, har ritat en rosa stjärna på ett rutat papper.">
      <defs>
        <pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse">
          <path d="M25 0H0V25" fill="none" stroke="#efe6d8" strokeWidth="1.5" />
        </pattern>
        <radialGradient id="body" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fff3a6" />
          <stop offset="0.6" stopColor="#ffd23f" />
          <stop offset="1" stopColor="#f4b400" />
        </radialGradient>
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
      {/* Dutt */}
      <g className="hero-dutt" transform="translate(150 178)">
        <ellipse cx="3" cy="22" rx="24" ry="7" fill="rgba(27,27,47,.15)" />
        <path d="M-9 -16 L0 -33 L9 -16 Z" fill="#ff8a3d" stroke="#1b1b2f" strokeWidth="3" strokeLinejoin="round" />
        <circle r="21" fill="url(#body)" stroke="#1b1b2f" strokeWidth="3" />
        <ellipse cx="-13" cy="3" rx="4.5" ry="3" fill="#e85d75" opacity=".55" />
        <ellipse cx="13" cy="3" rx="4.5" ry="3" fill="#e85d75" opacity=".55" />
        <path d="M-13 -5 a5 5 0 0 1 9 0 M4 -5 a5 5 0 0 1 9 0" fill="none" stroke="#1b1b2f" strokeWidth="3" strokeLinecap="round" />
        <path d="M-6 4 a6 6 0 0 0 12 0 Z" fill="#7a1f3d" />
        {/* Partyhatt */}
        <g transform="translate(0 -18)">
          <path d="M-12 0 L0 -30 L12 0 Z" fill="#2f5fb3" stroke="#1b1b2f" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M-8 -9 L8 -7 M-4 -19 L5 -17" stroke="#ffd23f" strokeWidth="3" strokeLinecap="round" />
          <circle cy="-31" r="4.5" fill="#ffd23f" stroke="#1b1b2f" strokeWidth="2" />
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
