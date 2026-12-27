import { useEffect, useRef } from 'react';
import { AGE_GROUPS } from '../constants.js';
import { useAgeGroup } from '../hooks/useAgeGroup.jsx';
import { AgeArt } from './Illustrations.jsx';

const TINTS = ['bg-lime/60', 'bg-olive/50', 'bg-berry/10', 'bg-midnight/10'];

export function AgeOptions({ onChoose, current }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2" aria-label="Grupos de edad">
      {AGE_GROUPS.map((g, i) => (
        <li key={g.id}>
          <button
            type="button"
            onClick={() => onChoose(g.id)}
            aria-pressed={current === g.id}
            className={`card flex h-full w-full items-center gap-4 p-5 text-left transition hover:-translate-y-1 hover:shadow-lg ${current === g.id ? 'ring-4 ring-berry' : ''}`}
          >
            <span className={`grid h-20 w-20 shrink-0 place-items-center rounded-3xl ${TINTS[i]}`}>
              <AgeArt kind={g.art} className="h-14 w-14" />
            </span>
            <span>
              <span className="block font-display text-2xl font-semibold text-midnight">{g.name}</span>
              <span className="block text-sm font-bold text-berry">{g.range}</span>
              <span className="mt-1 block text-sm text-ink/80">{g.blurb}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

// Panel fijo para la primera elección (sin cuentas ni fecha de nacimiento).
export function AgePanel() {
  const { ageGroup, setAgeGroup } = useAgeGroup();
  return (
    <section aria-labelledby="age-title" className="rise">
      <h2 id="age-title" className="text-3xl font-semibold text-midnight sm:text-4xl">
        ¿Con qué grupo querés aprender?
      </h2>
      <p className="mt-2 max-w-2xl text-ink/80">
        Elegí el que más se parezca a vos. No te pedimos fecha de nacimiento ni ningún dato personal, y podés cambiarlo cuando quieras.
      </p>
      <div className="mt-6">
        <AgeOptions onChoose={setAgeGroup} current={ageGroup} />
      </div>
    </section>
  );
}

// Diálogo para cambiar de grupo en cualquier momento.
export function AgeDialog() {
  const { dialogOpen, closeAgeDialog, setAgeGroup, ageGroup } = useAgeGroup();
  const ref = useRef(null);
  useEffect(() => {
    if (!dialogOpen) return undefined;
    const prev = document.activeElement;
    ref.current?.querySelector('button')?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') closeAgeDialog();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [dialogOpen, closeAgeDialog]);
  if (!dialogOpen) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-midnight/60 p-4" onClick={closeAgeDialog}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="age-dialog-title"
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[2rem] bg-cream p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id="age-dialog-title" className="text-2xl font-semibold text-midnight">
            Cambiar grupo de edad
          </h2>
          <button type="button" onClick={closeAgeDialog} className="btn btn-ghost !px-4">
            Cerrar
          </button>
        </div>
        <AgeOptions onChoose={setAgeGroup} current={ageGroup} />
      </div>
    </div>
  );
}
