import { Router } from 'express';
import { catalogService } from '../services/catalog.js';
import { activitiesService } from '../services/activities.js';
import { progressService } from '../services/progress.js';
import { factsService } from '../services/facts.js';
import * as v from '../validators/index.js';

export function publicRoutes({ prisma, config }) {
  const r = Router();
  const catalog = catalogService(prisma);
  const activities = activitiesService(prisma);
  const progress = progressService(prisma);
  const facts = factsService(prisma);

  r.get('/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ok', database: 'ok', uptime: Math.round(process.uptime()) });
    } catch {
      res.status(503).json({ status: 'error', database: 'unavailable' });
    }
  });

  r.get('/site', (_req, res) => res.json({ contact: config.contact }));

  r.get('/categories', async (_req, res) => res.json({ data: await catalog.listCategories() }));
  r.get('/categories/:slug', async (req, res) => {
    const { slug } = v.slugParam.parse(req.params);
    res.json({ data: await catalog.getCategory(slug) });
  });

  r.get('/courses', async (req, res) => {
    res.json({ data: await catalog.listCourses(v.coursesQuery.parse(req.query)) });
  });
  r.get('/courses/:slug', async (req, res) => {
    const { slug } = v.slugParam.parse(req.params);
    res.json({ data: await catalog.getCourse(slug, v.courseDetailQuery.parse(req.query)) });
  });
  r.get('/courses/:courseId/activities', async (req, res) => {
    const { courseId } = v.courseIdParam.parse(req.params);
    const { ageGroup } = v.activitiesQuery.parse(req.query);
    res.json({ data: await activities.listForCourse(courseId, ageGroup) });
  });
  r.post('/activities/complete', async (req, res) => {
    res.json({ data: await activities.complete(v.activityComplete.parse(req.body)) });
  });

  r.get('/facts/random', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({ data: await facts.random(v.factsQuery.parse(req.query)) });
  });

  r.get('/progress/:sessionId', async (req, res) => {
    const { sessionId } = v.sessionParam.parse(req.params);
    res.set('Cache-Control', 'no-store');
    res.json({ data: await progress.list(sessionId) });
  });
  r.post('/progress', async (req, res) => {
    res.status(200).json({ data: await progress.markSlide(v.progressCreate.parse(req.body)) });
  });
  r.patch('/progress', async (req, res) => {
    res.json({ data: await progress.patch(v.progressPatch.parse(req.body)) });
  });
  r.delete('/progress/:sessionId', async (req, res) => {
    const { sessionId } = v.sessionParam.parse(req.params);
    res.json({ data: await progress.removeAll(sessionId) });
  });

  return r;
}
