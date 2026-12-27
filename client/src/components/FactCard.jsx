import { useAsync } from '../hooks/useAsync.js';
import { api } from '../services/api.js';

export default function FactCard() {
  const { data, loading, error, reload } = useAsync((signal) => api.randomFact(signal), []);
  return (
    <aside aria-labelledby="fact-title" className="relative overflow-hidden rounded-[1.75rem] bg-lime p-6">
      <div aria-hidden="true" className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-olive/60" />
      <h2 id="fact-title" className="relative font-display text-2xl font-bold text-midnight">
        ¿Sabías que...?
      </h2>
      <p className="relative mt-2 min-h-14 text-lg text-ink" aria-live="polite">
        {loading ? 'Buscando una curiosidad…' : error ? 'Hoy no pudimos traer una curiosidad. Intentá de nuevo.' : data?.text}
      </p>
      <button type="button" onClick={reload} className="btn btn-primary relative mt-3 !min-h-10 !px-5 text-sm">
        Otra curiosidad
      </button>
    </aside>
  );
}
