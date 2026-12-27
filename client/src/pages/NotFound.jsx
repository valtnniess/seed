import { Link } from 'react-router-dom';
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-5xl font-bold text-midnight">Esta semilla no brotó</h1>
      <p className="mt-3 text-lg text-ink/80">La página que buscás no existe o cambió de lugar.</p>
      <Link to="/" className="btn btn-primary mt-6">
        Volver al inicio
      </Link>
    </div>
  );
}
