import { Link } from 'react-router-dom';
import { CategoryArt, CourseGlyph } from './Illustrations.jsx';

const DARK = new Set(['#922D50', '#3C1B43', '#501537']);

export function CategoryCard({ category }) {
  const dark = DARK.has(category.color);
  return (
    <Link to={`/categoria/${category.slug}`} className="card group block overflow-hidden transition hover:-translate-y-1 hover:shadow-xl">
      <CategoryArt icon={category.icon} className="h-36 w-full" />
      <div className="p-5">
        <h3 className="font-display text-xl font-bold text-midnight">{category.name}</h3>
        <p className="mt-2 text-sm text-ink/80">{category.description}</p>
        <p className="mt-3 flex items-center justify-between text-sm font-bold text-berry">
          <span>{category.courseCount ?? 0} cursos</span>
          <span
            aria-hidden="true"
            className={`grid h-8 w-8 place-items-center rounded-full transition group-hover:translate-x-1 ${dark ? 'text-cream' : 'text-midnight'}`}
            style={{ background: category.color }}
          >
            →
          </span>
        </p>
      </div>
    </Link>
  );
}

export function CourseCard({ course, progress }) {
  const done = progress?.completed;
  const count = progress?.completedSlides?.length ?? 0;
  const status = done ? 'Terminado' : count > 0 ? `En curso · ${count}/${course.slideCount ?? '?'}` : null;
  return (
    <Link to={`/curso/${course.slug}`} className="card group flex h-full flex-col p-5 transition hover:-translate-y-1 hover:shadow-xl">
      <div className="flex items-start gap-4">
        <span
          className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-midnight"
          style={{ background: course.category?.color ?? '#B8C480' }}
        >
          <CourseGlyph art={course.art ?? artFor(course)} className="h-9 w-9" />
        </span>
        <div className="min-w-0">
          <h3 className="font-display text-xl font-semibold leading-snug text-midnight">{course.title}</h3>
          {status && (
            <span
              className={`mt-1 inline-block rounded-full px-3 py-0.5 text-xs font-bold ${done ? 'bg-lime text-midnight' : 'bg-berry/10 text-berry'}`}
            >
              {status}
            </span>
          )}
        </div>
      </div>
      <p className="mt-3 flex-1 text-sm text-ink/80">{course.summary ?? course.description}</p>
      <p className="mt-4 text-sm font-bold text-berry">{course.slideCount ? `${course.slideCount} diapositivas · ` : ''}unos {course.estimatedMinutes} min</p>
    </Link>
  );
}

// Los cursos del catálogo no envían `art`; se asigna por orden global para mantener un glifo estable.
const ART_BY_SLUG = {};
const ART_LIST = [
  'trash',
  'water',
  'cart',
  'climate',
  'community',
  'rights',
  'vote',
  'globe',
  'shield',
  'robot',
  'web',
  'post',
  'diversity',
  'dialogue',
  'selfcare',
  'safe',
  'magnify',
  'coins',
  'bulb',
  'scale',
];
export function artFor(course) {
  if (!ART_BY_SLUG[course.slug]) ART_BY_SLUG[course.slug] = ART_LIST[(course.id - 1) % ART_LIST.length];
  return ART_BY_SLUG[course.slug];
}
