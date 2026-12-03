/**
 * Global acquisition visual: companies in every region → Muffin Data's
 * evaluation → written agreement. Pure SVG; gentle data-flow motion that
 * switches off under prefers-reduced-motion.
 */
const NODES = [
  { x: 112, y: 132, l: "North America", a: "middle" },
  { x: 146, y: 262, l: "South America", a: "middle" },
  { x: 206, y: 102, l: "Europe & UK", a: "middle" },
  { x: 222, y: 214, l: "Africa", a: "middle" },
  { x: 250, y: 160, l: "Middle East", a: "end", dx: -12, dy: 4 },
  { x: 282, y: 186, l: "India", a: "middle", dy: 20, hub: true },
  { x: 300, y: 126, l: "China", a: "middle", hub: true },
  { x: 346, y: 142, l: "Japan", a: "middle", hub: true },
  { x: 322, y: 222, l: "Singapore", a: "middle", dy: 20, hub: true },
  { x: 314, y: 270, l: "Oceania", a: "middle", dy: 20 },
];
const HUB = { x: 478, y: 190 };

export function GlobalAcquisitionVisual() {
  return (
    <svg viewBox="0 0 560 380" role="img" aria-labelledby="gav-t gav-d" className="h-auto w-full">
      <title id="gav-t">Business data from companies worldwide flowing to Muffin Data</title>
      <desc id="gav-d">Companies in North and South America, Europe and the UK, Africa, the Middle East, India, China, Japan, Singapore and Oceania submit data assets. Muffin Data evaluates each one, agrees terms in writing and acquires eligible datasets.</desc>
      <defs>
        <linearGradient id="gav-line" x1="0" x2="1"><stop offset="0" stopColor="#C9A24A" stopOpacity=".12" /><stop offset="1" stopColor="#C9A24A" stopOpacity=".85" /></linearGradient>
        <radialGradient id="gav-glow"><stop offset="0" stopColor="#C9A24A" stopOpacity=".26" /><stop offset="1" stopColor="#C9A24A" stopOpacity="0" /></radialGradient>
        <clipPath id="gav-globe"><circle cx="220" cy="190" r="155" /></clipPath>
      </defs>

      {/* globe */}
      <circle cx="220" cy="190" r="155" fill="rgba(255,255,255,.025)" stroke="rgba(255,255,255,.14)" />
      <g clipPath="url(#gav-globe)" fill="none" stroke="rgba(255,255,255,.07)">
        {[40, 82, 124].map((rx) => <ellipse key={rx} cx="220" cy="190" rx={rx} ry="155" />)}
        {[-104, -52, 0, 52, 104].map((dy) => <line key={dy} x1="60" x2="380" y1={190 + dy} y2={190 + dy} />)}
      </g>

      {/* flows */}
      {NODES.map((n, i) => {
        const d = `M${n.x} ${n.y} C ${n.x + 90} ${n.y}, ${HUB.x - 120} ${HUB.y}, ${HUB.x - 46} ${HUB.y}`;
        return (
          <g key={n.l}>
            <path d={d} fill="none" stroke="url(#gav-line)" strokeWidth="1.3" />
            <path d={d} fill="none" stroke="#E8D5A3" strokeWidth="1.6" strokeDasharray="2 16" strokeLinecap="round" className="gav-flow" style={{ animationDelay: `${(i % 5) * 0.4}s` }} />
          </g>
        );
      })}
      {NODES.map((n) => (
        <g key={`n-${n.l}`}>
          <circle cx={n.x} cy={n.y} r={n.hub ? 10 : 8} fill="rgba(201,162,74,.18)" className={n.hub ? "gav-pulse" : undefined} />
          <circle cx={n.x} cy={n.y} r="3.6" fill="#C9A24A" />
          <text x={n.x + (n.dx ?? 0)} y={n.y + (n.dy ?? -13)} textAnchor={n.a} fontSize="10.5" fontFamily="Inter Variable, sans-serif" fill="rgba(255,255,255,.78)">{n.l}</text>
        </g>
      ))}

      {/* hub */}
      <circle cx={HUB.x} cy={HUB.y} r="110" fill="url(#gav-glow)" />
      <rect x={HUB.x - 46} y={HUB.y - 46} width="92" height="92" rx="12" fill="#1a1a1a" stroke="#C9A24A" strokeWidth="1.5" />
      <text x={HUB.x} y={HUB.y - 4} textAnchor="middle" fontSize="13.5" fontWeight="600" fontFamily="Inter Tight Variable, sans-serif" fill="#fff">Muffin</text>
      <text x={HUB.x} y={HUB.y + 14} textAnchor="middle" fontSize="13.5" fontWeight="600" fontFamily="Inter Tight Variable, sans-serif" fill="#C9A24A">Data</text>
      {["Evaluate", "Agree in writing", "Acquire"].map((t, i) => (
        <g key={t} transform={`translate(${HUB.x - 58} ${HUB.y + 66 + i * 26})`}>
          <rect width="116" height="20" rx="3" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.14)" />
          <text x="58" y="13.5" textAnchor="middle" fontSize="9.5" letterSpacing=".6" fontFamily="JetBrains Mono Variable, monospace" fill="rgba(255,255,255,.8)">{t.toUpperCase()}</text>
        </g>
      ))}
      <style>{`
        .gav-flow { animation: gav-dash 2.8s linear infinite; }
        .gav-pulse { animation: gav-pulse 2.4s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
        @keyframes gav-dash { to { stroke-dashoffset: -72; } }
        @keyframes gav-pulse { 50% { opacity: .35; transform: scale(1.6); } }
        @media (prefers-reduced-motion: reduce) { .gav-flow, .gav-pulse { animation: none; } }
      `}</style>
    </svg>
  );
}
