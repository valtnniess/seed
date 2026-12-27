import { Router } from 'express';
import * as v from '../validators/index.js';
import { notFound } from '../middleware/errors.js';

// CRUD genérico: listar (incluye inactivos), crear, editar y desactivar (borrado lógico).
function crud(router, path, model, { create, patch, orderBy = { id: 'asc' }, filterKeys = [] }) {
  router.get(path, async (req, res) => {
    const where = {};
    for (const k of filterKeys) if (req.query[k] !== undefined) where[k] = Number(req.query[k]);
    res.json({ data: await model.findMany({ where, orderBy }) });
  });
  router.get(`${path}/:id`, async (req, res) => {
    const { id } = v.idParam.parse(req.params);
    const row = await model.findUnique({ where: { id } });
    if (!row) throw notFound();
    res.json({ data: row });
  });
  router.post(path, async (req, res) => {
    res.status(201).json({ data: await model.create({ data: create.parse(req.body) }) });
  });
  router.patch(`${path}/:id`, async (req, res) => {
    const { id } = v.idParam.parse(req.params);
    const data = patch.parse(req.body);
    res.json({ data: await model.update({ where: { id }, data }) });
  });
  router.delete(`${path}/:id`, async (req, res) => {
    const { id } = v.idParam.parse(req.params);
    res.json({ data: await model.update({ where: { id }, data: { active: false } }) });
  });
}

export function adminRoutes({ prisma }) {
  const r = Router();
  crud(r, '/categories', prisma.category, { create: v.adminCategory, patch: v.adminCategoryPatch, orderBy: { order: 'asc' } });
  crud(r, '/courses', prisma.course, {
    create: v.adminCourse,
    patch: v.adminCoursePatch,
    orderBy: [{ categoryId: 'asc' }, { order: 'asc' }],
    filterKeys: ['categoryId'],
  });
  crud(r, '/resources', prisma.resource, { create: v.adminResource, patch: v.adminResourcePatch, filterKeys: ['courseAdaptationId'] });
  crud(r, '/facts', prisma.fact, { create: v.adminFact, patch: v.adminFactPatch });

  // Adaptaciones: contenido, diapositivas y actividades.
  r.get('/adaptations', async (req, res) => {
    const where = req.query.courseId ? { courseId: Number(req.query.courseId) } : {};
    res.json({ data: await prisma.courseAdaptation.findMany({ where, orderBy: [{ courseId: 'asc' }, { ageGroup: 'asc' }] }) });
  });
  r.get('/adaptations/:id', async (req, res) => {
    const { id } = v.idParam.parse(req.params);
    const row = await prisma.courseAdaptation.findUnique({
      where: { id },
      include: { slides: { orderBy: { position: 'asc' } }, activities: true, resources: true },
    });
    if (!row) throw notFound('Adaptación');
    res.json({ data: row });
  });
  r.post('/adaptations', async (req, res) => {
    res.status(201).json({ data: await prisma.courseAdaptation.create({ data: v.adminAdaptation.parse(req.body) }) });
  });
  r.patch('/adaptations/:id', async (req, res) => {
    const { id } = v.idParam.parse(req.params);
    const data = v.adminAdaptationPatch.extend({ active: v.adminResourcePatch.shape.active }).partial().parse(req.body);
    res.json({ data: await prisma.courseAdaptation.update({ where: { id }, data }) });
  });
  r.delete('/adaptations/:id', async (req, res) => {
    const { id } = v.idParam.parse(req.params);
    res.json({ data: await prisma.courseAdaptation.update({ where: { id }, data: { active: false } }) });
  });
  r.put('/adaptations/:id/slides', async (req, res) => {
    const { id } = v.idParam.parse(req.params);
    const { slides } = v.adminSlides.parse(req.body);
    await prisma.$transaction([
      prisma.slide.deleteMany({ where: { adaptationId: id } }),
      prisma.slide.createMany({ data: slides.map((s) => ({ ...s, adaptationId: id })) }),
    ]);
    res.json({ data: { adaptationId: id, slides: slides.length } });
  });
  r.put('/adaptations/:id/activities', async (req, res) => {
    const { id } = v.idParam.parse(req.params);
    const { activities } = v.adminActivities.parse(req.body);
    await prisma.$transaction([
      prisma.activity.deleteMany({ where: { courseAdaptationId: id } }),
      prisma.activity.createMany({
        data: activities.map((a) => ({
          ...a,
          courseAdaptationId: id,
          options: a.options ?? undefined,
          correctAnswer: a.correctAnswer ?? undefined,
        })),
      }),
    ]);
    res.json({ data: { adaptationId: id, activities: activities.length } });
  });
  return r;
}
