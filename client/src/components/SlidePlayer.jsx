import { useEffect, useRef } from 'react';
import { CourseGlyph } from './Illustrations.jsx';
import ActivityPanel from './ActivityPanel.jsx';
import SlideVisual from './SlideVisual.jsx';

const TYPE_LABEL = {
  intro: 'Introducción',
  concept: 'Concepto fundamental',
  content: 'Contenido',
  situation: 'Situación real',
  activity: 'Reto en casa',
  resource: 'Recurso complementario',
};
const RES_LABEL = { video: 'Video', article: 'Lectura', activity: 'Actividad', tool: 'Herramienta', book: 'Libro' };

function Body({ content }) {
  return (
    <div className="space-y-4 text-lg leading-relaxed">
      {content.paragraphs.map((p) => (
        <p key={p}>{p}</p>
      ))}
    </div>
  );
}

export default function SlidePlayer({ slides, index, activities, resources, color, art, busy, error, onPrev, onNext, onJump, isLast, completedCount }) {
  const slide = slides[index];
  const headingRef = useRef(null);
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [index]);
  const here = activities.filter((a) => a.position === slide.position);
  const total = slides.length;
  const pct = Math.round(((index + 1) / total) * 100);
  const { content } = slide;
  const v = content.visual;
  const layout = v?.layout ?? 'right';
  const sideBySide = v && (layout === 'right' || layout === 'left');

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm font-bold text-midnight">
          <span>
            Diapositiva {index + 1} de {total}
          </span>
          <span>{pct}%</span>
        </div>
        <div
          className="mt-2 h-3 overflow-hidden rounded-full bg-midnight/10"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={index + 1}
          aria-label="Progreso del curso"
        >
          <div className="h-full rounded-full bg-berry transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <ol className="mt-3 flex flex-wrap justify-center gap-2" aria-label="Ir a una diapositiva">
          {slides.map((s, i) => {
            const reachable = i <= completedCount;
            return (
              <li key={s.position}>
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => onJump(i)}
                  aria-current={i === index ? 'step' : undefined}
                  aria-label={`Diapositiva ${i + 1}${i < completedCount ? ' (completada)' : ''}`}
                  className={`h-9 w-9 rounded-full text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    i === index ? 'bg-berry text-cream' : i < completedCount ? 'bg-olive text-midnight' : 'bg-white text-midnight ring-1 ring-midnight/20'
                  }`}
                >
                  {i + 1}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <article className="card rise p-6 sm:p-9" key={slide.position} aria-live="polite">
        <div className="flex items-center gap-3">
          <span className="grid h-14 w-14 place-items-center rounded-2xl text-midnight" style={{ background: color }}>
            <CourseGlyph art={art} className="h-9 w-9" />
          </span>
          <p className="text-xs font-bold uppercase tracking-widest text-berry">{TYPE_LABEL[slide.type]}</p>
        </div>
        <h2 ref={headingRef} tabIndex={-1} className="mt-4 text-3xl font-semibold leading-tight text-midnight outline-none sm:text-4xl">
          {slide.title}
        </h2>

        {sideBySide ? (
          <div className="mt-5 grid items-start gap-6 md:grid-cols-5">
            <div className={`md:col-span-3 ${layout === 'left' ? 'md:order-2' : ''}`}>
              <Body content={content} />
            </div>
            <SlideVisual visual={v} className={`md:col-span-2 ${layout === 'left' ? 'md:order-1' : ''}`} />
          </div>
        ) : (
          <>
            {v && <SlideVisual visual={v} className="mt-5" />}
            <div className="mt-5">
              <Body content={content} />
            </div>
          </>
        )}

        {content.example && (
          <aside className="mt-5 rounded-2xl border-l-8 border-olive bg-cream px-5 py-4" aria-label="Ejemplo">
            <p className="text-xs font-bold uppercase tracking-widest text-berry">Ejemplo cotidiano</p>
            <p className="mt-1 text-lg leading-relaxed">{content.example}</p>
          </aside>
        )}
        {content.question && (
          <p className="mt-5 rounded-2xl bg-lime/60 px-4 py-3 font-semibold text-midnight">
            <span aria-hidden="true">💭 </span>
            {content.question}
          </p>
        )}

        {here.map((a) => (
          <ActivityPanel key={a.id} activity={a} />
        ))}

        {slide.type === 'resource' && (
          <ul className="mt-6 space-y-3">
            {resources.map((r) => (
              <li key={r.id} className="rounded-2xl bg-cream p-4 ring-1 ring-midnight/10">
                <p className="text-xs font-bold uppercase tracking-widest text-berry">{RES_LABEL[r.type]}</p>
                <p className="mt-1 font-display text-lg font-semibold text-midnight">{r.title}</p>
                <p className="mt-1 text-ink/85">{r.description}</p>
                {r.url && r.verified ? (
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-bold text-berry underline underline-offset-4">
                    Abrir recurso (se abre en otra pestaña)
                  </a>
                ) : (
                  <p className="mt-2 text-sm font-semibold text-ink/60">Enlace pendiente de revisión por el equipo de SEED.</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </article>

      {error && (
        <p role="alert" className="mt-4 rounded-2xl bg-berry/10 px-4 py-3 font-semibold text-berry">
          {error}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        <button type="button" onClick={onPrev} disabled={index === 0 || busy} className="btn btn-ghost">
          ← Anterior
        </button>
        <button type="button" onClick={onNext} disabled={busy} className="btn btn-primary">
          {busy ? 'Guardando…' : isLast ? 'Terminar curso' : 'Siguiente →'}
        </button>
      </div>
    </div>
  );
}
