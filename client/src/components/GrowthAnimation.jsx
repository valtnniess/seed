import { Link } from 'react-router-dom';

const C = { olive: '#B8C480', lime: '#D4E79E', berry: '#922D50', crimson: '#501537', midnight: '#3C1B43' };

// Una semilla cae como una gota sobre un cerebro, germina, echa raíces, crece y florece.
export default function GrowthAnimation({ categorySlug, categoryName, onReplay }) {
  return (
    <section
      className="on-dark mx-auto flex max-w-xl flex-col items-center rounded-[2rem] bg-midnight px-5 py-8 text-center text-cream"
      aria-labelledby="grow-title"
    >
      <svg
        viewBox="0 0 400 420"
        className="w-full max-w-sm"
        role="img"
        aria-label="Una semilla cae sobre un cerebro, echa raíces y florece"
      >
        <defs>
          <radialGradient id="glow" cx="50%" cy="55%" r="60%">
            <stop offset="0%" stopColor={C.lime} stopOpacity="0.35" />
            <stop offset="100%" stopColor={C.midnight} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="420" fill="url(#glow)" />

        {/* Cerebro */}
        <g className="grow-brain">
          <path
            d="M200 352c-52 6-96-20-96-62 0-18 8-30 20-38-6-30 18-56 48-52 12-14 38-14 50 0 30-4 54 22 48 52 12 8 20 20 20 38 0 42-44 68-90 62z"
            fill={C.berry}
          />
          <path
            d="M200 232v118M150 262c14 4 24 14 26 28M250 262c-14 4-24 14-26 28M132 300c16-2 30 4 38 16M268 300c-16-2-30 4-38 16M166 232c0 16-8 26-20 30M234 232c0 16 8 26 20 30"
            stroke={C.crimson}
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
            opacity="0.8"
          />
        </g>

        {/* Raíces */}
        <g stroke={C.lime} strokeWidth="5" strokeLinecap="round" fill="none">
          <path className="grow-root" d="M200 250c-4 24-18 36-30 52" />
          <path className="grow-root r2" d="M200 250c2 28 14 40 24 60" />
          <path className="grow-root r3" d="M200 250c-20 14-44 14-62 26" />
        </g>

        {/* Tallo, hojas y flor */}
        <path className="grow-stem" d="M200 242V132" stroke={C.olive} strokeWidth="8" strokeLinecap="round" />
        <path className="grow-leaf" d="M200 190c-4-30-30-44-60-38 3 32 28 46 60 38z" fill={C.olive} />
        <path className="grow-leaf l2" d="M200 168c4-26 28-38 54-32-2 28-26 40-54 32z" fill={C.lime} />
        <g className="grow-bloom" transform="translate(200 120)">
          {[0, 60, 120, 180, 240, 300].map((r) => (
            <ellipse key={r} cx="0" cy="-17" rx="10" ry="18" fill={r % 120 ? C.berry : '#c0426e'} transform={`rotate(${r})`} />
          ))}
          <circle r="9" fill={C.lime} />
        </g>

        {/* Semilla (gota) */}
        <g transform="translate(200 56)">
          <path className="grow-seed" d="M0-18c10 12 14 20 14 28a14 14 0 0 1-28 0c0-8 4-16 14-28z" fill={C.lime} />
        </g>
      </svg>

      <h2 id="grow-title" className="grow-msg mt-2 text-3xl font-semibold text-lime">
        ¡Una nueva semillita ha sido sembrada!
      </h2>
      <p className="grow-msg mt-2 max-w-sm text-cream/85">Lo que aprendiste hoy puede crecer en tus decisiones de cada día.</p>

      <div className="grow-actions mt-6 flex flex-wrap items-center justify-center gap-3">
        {categorySlug && (
          <Link to={`/categoria/${categorySlug}`} className="btn btn-light">
            Volver a {categoryName ?? 'la categoría'}
          </Link>
        )}
        <Link to="/aprender" className="btn btn-ghost !border-cream/40 !text-cream hover:!bg-cream/10">
          Explorar otro curso
        </Link>
        <Link to="/" className="btn btn-ghost !border-cream/40 !text-cream hover:!bg-cream/10">
          Ir al inicio
        </Link>
      </div>
      {onReplay && (
        <button type="button" onClick={onReplay} className="grow-actions mt-4 text-sm font-semibold text-lime underline underline-offset-4">
          Ver la animación otra vez
        </button>
      )}
    </section>
  );
}
