/** The orb: this device among many. Dots are other shops' signals; orange ones match your findings. */
export function Orb({ dots = 24, hot = 2, size = 300, pulse = false }: { dots?: number; hot?: number; size?: number; pulse?: boolean }) {
  const pts = Array.from({ length: Math.min(40, dots) }, (_, i) => {
    const a = (i * 137.5 * Math.PI) / 180;
    const r = 0.62 + ((i * 53) % 37) / 100;
    return { x: 150 + Math.cos(a) * 132 * r, y: 95 + Math.sin(a) * 78 * r, s: 1.8 + ((i * 7) % 3) * 0.8, dark: i % 3 !== 0 };
  });
  return (
    <svg className={`orb ${pulse ? "orb--pulse" : ""}`} width={size} height={size * 0.64} viewBox="0 0 300 190" aria-hidden="true">
      <ellipse cx="150" cy="95" rx="138" ry="60" fill="none" stroke="var(--ring)" />
      <ellipse cx="150" cy="95" rx="110" ry="84" fill="none" stroke="var(--ring2)" transform="rotate(-18 150 95)" />
      <g className="orb__dots">
        {pts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.s} fill={p.dark ? "var(--ink)" : "var(--faint)"} style={{ animationDelay: `${(i % 9) * 0.35}s` }} />
        ))}
        {pts.slice(0, hot).map((p, i) => (
          <circle key={`h${i}`} cx={300 - p.x} cy={190 - p.y} r="5" fill="var(--orange)" />
        ))}
      </g>
      <defs>
        <radialGradient id="orbg" cx=".35" cy=".3">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".7" stopColor="#ece6ef" />
          <stop offset="1" stopColor="#d9d0db" />
        </radialGradient>
      </defs>
      <circle className="orb__core" cx="150" cy="95" r="40" fill="url(#orbg)" />
      <path d="M138 104 C138 86 154 80 164 82 C164 96 152 108 138 104Z" fill="#1c1c22" />
      <path d="M138 104 L156 88" stroke="#ece6ef" strokeWidth="2" />
    </svg>
  );
}
