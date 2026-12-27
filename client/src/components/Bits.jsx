import { Link } from 'react-router-dom';
import { ApiError } from '../services/api.js';

export function Loading({ label = 'Cargando…' }) {
  return (
    <p role="status" className="mx-auto max-w-6xl px-4 py-16 text-center text-lg font-semibold text-midnight/70">
      {label}
    </p>
  );
}

export function ErrorBox({ error, onRetry }) {
  const notFound = error instanceof ApiError && error.status === 404;
  return (
    <div role="alert" className="mx-auto my-16 max-w-xl rounded-3xl bg-berry/10 p-6 text-center">
      <p className="font-display text-2xl font-semibold text-berry">{notFound ? 'No encontramos lo que buscabas' : 'Algo no salió bien'}</p>
      <p className="mt-2 text-ink/80">{error?.message}</p>
      <div className="mt-4 flex justify-center gap-3">
        {!notFound && onRetry && (
          <button type="button" onClick={onRetry} className="btn btn-primary">
            Reintentar
          </button>
        )}
        <Link to="/aprender" className="btn btn-ghost">
          Ir a aprender
        </Link>
      </div>
    </div>
  );
}

export function ProgressNote() {
  return (
    <p className="mx-auto mt-8 max-w-2xl rounded-2xl bg-white/70 px-4 py-3 text-center text-sm text-ink/80 ring-1 ring-midnight/10">
      Tu progreso queda asociado a este navegador y no se sincroniza entre dispositivos.{' '}
      <Link to="/privacidad" className="font-bold text-berry underline underline-offset-4">
        Cómo eliminarlo
      </Link>
      .
    </p>
  );
}
