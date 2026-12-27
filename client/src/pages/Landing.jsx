import { Link } from 'react-router-dom';
import { HeroIllustration } from '../components/Illustrations.jsx';
import { CategoryCard } from '../components/Cards.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { api } from '../services/api.js';

const STEPS = [
  ['1', 'Elegí un tema', 'Escogé entre cinco categorías y veinte cursos pensados para la vida diaria.'],
  ['2', 'Aprendé', 'Recorré nueve diapositivas breves, con ejemplos y preguntas, en menos de 20 minutos.'],
  ['3', 'Ponelo en práctica', 'Cada curso termina con una actividad sencilla para llevar lo aprendido a tu día.'],
];

export default function Landing() {
  const { data: categories } = useAsync((s) => api.categories(s), []);
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-b from-lime/50 to-cream">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-2 md:py-20">
          <div className="rise">
            <p className="inline-block rounded-full bg-midnight px-4 py-1 text-sm font-bold tracking-widest text-lime">
              PLATAFORMA EDUCATIVA
            </p>
            <h1 className="mt-4 text-6xl font-bold text-midnight sm:text-7xl">SEED</h1>
            <p className="mt-3 font-display text-2xl italic text-berry sm:text-3xl">
              Cada conocimiento es una semilla. Cada semilla puede cambiar algo.
            </p>
            <p className="mt-5 max-w-lg text-lg text-ink/85">
              Cursos cortos, interactivos y gratuitos sobre lo que sirve en la vida cotidiana, en la comunidad y en el mundo. Sin cuentas,
              sin anuncios y para todas las edades.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/aprender" className="btn btn-primary text-lg">
                Comenzar a aprender
              </Link>
              <a href="#que-es" className="btn btn-ghost">
                Conocer más
              </a>
            </div>
          </div>
          <HeroIllustration className="mx-auto w-full max-w-md md:max-w-none" />
        </div>
      </section>

      <section id="que-es" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="md:col-span-1">
            <h2 className="text-4xl font-semibold text-midnight">¿Qué es SEED?</h2>
            <p className="mt-3 text-ink/85">
              SEED es una plataforma de aprendizaje breve, accesible e interactiva. Reúne conocimientos útiles (ambiente, ciudadanía,
              tecnología, convivencia y pensamiento crítico) explicados de cuatro maneras distintas, según tu edad.
            </p>
            <p className="mt-3 text-ink/85">Nació pensando en Puriscal, Costa Rica, con la idea de poder crecer a otros lugares.</p>
          </div>
          <article className="card p-7">
            <h2 className="text-3xl font-semibold text-berry">Nuestra misión</h2>
            <p className="mt-3 text-lg">Acercar conocimientos útiles mediante experiencias accesibles e interactivas.</p>
          </article>
          <article className="card bg-midnight p-7 text-midnight">
            <h2 className="text-3xl font-semibold text-lime">Nuestra visión</h2>
            <p className="mt-3 text-lg">Una comunidad donde aprender sea una oportunidad cercana e inclusiva.</p>
          </article>
        </div>
      </section>

      <section aria-labelledby="como" className="bg-olive/30 py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 id="como" className="text-4xl font-semibold text-midnight">
            ¿Cómo funciona?
          </h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {STEPS.map(([n, t, d]) => (
              <li key={n} className="card p-6">
                <span
                  className="grid h-12 w-12 place-items-center rounded-full bg-berry font-display text-2xl font-bold text-cream"
                  aria-hidden="true"
                >
                  {n}
                </span>
                <h3 className="mt-4 text-2xl font-semibold text-midnight">{t}</h3>
                <p className="mt-2 text-ink/85">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="temas" className="mx-auto max-w-6xl px-4 py-14">
        <h2 id="temas" className="text-4xl font-semibold text-midnight">
          Cinco categorías para crecer
        </h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories?.map((c) => (
            <CategoryCard key={c.id} category={c} />
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link to="/aprender" className="btn btn-primary text-lg">
            Comenzar a aprender
          </Link>
        </div>
      </section>
    </>
  );
}
