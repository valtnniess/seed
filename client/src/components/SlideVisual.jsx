import { useEffect, useState } from 'react';

const KIND = {
  photo: { tag: 'FOTOGRAFÍA', hint: 'Fotografía real' },
  illustration: { tag: 'ILUSTRACIÓN', hint: 'Ilustración' },
  diagram: { tag: 'DIAGRAMA', hint: 'Diagrama o infografía' },
  sequence: { tag: 'SECUENCIA', hint: 'Secuencia visual' },
  icons: { tag: 'ICONOGRAFÍA', hint: 'Iconos' },
};
// Formatos que se prueban, en orden, al buscar la imagen de cada espacio.
const EXTENSIONS = ['jpg', 'png', 'webp', 'jpeg', 'svg', 'JPG', 'PNG'];

function KindIcon({ kind }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round' };
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true" focusable="false">
      {kind === 'photo' && (
        <>
          <rect {...p} x="6" y="12" width="36" height="26" rx="5" />
          <circle {...p} cx="24" cy="25" r="7" />
          <path {...p} d="M17 12l2-4h10l2 4" />
        </>
      )}
      {kind === 'illustration' && (
        <>
          <path {...p} d="M8 38 30 10l8 8L16 40z" />
          <path {...p} d="m26 14 8 8M8 38l-2 4 5-1" />
        </>
      )}
      {kind === 'diagram' && (
        <>
          <rect {...p} x="6" y="8" width="14" height="10" rx="3" />
          <rect {...p} x="28" y="8" width="14" height="10" rx="3" />
          <rect {...p} x="17" y="30" width="14" height="10" rx="3" />
          <path {...p} d="M13 18v5h22v-5M24 23v7" />
        </>
      )}
      {kind === 'sequence' && (
        <>
          <rect {...p} x="4" y="14" width="10" height="20" rx="3" />
          <rect {...p} x="19" y="14" width="10" height="20" rx="3" />
          <rect {...p} x="34" y="14" width="10" height="20" rx="3" />
        </>
      )}
      {kind === 'icons' && (
        <>
          <circle {...p} cx="14" cy="14" r="6" />
          <rect {...p} x="28" y="8" width="12" height="12" rx="3" />
          <path {...p} d="M14 28v10M9 33h10M28 38l6-10 6 10z" />
        </>
      )}
    </svg>
  );
}

/**
 * Espacio reservado para una imagen. Muestra qué imagen colocar y con qué nombre guardarla.
 * Busca primero el archivo propio de la edad (visual.fileAge) y luego el compartido entre edades (visual.file),
 * en client/public/images/<archivo>.<jpg|png|webp|jpeg|svg>. Si la imagen es opcional y no existe, no muestra nada.
 */
export default function SlideVisual({ visual, compact = false, className = '' }) {
  const [src, setSrc] = useState(null);
  const [checked, setChecked] = useState(false);
  const meta = KIND[visual.kind] ?? KIND.illustration;
  const label = `[${meta.tag}: ${visual.label}]`;

  useEffect(() => {
    setSrc(null);
    setChecked(false);
    const bases = [visual.fileAge, visual.file].filter(Boolean);
    if (bases.length === 0) {
      setChecked(true);
      return undefined;
    }
    const urls = bases.flatMap((base) => EXTENSIONS.map((ext) => `/images/${base}.${ext}`));
    let cancelled = false;
    let i = 0;
    const tryNext = () => {
      if (cancelled) return;
      if (i >= urls.length) {
        setChecked(true);
        return;
      }
      const url = urls[i++];
      const probe = new Image();
      probe.onload = () => {
        if (!cancelled) {
          setSrc(url);
          setChecked(true);
        }
      };
      probe.onerror = tryNext;
      probe.src = url;
    };
    tryNext();
    return () => {
      cancelled = true;
    };
  }, [visual.file, visual.fileAge]);

  if (!src && visual.optional) return checked ? null : <figure className={`m-0 ${className}`} aria-hidden="true" />;

  return (
    <figure className={`m-0 ${className}`}>
      <div className={`relative overflow-hidden rounded-3xl ${src ? '' : 'border-2 border-dashed border-midnight/30 bg-lime/30'}`}>
        {src ? (
          <img src={src} alt={visual.label} decoding="async" className="block h-auto w-full object-cover" />
        ) : (
          <div
            className={`flex flex-col items-center justify-center gap-2 px-4 text-center text-midnight ${compact ? 'min-h-32 py-4' : 'min-h-48 py-6 md:min-h-56'}`}
            data-placeholder
          >
            <KindIcon kind={visual.kind} />
            <p className="text-sm font-bold leading-snug">{label}</p>
            {visual.file && <p className="break-all text-xs text-midnight/70">Guardar como: /images/{visual.file}.jpg (o .png, .webp)</p>}
          </div>
        )}
      </div>
    </figure>
  );
}
