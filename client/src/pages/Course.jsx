import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAgeGroup } from '../hooks/useAgeGroup.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { useSessionId } from '../hooks/useSession.js';
import { api } from '../services/api.js';
import { AgePanel } from '../components/AgeSelector.jsx';
import SlidePlayer from '../components/SlidePlayer.jsx';
import GrowthAnimation from '../components/GrowthAnimation.jsx';
import { ErrorBox, Loading, ProgressNote } from '../components/Bits.jsx';

const contiguous = (arr) => {
  let n = 0;
  while (arr.includes(n + 1)) n += 1;
  return n;
};

export default function Course() {
  const { slug } = useParams();
  const { ageGroup, openAgeDialog } = useAgeGroup();
  const sessionId = useSessionId();
  const initFor = useRef(null);
  const [index, setIndex] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [wasDone, setWasDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  const {
    data,
    loading,
    error: loadError,
    reload,
  } = useAsync(
    async (signal) => {
      if (!ageGroup) return null;
      const course = await api.course(slug, ageGroup, signal);
      const [activities, progress] = await Promise.all([api.activities(course.id, ageGroup, signal), api.progress(sessionId, signal)]);
      return { course, activities, progress: progress.find((p) => p.courseId === course.id) ?? null };
    },
    [slug, ageGroup, sessionId],
  );

  // Al cargar el curso por primera vez se retoma donde quedó la persona.
  useEffect(() => {
    if (!data || initFor.current === slug) return;
    initFor.current = slug;
    const n = contiguous(data.progress?.completedSlides ?? []);
    setCompletedCount(n);
    setWasDone(Boolean(data.progress?.completed));
    setIndex(data.progress?.completed ? 0 : Math.min(n, data.course.slides.length - 1));
    setFinished(false);
  }, [data, slug]);

  if (!ageGroup)
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <AgePanel />
      </div>
    );
  if (loading && !data) return <Loading label="Preparando tu curso…" />;
  if (loadError) return <ErrorBox error={loadError} onRetry={reload} />;
  if (!data) return <Loading />;

  const { course, activities } = data;
  const { slides, resources, category } = course;
  const isLast = index === slides.length - 1;
  const color = category.color;
  const art = slides[0]?.content?.art;

  async function next() {
    setBusy(true);
    setError('');
    try {
      const p = await api.markSlide(sessionId, course.id, slides[index].position);
      setCompletedCount(contiguous(p.completedSlides));
      if (isLast) {
        await api.completeCourse(sessionId, course.id);
        setWasDone(true);
        setFinished(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else setIndex((i) => i + 1);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    setBusy(true);
    setError('');
    try {
      await api.resetCourse(sessionId, course.id);
      setCompletedCount(0);
      setIndex(0);
      setFinished(false);
      setWasDone(false);
      setConfirmReset(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav aria-label="Migas de pan" className="mb-4 flex flex-wrap items-center gap-x-2 text-sm font-semibold">
        <Link to="/aprender" className="text-berry underline underline-offset-4">
          Aprender
        </Link>
        /
        <Link to={`/categoria/${category.slug}`} className="text-berry underline underline-offset-4">
          {category.name}
        </Link>
        /<span>{course.title}</span>
      </nav>

      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-midnight sm:text-4xl">{course.title}</h1>
          <p className="mt-1 text-ink/80">{course.summary}</p>
        </div>
        <button type="button" onClick={openAgeDialog} className="btn btn-ghost !min-h-10 text-sm">
          Cambiar grupo de edad
        </button>
      </header>

      {wasDone && !finished && (
        <p role="status" className="mb-4 rounded-2xl bg-lime px-4 py-3 text-center font-bold text-midnight">
          Ya terminaste este curso. Podés repasarlo cuando quieras.
        </p>
      )}

      {finished ? (
        <GrowthAnimation
          key={replayKey}
          categorySlug={category.slug}
          categoryName={category.name}
          onReplay={() => setReplayKey((k) => k + 1)}
        />
      ) : (
        <SlidePlayer
          slides={slides}
          index={index}
          activities={activities}
          resources={resources}
          color={color}
          art={art}
          busy={busy}
          error={error}
          isLast={isLast}
          completedCount={completedCount}
          onPrev={() => {
            setError('');
            setIndex((i) => Math.max(0, i - 1));
          }}
          onNext={next}
          onJump={(i) => {
            setError('');
            setIndex(i);
          }}
        />
      )}

      <div className="mx-auto mt-8 flex max-w-3xl flex-wrap items-center justify-between gap-3 text-sm">
        <Link to={`/categoria/${category.slug}`} className="font-bold text-berry underline underline-offset-4">
          ← Volver a {category.name}
        </Link>
        {completedCount > 0 && !confirmReset && (
          <button type="button" onClick={() => setConfirmReset(true)} className="font-bold text-midnight underline underline-offset-4">
            Reiniciar este curso
          </button>
        )}
        {confirmReset && (
          <span className="flex items-center gap-2" role="alertdialog" aria-label="Confirmar reinicio">
            <span className="font-bold text-berry">¿Empezar de cero?</span>
            <button type="button" className="btn btn-primary !min-h-9 !px-4 text-sm" onClick={reset} disabled={busy}>
              Sí, reiniciar
            </button>
            <button type="button" className="btn btn-ghost !min-h-9 !px-4 text-sm" onClick={() => setConfirmReset(false)}>
              Cancelar
            </button>
          </span>
        )}
      </div>
      <ProgressNote />
    </div>
  );
}
