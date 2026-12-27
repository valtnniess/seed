import { useState } from 'react';
import { api } from '../services/api.js';
import SlideVisual from './SlideVisual.jsx';

const LABELS = {
  multiple_choice: 'Selección múltiple',
  scenario: 'Situación',
  classification: 'Clasificación',
  decision: 'Decisión cotidiana',
  challenge: 'Reto en casa',
  observation: 'Observación',
  reflection: 'Reflexión',
};

// Reto en casa: actividad concreta con materiales, pasos (cada uno puede tener su espacio de imagen) y reflexión.
function RetoCard({ activity }) {
  const o = activity.options;
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function done() {
    setBusy(true);
    setError('');
    try {
      setResult(await api.completeActivity(activity.id));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section aria-labelledby={`reto-${activity.id}`} className="mt-6 rounded-3xl bg-lime/50 p-5 ring-1 ring-olive sm:p-7">
      <p className="text-xs font-bold uppercase tracking-widest text-berry">Reto en casa{o.time ? ` · ${o.time}` : ''}</p>
      <h3 id={`reto-${activity.id}`} className="mt-1 font-display text-2xl font-semibold text-midnight">{o.title}</h3>
      {o.adult && <p className="mt-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-berry">Hacelo con una persona adulta cerca, sobre todo si usás tijeras u otras herramientas.</p>}

      <h4 className="mt-5 font-display text-lg font-semibold text-midnight">Materiales</h4>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        {o.materials.map((m) => (
          <li key={m}>{m}</li>
        ))}
      </ul>

      <h4 className="mt-5 font-display text-lg font-semibold text-midnight">Paso a paso</h4>
      <ol className="mt-2 space-y-4">
        {o.steps.map((st, i) => (
          <li key={st.text} className="grid gap-3 rounded-2xl bg-white p-4 sm:grid-cols-[auto_1fr]">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-berry font-bold text-cream" aria-hidden="true">{i + 1}</span>
            <div>
              <p className="text-lg leading-relaxed"><span className="sr-only">Paso {i + 1}: </span>{st.text}</p>
              {st.visual && <SlideVisual visual={st.visual} compact className="mt-3" />}
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-5 rounded-2xl bg-white p-4">
        <p className="text-xs font-bold uppercase tracking-widest text-berry">Para pensar</p>
        <p className="mt-1 text-lg font-semibold text-midnight">{o.reflection}</p>
      </div>

      {!result && (
        <button type="button" disabled={busy} className="btn btn-primary mt-4" onClick={done}>
          {busy ? 'Un momento…' : 'Ya lo hice o lo pensé'}
        </button>
      )}
      {error && <p role="alert" className="mt-3 font-semibold text-berry">{error}</p>}
      {result && <p role="status" className="mt-4 rounded-2xl bg-white p-4 text-ink">{result.feedback}</p>}
    </section>
  );
}

// Actividad breve. Las evaluables se validan en el servidor; las demás ofrecen un cierre sin calificar.
export default function ActivityPanel({ activity }) {
  if (activity.type === 'challenge' && activity.options?.steps) return <RetoCard activity={activity} />;
  return <SimpleActivity activity={activity} />;
}

function SimpleActivity({ activity }) {
  const [choice, setChoice] = useState(null);
  const [assign, setAssign] = useState(() => (activity.type === 'classification' ? Array(activity.options.items.length).fill(null) : []));
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const evaluable = activity.evaluable;
  const ready = activity.type === 'classification' ? assign.every((v) => v !== null) : choice !== null;

  async function submit(answer) {
    setBusy(true);
    setError('');
    try {
      setResult(await api.completeActivity(activity.id, answer));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const retry = () => {
    setResult(null);
    setChoice(null);
    if (activity.type === 'classification') setAssign(Array(assign.length).fill(null));
  };

  return (
    <section aria-labelledby={`act-${activity.id}`} className="mt-6 rounded-3xl bg-lime/50 p-5 ring-1 ring-olive">
      <p className="text-xs font-bold uppercase tracking-widest text-berry">{LABELS[activity.type]}</p>
      <h3 id={`act-${activity.id}`} className="mt-1 font-display text-xl font-semibold text-midnight">
        {activity.question}
      </h3>

      {evaluable && !result && activity.type !== 'classification' && (
        <fieldset className="mt-4 space-y-2">
          <legend className="sr-only">Elegí una opción</legend>
          {activity.options.map((o, i) => (
            <label
              key={o}
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-2 transition ${choice === i ? 'ring-berry' : 'ring-transparent hover:ring-olive'}`}
            >
              <input
                type="radio"
                name={`a-${activity.id}`}
                className="h-5 w-5 accent-[#922D50]"
                checked={choice === i}
                onChange={() => setChoice(i)}
              />
              <span>{o}</span>
            </label>
          ))}
        </fieldset>
      )}

      {evaluable && !result && activity.type === 'classification' && (
        <ul className="mt-4 space-y-3">
          {activity.options.items.map((item, i) => (
            <li key={item} className="rounded-2xl bg-white p-3">
              <p className="font-semibold text-midnight">{item}</p>
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={`Categoría para: ${item}`}>
                {activity.options.categories.map((cat, c) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={assign[i] === c}
                    onClick={() => setAssign((a) => a.map((v, j) => (j === i ? c : v)))}
                    className={`min-h-10 rounded-full px-4 text-sm font-bold ring-2 transition ${assign[i] === c ? 'bg-berry text-cream ring-berry' : 'bg-cream text-midnight ring-olive hover:ring-berry'}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}

      {evaluable && !result && (
        <button
          type="button"
          disabled={!ready || busy}
          className="btn btn-primary mt-4"
          onClick={() => submit(activity.type === 'classification' ? assign : choice)}
        >
          {busy ? 'Revisando…' : 'Comprobar'}
        </button>
      )}

      {!evaluable && !result && (
        <button type="button" disabled={busy} className="btn btn-primary mt-4" onClick={() => submit()}>
          {busy ? 'Un momento…' : 'Lo hice o lo pensé'}
        </button>
      )}

      {error && (
        <p role="alert" className="mt-3 font-semibold text-berry">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-4 rounded-2xl bg-white p-4" role="status">
          {result.evaluable && (
            <p className={`font-display text-lg font-bold ${result.correct ? 'text-midnight' : 'text-berry'}`}>
              {result.correct ? '¡Muy bien!' : 'Casi, pensémoslo juntos'}
            </p>
          )}
          <p className="mt-1 text-ink">{result.feedback}</p>
          {result.evaluable && !result.correct && (
            <button type="button" onClick={retry} className="btn btn-ghost mt-3 !min-h-10 text-sm">
              Intentar de nuevo
            </button>
          )}
        </div>
      )}
    </section>
  );
}
