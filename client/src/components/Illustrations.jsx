// Ilustraciones SVG originales de SEED. Todas son decorativas salvo que se indique `title`.
const P = { olive: '#B8C480', lime: '#D4E79E', berry: '#922D50', crimson: '#501537', midnight: '#3C1B43', cream: '#FBF8EE' };

function Svg({ viewBox, title, className, children }) {
  return (
    <svg
      viewBox={viewBox}
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function SeedLogo({ className = 'h-9 w-9' }) {
  return (
    <Svg viewBox="0 0 64 64" className={className}>
      <rect width="64" height="64" rx="18" fill={P.midnight} />
      <path d="M32 52V30" stroke={P.lime} strokeWidth="4" strokeLinecap="round" />
      <path d="M32 33c0-10 6-15 16-15 0 10-6 15-16 15z" fill={P.olive} />
      <path d="M32 40c0-8-5-12-13-12 0 8 5 12 13 12z" fill={P.lime} />
    </Svg>
  );
}

export function HeroIllustration({ className = '' }) {
  return (
    <Svg viewBox="0 0 520 520" className={className} title="Una semilla que brota entre hojas y flores">
      <circle cx="260" cy="270" r="230" fill={P.lime} opacity="0.55" />
      <circle cx="260" cy="270" r="170" fill={P.olive} opacity="0.45" />
      <g className="floaty">
        <circle cx="96" cy="150" r="9" fill={P.berry} opacity="0.8" />
        <circle cx="440" cy="120" r="12" fill={P.crimson} opacity="0.7" />
        <circle cx="420" cy="330" r="7" fill={P.berry} opacity="0.7" />
      </g>
      <ellipse cx="260" cy="440" rx="170" ry="36" fill={P.crimson} />
      <ellipse cx="260" cy="430" rx="140" ry="26" fill={P.midnight} />
      <g className="sway">
        <path d="M260 430V250" stroke={P.midnight} strokeWidth="9" strokeLinecap="round" />
        <path d="M260 300c-8-70-70-96-132-80 6 70 62 98 132 80z" fill={P.olive} />
        <path d="M260 300c-50-30-86-48-132-80" stroke={P.midnight} strokeWidth="3" fill="none" opacity="0.35" />
        <path d="M260 340c8-62 60-90 122-78-6 64-56 90-122 78z" fill={P.lime} />
        <path d="M260 340c40-26 74-46 122-78" stroke={P.midnight} strokeWidth="3" fill="none" opacity="0.3" />
        <g transform="translate(260 232)">
          {[0, 60, 120, 180, 240, 300].map((r) => (
            <ellipse key={r} cx="0" cy="-30" rx="17" ry="30" fill={r % 120 ? P.berry : P.crimson} transform={`rotate(${r})`} />
          ))}
          <circle r="16" fill={P.lime} />
          <circle r="7" fill={P.midnight} />
        </g>
      </g>
      <ellipse cx="262" cy="448" rx="14" ry="9" fill={P.olive} transform="rotate(-12 262 448)" />
    </Svg>
  );
}

const SCENES = {
  leaf: (
    <>
      <circle cx="170" cy="44" r="22" fill="#FBF8EE" opacity="0.85" />
      <path d="M0 130c40-34 86-40 130-18 40 20 80 18 150-16V160H0z" fill={P.midnight} opacity="0.55" />
      <path d="M0 146c60-20 100-14 150 4s90 6 130-14v24H0z" fill={P.midnight} opacity="0.8" />
      <path d="M70 134V86" stroke={P.midnight} strokeWidth="5" strokeLinecap="round" />
      <path d="M70 100c0-22 14-34 36-34 0 22-14 34-36 34z" fill={P.midnight} />
      <path d="M70 112c0-16-11-26-28-26 0 16 11 26 28 26z" fill="#FBF8EE" />
    </>
  ),
  people: (
    <>
      {[
        [70, P.cream],
        [140, P.lime],
        [210, P.olive],
      ].map(([x, c]) => (
        <g key={x}>
          <circle cx={x} cy="68" r="19" fill={c} />
          <path d={`M${x - 30} 140c0-26 14-40 30-40s30 14 30 40z`} fill={c} opacity="0.9" />
        </g>
      ))}
      <path d="M40 150h200" stroke={P.cream} strokeWidth="4" strokeLinecap="round" opacity="0.6" />
    </>
  ),
  chip: (
    <>
      <rect x="62" y="28" width="156" height="104" rx="16" fill={P.olive} opacity="0.2" stroke={P.lime} strokeWidth="4" />
      <rect x="104" y="56" width="72" height="48" rx="10" fill={P.lime} />
      {[84, 112, 140, 168].map((x) => (
        <path key={x} d={`M${x} 28V12M${x} 132v16`} stroke={P.lime} strokeWidth="4" strokeLinecap="round" />
      ))}
      <circle cx="140" cy="80" r="9" fill={P.berry} />
    </>
  ),
  heart: (
    <>
      <path d="M140 138C86 100 70 76 70 56a30 30 0 0 1 70-8 30 30 0 0 1 70 8c0 20-16 44-70 82z" fill={P.lime} />
      <path d="M96 150c20 8 56 8 88 0" stroke={P.cream} strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.75" />
    </>
  ),
  bulb: (
    <>
      <g stroke={P.midnight} strokeWidth="5" strokeLinecap="round" opacity="0.55">
        <path d="M140 12v14M92 32l10 10M188 32l-10 10M72 78h14M194 78h14" />
      </g>
      <path d="M140 44a38 38 0 0 0-22 69c6 5 8 10 8 17h28c0-7 2-12 8-17a38 38 0 0 0-22-69z" fill={P.berry} />
      <rect x="122" y="134" width="36" height="9" rx="4" fill={P.midnight} />
      <path d="M130 134V96l10 10 10-10v38" stroke={P.lime} strokeWidth="4" fill="none" strokeLinejoin="round" />
    </>
  ),
};
const SCENE_BG = { leaf: P.olive, people: P.berry, chip: P.midnight, heart: P.crimson, bulb: P.lime };

export function CategoryArt({ icon, className = '' }) {
  return (
    <Svg viewBox="0 0 280 160" className={className}>
      <rect width="280" height="160" fill={SCENE_BG[icon] ?? P.olive} />
      {SCENES[icon] ?? SCENES.leaf}
    </Svg>
  );
}

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' };
const GLYPHS = {
  trash: (
    <>
      <path {...S} d="M20 22h24l-2 28a3 3 0 0 1-3 3H25a3 3 0 0 1-3-3zM16 22h32M26 22v-5h12v5M28 30v16M36 30v16" />
    </>
  ),
  water: (
    <>
      <path {...S} d="M32 10c10 13 16 20 16 29a16 16 0 0 1-32 0c0-9 6-16 16-29z" />
      <path {...S} d="M24 40a8 8 0 0 0 8 8" />
    </>
  ),
  cart: (
    <>
      <path {...S} d="M10 14h8l6 26h24l6-18H20" />
      <circle cx="27" cy="50" r="3.5" fill="currentColor" />
      <circle cx="44" cy="50" r="3.5" fill="currentColor" />
    </>
  ),
  climate: (
    <>
      <circle {...S} cx="32" cy="30" r="9" />
      <path {...S} d="M32 10v5M32 45v5M12 30h5M47 30h5M18 16l3 3M43 41l3 3M46 16l-3 3M21 41l-3 3" />
      <path {...S} d="M10 56c6-4 10-4 15 0s10 4 15 0 10-4 14 0" />
    </>
  ),
  community: (
    <>
      <circle {...S} cx="32" cy="22" r="7" />
      <circle {...S} cx="14" cy="28" r="5" />
      <circle {...S} cx="50" cy="28" r="5" />
      <path {...S} d="M20 50c0-9 5-14 12-14s12 5 12 14M6 48c0-7 4-10 9-10M58 48c0-7-4-10-9-10" />
    </>
  ),
  rights: (
    <>
      <rect {...S} x="14" y="10" width="36" height="44" rx="5" />
      <path {...S} d="m32 20 3.5 7.3 8 1.1-5.8 5.6 1.4 8L32 38l-7.1 4 1.4-8-5.800-5.600 8-1.100z" />
    </>
  ),
  vote: (
    <>
      <rect {...S} x="12" y="30" width="40" height="24" rx="4" />
      <path {...S} d="M24 36h16" />
      <path {...S} d="M22 24V10h20v14M28 17l3 3 6-6" />
    </>
  ),
  globe: (
    <>
      <circle {...S} cx="32" cy="32" r="22" />
      <path {...S} d="M10 32h44M32 10c-9 10-9 34 0 44M32 10c9 10 9 34 0 44" />
    </>
  ),
  shield: (
    <>
      <path {...S} d="M32 8 12 16v14c0 13 8 21 20 26 12-5 20-13 20-26V16z" />
      <rect {...S} x="25" y="29" width="14" height="11" rx="2" />
      <path {...S} d="M27 29v-3a5 5 0 0 1 10 0v3" />
    </>
  ),
  robot: (
    <>
      <rect {...S} x="14" y="20" width="36" height="28" rx="8" />
      <path {...S} d="M32 20v-8M28 12h8M8 32v8M56 32v8" />
      <circle cx="25" cy="33" r="3" fill="currentColor" />
      <circle cx="39" cy="33" r="3" fill="currentColor" />
      <path {...S} d="M26 41h12" />
    </>
  ),
  web: (
    <>
      <rect {...S} x="8" y="12" width="48" height="40" rx="6" />
      <path {...S} d="M8 24h48" />
      <circle cx="15" cy="18" r="1.500" fill="currentColor" />
      <circle cx="21" cy="18" r="1.500" fill="currentColor" />
      <path {...S} d="M18 34h18M18 42h28" />
    </>
  ),
  post: (
    <>
      <path {...S} d="M12 14h40a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H30l-10 9v-9h-8a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4z" />
      <path {...S} d="M32 37c-8-5-10-8-10-11a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 3-2 6-10 11z" />
    </>
  ),
  diversity: (
    <>
      <circle {...S} cx="24" cy="26" r="13" />
      <circle {...S} cx="40" cy="26" r="13" />
      <circle {...S} cx="32" cy="40" r="13" />
    </>
  ),
  dialogue: (
    <>
      <path {...S} d="M10 12h28a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H22l-8 7v-7h-4a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z" />
      <path {...S} d="M46 26h6a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4h-2v7l-8-7H30a4 4 0 0 1-4-4v-2" />
    </>
  ),
  selfcare: (
    <>
      <path {...S} d="M32 54C14 42 8 33 8 24a12 12 0 0 1 24-3 12 12 0 0 1 24 3c0 9-6 18-24 30z" />
      <path {...S} d="M32 30v14M25 37h14" />
    </>
  ),
  safe: (
    <>
      <path {...S} d="M8 30 32 10l24 20M14 26v26h36V26" />
      <path {...S} d="M32 46c-7-4-9-7-9-9.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 2.500-2 5.500-9 9.500z" />
    </>
  ),
  magnify: (
    <>
      <circle {...S} cx="27" cy="27" r="15" />
      <path {...S} d="m38 38 15 15M20 27h14M27 20v14" />
    </>
  ),
  coins: (
    <>
      <ellipse {...S} cx="26" cy="20" rx="16" ry="7" />
      <path {...S} d="M10 20v10c0 4 7 7 16 7s16-3 16-7V20" />
      <path {...S} d="M26 37c-8 0-16-3-16-7M26 44c-8 0-16-3-16-7v10c0 4 7 7 16 7 5 0 10-1 13-3M46 30c5 1 8 3 8 6v10c0 4-7 7-16 7" />
    </>
  ),
  bulb: (
    <>
      <path {...S} d="M32 8a17 17 0 0 0-10 31c3 2 4 4 4 7h12c0-3 1-5 4-7A17 17 0 0 0 32 8z" />
      <path {...S} d="M26 52h12M28 57h8" />
    </>
  ),
  scale: (
    <>
      <path {...S} d="M32 10v40M20 52h24M12 18h40" />
      <path {...S} d="m12 18-8 18a9 6 0 0 0 16 0zM52 18l-8 18a9 6 0 0 0 16 0z" />
    </>
  ),
};

export function CourseGlyph({ art, className = 'h-10 w-10' }) {
  return (
    <Svg viewBox="0 0 64 64" className={className}>
      {GLYPHS[art] ?? GLYPHS.bulb}
    </Svg>
  );
}

export function AgeArt({ kind, className = 'h-16 w-16' }) {
  const stem = { stroke: P.midnight, strokeWidth: 4, strokeLinecap: 'round', fill: 'none' };
  return (
    <Svg viewBox="0 0 64 64" className={className}>
      {kind === 'sprout' && (
        <>
          <path d="M32 56V38" {...stem} />
          <path d="M32 40c0-8 5-12 13-12 0 8-5 12-13 12z" fill={P.olive} />
        </>
      )}
      {kind === 'leaf' && (
        <>
          <path d="M32 56V30" {...stem} />
          <path d="M32 36c0-10 6-16 16-16 0 10-6 16-16 16z" fill={P.olive} />
          <path d="M32 44c0-8-5-12-13-12 0 8 5 12 13 12z" fill={P.lime} />
        </>
      )}
      {kind === 'branch' && (
        <>
          <path d="M32 58V22" {...stem} />
          <path d="M32 32c0-10 6-16 16-16 0 10-6 16-16 16z" fill={P.olive} />
          <path d="M32 42c0-9-5-14-14-14 0 9 5 14 14 14z" fill={P.lime} />
          <circle cx="32" cy="14" r="6" fill={P.berry} />
        </>
      )}
      {kind === 'tree' && (
        <>
          <path d="M32 58V34" {...stem} strokeWidth="5" />
          <circle cx="32" cy="24" r="16" fill={P.olive} />
          <circle cx="22" cy="28" r="10" fill={P.lime} />
          <circle cx="42" cy="20" r="9" fill={P.berry} opacity="0.85" />
        </>
      )}
    </Svg>
  );
}
