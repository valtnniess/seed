import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startApp, AGES } from './helpers.js';

let ctx;
beforeAll(() => {
  ctx = startApp();
});
afterAll(() => ctx.stop());

const list = async (courseId, ageGroup) => (await ctx.agent.get(`/api/courses/${courseId}/activities?ageGroup=${ageGroup}`)).body.data;
const answer = (activityId, a) =>
  ctx.agent.post('/api/activities/complete').send({ activityId, ...(a !== undefined ? { answer: a } : {}) });

describe('actividades', () => {
  it('el listado nunca revela la respuesta correcta ni la retroalimentación', async () => {
    const acts = await list(1, 'creadores');
    expect(acts).toHaveLength(2);
    for (const a of acts) {
      expect(a.correctAnswer).toBeUndefined();
      expect(a.feedback).toBeUndefined();
    }
    expect(acts.map((a) => a.evaluable)).toEqual([true, false]);
  });

  it('exige ageGroup y valida el id del curso', async () => {
    expect((await ctx.agent.get('/api/courses/1/activities')).status).toBe(400);
    expect((await ctx.agent.get('/api/courses/abc/activities?ageGroup=creadores')).status).toBe(400);
    expect((await ctx.agent.get('/api/courses/9999/activities?ageGroup=creadores')).status).toBe(404);
  });

  it('valida en el servidor una opción única: correcta e incorrecta con explicación', async () => {
    const [quiz] = await list(1, 'semillitas');
    const good = await answer(quiz.id, 1);
    expect(good.status).toBe(200);
    expect(good.body.data).toMatchObject({ evaluable: true, correct: true });
    expect(good.body.data.feedback.length).toBeGreaterThan(20);
    const bad = await answer(quiz.id, 0);
    expect(bad.body.data.correct).toBe(false);
    expect(bad.body.data.feedback).not.toBe(good.body.data.feedback);
  });

  it('valida una clasificación elemento por elemento', async () => {
    const [quiz] = await list(1, 'exploradores');
    expect(quiz.type).toBe('classification');
    const ok = await answer(quiz.id, [0, 1, 2]);
    expect(ok.body.data).toMatchObject({ correct: true, results: [true, true, true] });
    const partial = await answer(quiz.id, [1, 1, 2]);
    expect(partial.body.data).toMatchObject({ correct: false, results: [false, true, true] });
  });

  it('rechaza respuestas mal formadas', async () => {
    const [quiz] = await list(1, 'semillitas');
    expect((await answer(quiz.id)).status).toBe(400);
    expect((await answer(quiz.id, 99)).status).toBe(400);
    expect((await answer(quiz.id, [1])).status).toBe(400);
    expect((await answer(quiz.id, 'a')).status).toBe(400);
    const [cls] = await list(1, 'exploradores');
    expect((await answer(cls.id, [0, 1])).status).toBe(400);
    expect((await answer(cls.id, [0, 1, 9])).status).toBe(400);
    expect((await answer(987654, 0)).status).toBe(404);
  });

  it('retos y reflexiones no se califican ni guardan texto', async () => {
    const acts = await list(1, 'creadores');
    const challenge = acts.find((a) => !a.evaluable);
    const res = await answer(challenge.id);
    expect(res.body.data).toMatchObject({ evaluable: false });
    expect(res.body.data.feedback.length).toBeGreaterThan(10);
    expect(res.body.data.correct).toBeUndefined();
  });

  it('todas las adaptaciones tienen una actividad evaluable y un reto', async () => {
    const courses = (await ctx.agent.get('/api/courses')).body.data;
    for (const c of courses)
      for (const age of AGES) {
        const acts = await list(c.id, age);
        expect(acts.filter((a) => a.evaluable)).toHaveLength(1);
        expect(acts.filter((a) => !a.evaluable)).toHaveLength(1);
      }
  });
});
