import { Link } from 'react-router-dom';
import { AGE_GROUPS } from '../constants.js';
import { useAgeGroup } from '../hooks/useAgeGroup.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { useSessionId } from '../hooks/useSession.js';
import { api } from '../services/api.js';
import { AgePanel } from '../components/AgeSelector.jsx';
import { CategoryCard, CourseCard } from '../components/Cards.jsx';
import FactCard from '../components/FactCard.jsx';
import { ErrorBox, Loading, ProgressNote } from '../components/Bits.jsx';

export default function Platform() {
  const { ageGroup, openAgeDialog } = useAgeGroup();
  const sessionId = useSessionId();
  const group = AGE_GROUPS.find((g) => g.id === ageGroup);
  const { data, loading, error, reload } = useAsync(
    async (signal) => {
      const [categories, courses, progress] = await Promise.all([
        api.categories(signal),
        api.courses({ ageGroup }, signal),
        api.progress(sessionId, signal),
      ]);
      return { categories, courses, progress };
    },
    [ageGroup, sessionId],
  );

  if (!ageGroup)
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <AgePanel />
      </div>
    );
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const byCourse = new Map(data.progress.map((p) => [p.courseId, p]));
  const inProgress = data.courses.filter(
    (c) => byCourse.has(c.id) && !byCourse.get(c.id).completed && byCourse.get(c.id).completedSlides.length > 0,
  );
  const done = data.courses.filter((c) => byCourse.get(c.id)?.completed).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-bold text-berry">
            Aprendiendo como {group.name} · {group.range}
          </p>
          <h1 className="text-4xl font-bold text-midnight sm:text-5xl">¿Qué querés aprender hoy?</h1>
          <p className="mt-2 text-ink/80">
            Ya sembraste {done} de {data.courses.length} semillitas.
          </p>
        </div>
        <button type="button" onClick={openAgeDialog} className="btn btn-ghost">
          Cambiar grupo de edad
        </button>
      </div>

      <div className="mt-8">
        <FactCard />
      </div>

      {inProgress.length > 0 && (
        <section aria-labelledby="seguir" className="mt-10">
          <h2 id="seguir" className="text-3xl font-semibold text-midnight">
            Seguí donde quedaste
          </h2>
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            {inProgress.map((c) => (
              <CourseCard key={c.id} course={c} progress={byCourse.get(c.id)} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="cats" className="mt-12">
        <h2 id="cats" className="text-3xl font-semibold text-midnight">
          Categorías
        </h2>
        <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.categories.map((c) => (
            <CategoryCard key={c.id} category={c} />
          ))}
        </div>
      </section>
      <ProgressNote />
      <p className="mt-6 text-center">
        <Link to="/" className="font-bold text-berry underline underline-offset-4">
          Volver a la presentación
        </Link>
      </p>
    </div>
  );
}
