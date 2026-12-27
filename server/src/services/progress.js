import { AppError, notFound } from '../middleware/errors.js';

const shape = (p) => ({
  courseId: p.courseId,
  completedSlides: p.completedSlides,
  completed: p.completed,
  updatedAt: p.updatedAt,
});

export function progressService(prisma) {
  async function assertCourse(courseId) {
    const c = await prisma.course.findFirst({ where: { id: courseId, active: true, category: { active: true } }, select: { id: true } });
    if (!c) throw notFound('Curso');
  }

  // Cantidad de diapositivas del curso según los datos (el mínimo entre sus adaptaciones activas).
  async function slideCount(courseId) {
    const rows = await prisma.courseAdaptation.findMany({
      where: { courseId, active: true },
      select: { _count: { select: { slides: true } } },
    });
    const counts = rows.map((r) => r._count.slides).filter((n) => n > 0);
    if (!counts.length) throw notFound('Curso');
    return Math.min(...counts);
  }

  return {
    async list(sessionId) {
      const rows = await prisma.progress.findMany({ where: { anonymousSessionId: sessionId }, orderBy: { updatedAt: 'desc' } });
      return rows.map(shape);
    },

    async markSlide({ sessionId, courseId, slidePosition }) {
      await assertCourse(courseId);
      const total = await slideCount(courseId);
      if (slidePosition > total) {
        throw new AppError(422, 'SLIDE_OUT_OF_RANGE', `Este curso tiene ${total} diapositivas.`, { total });
      }
      const existing = await prisma.progress.findUnique({
        where: { anonymousSessionId_courseId: { anonymousSessionId: sessionId, courseId } },
      });
      const done = existing?.completedSlides ?? [];
      const max = done.length ? Math.max(...done) : 0;
      if (slidePosition > max + 1) {
        throw new AppError(422, 'SLIDE_OUT_OF_ORDER', 'No se puede marcar una diapositiva sin haber avanzado por las anteriores.', {
          nextAllowed: max + 1,
        });
      }
      const merged = [...new Set([...done, slidePosition])].sort((a, b) => a - b);
      const row = await prisma.progress.upsert({
        where: { anonymousSessionId_courseId: { anonymousSessionId: sessionId, courseId } },
        create: { anonymousSessionId: sessionId, courseId, completedSlides: merged },
        update: { completedSlides: merged },
      });
      return shape(row);
    },

    async patch({ sessionId, courseId, action }) {
      await assertCourse(courseId);
      const key = { anonymousSessionId_courseId: { anonymousSessionId: sessionId, courseId } };
      if (action === 'reset') {
        const row = await prisma.progress.upsert({
          where: key,
          create: { anonymousSessionId: sessionId, courseId, completedSlides: [], completed: false },
          update: { completedSlides: [], completed: false },
        });
        return shape(row);
      }
      // action === 'complete': el servidor valida que se hayan recorrido las nueve diapositivas.
      const existing = await prisma.progress.findUnique({ where: key });
      const done = new Set(existing?.completedSlides ?? []);
      const total = await slideCount(courseId);
      const missing = Array.from({ length: total }, (_, i) => i + 1).filter((n) => !done.has(n));
      if (missing.length) {
        throw new AppError(409, 'COURSE_INCOMPLETE', 'El curso aún no se puede marcar como terminado.', { missingSlides: missing });
      }
      const row = await prisma.progress.update({ where: key, data: { completed: true } });
      return shape(row);
    },

    async removeAll(sessionId) {
      const { count } = await prisma.progress.deleteMany({ where: { anonymousSessionId: sessionId } });
      return { deleted: count };
    },
  };
}
