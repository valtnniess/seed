import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startApp, newSession } from './helpers.js';

let ctx;
beforeAll(() => {
  ctx = startApp();
});
afterAll(() => ctx.stop());

const mark = (sessionId, courseId, slidePosition) => ctx.agent.post('/api/progress').send({ sessionId, courseId, slidePosition });
const patch = (sessionId, courseId, action) => ctx.agent.patch('/api/progress').send({ sessionId, courseId, action });
const markAll = async (s, c, n = 9) => {
  for (let i = 1; i <= n; i++) expect((await mark(s, c, i)).status).toBe(200);
};

describe('progreso anónimo', () => {
  it('empieza vacío y guarda diapositivas en orden', async () => {
    const s = newSession();
    expect((await ctx.agent.get(`/api/progress/${s}`)).body.data).toEqual([]);
    await markAll(s, 1, 3);
    const rows = (await ctx.agent.get(`/api/progress/${s}`)).body.data;
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ courseId: 1, completedSlides: [1, 2, 3], completed: false });
  });

  it('marcar dos veces la misma diapositiva es idempotente', async () => {
    const s = newSession();
    await mark(s, 1, 1);
    await mark(s, 1, 1);
    expect((await ctx.agent.get(`/api/progress/${s}`)).body.data[0].completedSlides).toEqual([1]);
  });

  it('no permite saltar diapositivas', async () => {
    const s = newSession();
    const res = await mark(s, 1, 5);
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('SLIDE_OUT_OF_ORDER');
  });

  it('la finalización se valida en el servidor: no se puede terminar incompleto', async () => {
    const s = newSession();
    await markAll(s, 1, 8);
    const early = await patch(s, 1, 'complete');
    expect(early.status).toBe(409);
    expect(early.body.error.details.missingSlides).toEqual([9]);
    expect((await ctx.agent.get(`/api/progress/${s}`)).body.data[0].completed).toBe(false);
  });

  it('marca el curso como terminado solo con las nueve diapositivas', async () => {
    const s = newSession();
    await markAll(s, 2);
    const done = await patch(s, 2, 'complete');
    expect(done.status).toBe(200);
    expect(done.body.data).toMatchObject({ completed: true, completedSlides: [1, 2, 3, 4, 5, 6, 7, 8, 9] });
  });

  it('completar sin haber empezado también se rechaza', async () => {
    expect((await patch(newSession(), 3, 'complete')).status).toBe(409);
  });

  it('reiniciar vuelve a cero y permite repetir el curso', async () => {
    const s = newSession();
    await markAll(s, 1);
    await patch(s, 1, 'complete');
    const reset = await patch(s, 1, 'reset');
    expect(reset.body.data).toMatchObject({ completed: false, completedSlides: [] });
    expect((await mark(s, 1, 2)).status).toBe(422);
    expect((await mark(s, 1, 1)).status).toBe(200);
  });

  it('el progreso de una sesión no afecta a otra', async () => {
    const a = newSession();
    const b = newSession();
    await markAll(a, 1, 4);
    expect((await ctx.agent.get(`/api/progress/${b}`)).body.data).toEqual([]);
  });

  it('elimina todo el progreso anónimo', async () => {
    const s = newSession();
    await markAll(s, 1, 2);
    await markAll(s, 2, 2);
    const del = await ctx.agent.delete(`/api/progress/${s}`);
    expect(del.body.data.deleted).toBe(2);
    expect((await ctx.agent.get(`/api/progress/${s}`)).body.data).toEqual([]);
  });

  it('valida entradas con Zod', async () => {
    const s = newSession();
    expect((await ctx.agent.get('/api/progress/no-es-uuid')).status).toBe(400);
    expect((await mark('no-es-uuid', 1, 1)).status).toBe(400);
    expect((await mark(s, 1, 0)).status).toBe(400);
    expect((await mark(s, 1, 10)).status).toBe(400);
    expect((await mark(s, 'uno', 1)).status).toBe(400);
    expect((await patch(s, 1, 'borrar')).status).toBe(400);
    expect((await mark(s, 99999, 1)).status).toBe(404);
  });

  it('no acepta ni guarda datos personales adicionales', async () => {
    const s = newSession();
    const res = await ctx.agent.post('/api/progress').send({ sessionId: s, courseId: 1, slidePosition: 1, nombre: 'Ana', correo: 'a@b.c' });
    expect(res.status).toBe(200);
    expect(Object.keys(res.body.data).sort()).toEqual(['completed', 'completedSlides', 'courseId', 'updatedAt']);
  });

  it('el progreso persiste al reiniciar el servidor (nueva instancia y nueva conexión)', async () => {
    const s = newSession();
    await markAll(s, 4);
    await patch(s, 4, 'complete');
    await ctx.stop(); // "apagar" el servidor
    ctx = startApp(); // "volver a encender": app y conexión nuevas
    const rows = (await ctx.agent.get(`/api/progress/${s}`)).body.data;
    expect(rows[0]).toMatchObject({ courseId: 4, completed: true });
  });
});
