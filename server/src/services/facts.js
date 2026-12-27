import { notFound } from '../middleware/errors.js';

export function factsService(prisma) {
  return {
    async random({ category } = {}) {
      const where = { active: true, ...(category ? { category } : {}) };
      const count = await prisma.fact.count({ where });
      if (!count) throw notFound('Curiosidad');
      const skip = Math.floor(Math.random() * count);
      const fact = await prisma.fact.findFirst({ where, orderBy: { id: 'asc' }, skip, select: { id: true, text: true, category: true } });
      return fact;
    },
  };
}
