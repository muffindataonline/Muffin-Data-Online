/**
 * "Old stack → new revenue" illustration: business records (left) flow through a
 * privacy layer (centre) into an acquisition-ready dataset (right). Pure SVG.
 */
const sources = [
  { y: 70, label: "Email & calendar", icon: "M-7 -5h14v10h-14z M-7 -5l7 5 7-5" },
  { y: 150, label: "Documents", icon: "M-5 -7h7l3 3v11h-10z M-2 -1h4 M-2 2h4" },
  { y: 230, label: "Chat & collaboration", icon: "M-7 -6h14v9h-8l-4 3v-3h-2z" },
  { y: 310, label: "CRM & billing", icon: "M-7 6v-5 M-2 6v-10 M3 6v-7 M8 6v-12" },
];

export function HeroIllustration({ dark = false }) {
  const card = dark ? "#262626" : "#fff", stroke = dark ? "rgba(255,255,255,.14)" : "#E2E2E2", ink = dark ? "#fff" : "#242424", chip = dark ? "#333" : "#F4F4F2";
  return (
    <svg viewBox="0 0 560 380" role="img" aria-labelledby="hero-ill-title hero-ill-desc" className="h-auto w-full">
      <title id="hero-ill-title">Your business records becoming an acquisition-ready dataset</title>
      <desc id="hero-ill-desc">Email, documents, chat and CRM records pass through a privacy and de-identification layer before becoming a packaged, acquisition-ready dataset.</desc>
      <defs>
        <linearGradient id="gGold" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#E8D5A3" /><stop offset="1" stopColor="#C9A24A" /></linearGradient>
        <radialGradient id="gGlow"><stop offset="0" stopColor="#C9A24A" stopOpacity=".35" /><stop offset="1" stopColor="#C9A24A" stopOpacity="0" /></radialGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#242424" floodOpacity=".10" /></filter>
        <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#242424" opacity=".07" /></pattern>
      </defs>
      {!dark && <rect width="560" height="380" fill="url(#dots)" />}
      <circle cx="430" cy="190" r="150" fill="url(#gGlow)" />

      {/* flows */}
      {sources.map((s, i) => (
        <g key={s.label}>
          <path d={`M178 ${s.y} C 225 ${s.y}, 230 190, 262 190`} fill="none" stroke={stroke} strokeWidth="2" />
          <path d={`M178 ${s.y} C 225 ${s.y}, 230 190, 262 190`} fill="none" stroke="#C9A24A" strokeWidth="2" strokeDasharray="4 10" className="md-flow" style={{ animationDelay: `${i * 0.35}s` }} />
        </g>
      ))}
      <path d="M318 190 H 372" stroke="#C9A24A" strokeWidth="2" strokeDasharray="4 10" className="md-flow" />

      {/* source cards */}
      {sources.map((s) => (
        <g key={s.label} transform={`translate(10 ${s.y - 26})`} filter={dark ? undefined : "url(#soft)"}>
          <rect width="168" height="52" rx="8" fill={card} stroke={stroke} />
          <circle cx="28" cy="26" r="15" fill={chip} />
          <path d={s.icon} transform="translate(28 26)" fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <text x="50" y="30" fontSize="11.5" fontFamily="Inter Variable, sans-serif" fill={ink} fontWeight="500">{s.label}</text>
        </g>
      ))}

      {/* privacy layer */}
      <g transform="translate(290 190)" filter={dark ? undefined : "url(#soft)"}>
        <circle r="30" fill={card} stroke="#C9A24A" strokeWidth="1.5" />
        <path d="M0 -14 L11 -9 V1 C11 8 6 12 0 15 C-6 12 -11 8 -11 1 V-9 Z" fill="url(#gGold)" />
        <path d="M-4.5 0.5 L-1 4 L5 -3" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <text x="290" y="244" textAnchor="middle" fontSize="10.5" letterSpacing="1.6" fontFamily="Inter Variable, sans-serif" fill={dark ? "rgba(255,255,255,.55)" : "#737373"} fontWeight="600">DE-IDENTIFY</text>

      {/* dataset / AI core */}
      <g transform="translate(372 96)" filter={dark ? undefined : "url(#soft)"}>
        <rect width="172" height="188" rx="10" fill={dark ? "#F5EDD8" : "#242424"} />
        <text x="20" y="34" fontSize="10.5" letterSpacing="1.6" fontFamily="Inter Variable, sans-serif" fill={dark ? "#A8842F" : "#E8D5A3"} fontWeight="600">READY TO ACQUIRE</text>
        {[0, 1, 2, 3, 4].map((r) => (
          <g key={r} transform={`translate(20 ${52 + r * 22})`}>
            <rect width={[132, 104, 120, 88, 112][r]} height="8" rx="4" fill={dark ? "#242424" : "#fff"} opacity={dark ? 0.1 : 0.14} />
            <rect width={[46, 30, 64, 22, 52][r]} height="8" rx="4" fill="url(#gGold)" />
          </g>
        ))}
        <g transform="translate(20 160)">
          <circle cx="6" cy="0" r="4" fill="#C9A24A" className="md-pulse" />
          <text x="18" y="4" fontSize="10.5" fontFamily="Inter Variable, sans-serif" fill={dark ? "#242424" : "#fff"} opacity=".85">De-identified · packaged</text>
        </g>
      </g>
      <style>{`
        .md-flow { animation: md-dash 2.4s linear infinite; }
        .md-pulse { animation: md-pulse 2s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
        @keyframes md-dash { to { stroke-dashoffset: -56; } }
        @keyframes md-pulse { 50% { opacity: .35; transform: scale(1.5); } }
        @media (prefers-reduced-motion: reduce) { .md-flow, .md-pulse { animation: none; } }
      `}</style>
    </svg>
  );
}
