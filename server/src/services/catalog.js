import { AppError, notFound } from '../middleware/errors.js';

const categoryPublic = { id: true, name: true, slug: true, description: true, color: true, icon: true, order: true };
const coursePublic = { id: true, title: true, slug: true, description: true, estimatedMinutes: true, order: true };

export function catalogService(prisma) {
  return {
    async listCategories() {
      const rows = await prisma.category.findMany({
        where: { active: true },
        orderBy: { order: 'asc' },
        select: { ...categoryPublic, _count: { select: { courses: { where: { active: true } } } } },
      });
      return rows.map(({ _count, ...c }) => ({ ...c, courseCount: _count.courses }));
    },

    async getCategory(slug) {
      const row = await prisma.category.findFirst({
        where: { slug, active: true },
        select: { ...categoryPublic, courses: { where: { active: true }, orderBy: { order: 'asc' }, select: coursePublic } },
      });
      if (!row) throw notFound('Categoría');
      return row;
    },

    async listCourses({ category, ageGroup }) {
      const rows = await prisma.course.findMany({
        where: { active: true, category: { active: true, ...(category ? { slug: category } : {}) } },
        orderBy: [{ category: { order: 'asc' } }, { order: 'asc' }],
        select: {
          ...coursePublic,
          category: { select: { slug: true, name: true, color: true, icon: true } },
          adaptations: { where: { active: true }, select: { ageGroup: true, content: true, _count: { select: { slides: true } } } },
        },
      });
      return rows.map(({ adaptations, ...c }) => {
        const mine = ageGroup ? adaptations.find((a) => a.ageGroup === ageGroup) : null;
        const counts = adaptations.map((a) => a._count.slides).filter((n) => n > 0);
        return {
          ...c,
          slideCount: counts.length ? Math.min(...counts) : 0,
          ...(ageGroup ? { ageGroup, summary: mine?.content ?? null } : {}),
        };
      });
    },

    async getCourse(slug, { ageGroup }) {
      const course = await prisma.course.findFirst({
        where: { slug, active: true, category: { active: true } },
        select: {
          ...coursePublic,
          category: { select: { slug: true, name: true, color: true, icon: true } },
          adaptations: { where: { active: true }, select: { ageGroup: true, _count: { select: { slides: true } } } },
        },
      });
      if (!course) throw notFound('Curso');
      const { adaptations, ...base } = course;
      const counts = adaptations.map((a) => a._count.slides).filter((n) => n > 0);
      const result = { ...base, slideCount: counts.length ? Math.min(...counts) : 0, availableAgeGroups: adaptations.map((a) => a.ageGroup) };
      if (!ageGroup) return result;

      const adaptation = await prisma.courseAdaptation.findFirst({
        where: { courseId: course.id, ageGroup, active: true },
        select: {
          id: true,
          content: true,
          slides: { orderBy: { position: 'asc' }, select: { position: true, type: true, title: true, content: true } },
          resources: {
            where: { active: true },
            orderBy: { id: 'asc' },
            select: { id: true, title: true, description: true, type: true, url: true, verified: true },
          },
        },
      });
      if (!adaptation) throw new AppError(404, 'NOT_FOUND', 'Este curso no tiene adaptación para ese grupo de edad.');
      const { id: adaptationId, ...rest } = adaptation;
      return { ...result, ageGroup, adaptationId, summary: rest.content, slides: rest.slides, resources: rest.resources };
    },
  };
}
