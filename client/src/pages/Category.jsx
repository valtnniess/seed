import { Link, useParams } from 'react-router-dom';
import { useAgeGroup } from '../hooks/useAgeGroup.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { useSessionId } from '../hooks/useSession.js';
import { api } from '../services/api.js';
import { AgePanel } from '../components/AgeSelector.jsx';
import { CourseCard } from '../components/Cards.jsx';
import { CategoryArt } from '../components/Illustrations.jsx';
import { ErrorBox, Loading, ProgressNote } from '../components/Bits.jsx';

export default function Category() {
  const { slug } = useParams();
  const { ageGroup } = useAgeGroup();
  const sessionId = useSessionId();
  const { data, loading, error, reload } = useAsync(
    async (signal) => {
      const [category, courses, progress] = await Promise.all([
        api.category(slug, signal),
        api.courses({ category: slug, ageGroup }, signal),
        api.progress(sessionId, signal),
      ]);
      return { category, courses, progress };
    },
    [slug, ageGroup, sessionId],
  );

  if (!ageGroup)
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <AgePanel />
      </div>
    );
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const { category, courses, progress } = data;
  const byCourse = new Map(progress.map((p) => [p.courseId, p]));
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <nav aria-label="Migas de pan" className="text-sm font-semibold">
        <Link to="/aprender" className="text-berry underline underline-offset-4">
          Aprender
        </Link>{' '}
        / {category.name}
      </nav>
      <div className="mt-4 overflow-hidden rounded-[2rem] bg-white shadow-sm ring-1 ring-midnight/5 md:grid md:grid-cols-[1fr_1.2fr]">
        <CategoryArt icon={category.icon} className="h-48 w-full object-cover md:h-full" />
        <div className="p-7">
          <h1 className="text-4xl font-bold text-midnight">{category.name}</h1>
          <p className="mt-3 text-lg text-ink/85">{category.description}</p>
        </div>
      </div>
      <h2 className="mt-10 text-3xl font-semibold text-midnight">Cursos</h2>
      <div className="mt-4 grid gap-5 md:grid-cols-2">
        {courses.map((c) => (
          <CourseCard key={c.id} course={c} progress={byCourse.get(c.id)} />
        ))}
      </div>
      <ProgressNote />
    </div>
  );
}
