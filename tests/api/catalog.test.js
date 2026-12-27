import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startApp, AGES } from './helpers.js';

let ctx;
beforeAll(() => {
  ctx = startApp();
});
afterAll(() => ctx.stop());

describe('categorías', () => {
  it('lista las cinco categorías en orden, con conteo de cursos', async () => {
    const res = await ctx.agent.get('/api/categories');
    expect(res.status).toBe(200);
    expect(res.body.data.map((c) => c.slug)).toEqual([
      'ecolocal',
      'mi-comunidad-mi-voz',
      'futuro-digital',
      'convivencia-e-inclusion',
      'ideas-en-accion',
    ]);
    for (const c of res.body.data) expect(c.courseCount).toBe(4);
  });
  it('devuelve una categoría con sus cuatro cursos', async () => {
    const res = await ctx.agent.get('/api/categories/futuro-digital');
    expect(res.status).toBe(200);
    expect(res.body.data.courses).toHaveLength(4);
    expect(res.body.data.courses.map((c) => c.order)).toEqual([1, 2, 3, 4]);
  });
  it('404 para una categoría inexistente y 400 para un slug inválido', async () => {
    expect((await ctx.agent.get('/api/categories/nada')).status).toBe(404);
    expect((await ctx.agent.get('/api/categories/NO%20VALIDO')).status).toBe(400);
  });
});

describe('cursos y filtros', () => {
  it('lista los veinte cursos', async () => {
    const res = await ctx.agent.get('/api/courses');
    expect(res.body.data).toHaveLength(20);
    expect(res.body.data.every((c) => c.estimatedMinutes < 20)).toBe(true);
  });
  it('filtra por categoría', async () => {
    const res = await ctx.agent.get('/api/courses?category=ecolocal');
    expect(res.body.data).toHaveLength(4);
    expect(res.body.data.every((c) => c.category.slug === 'ecolocal')).toBe(true);
  });
  it('filtra por edad y devuelve el resumen adaptado', async () => {
    const summaries = new Set();
    for (const age of AGES) {
      const res = await ctx.agent.get(`/api/courses?ageGroup=${age}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(20);
      summaries.add(res.body.data[0].summary);
      expect(res.body.data.every((c) => c.ageGroup === age && c.summary)).toBe(true);
    }
    expect(summaries.size).toBe(4);
  });
  it('combina filtros y valida ageGroup', async () => {
    const ok = await ctx.agent.get('/api/courses?category=ideas-en-accion&ageGroup=creadores');
    expect(ok.body.data).toHaveLength(4);
    const bad = await ctx.agent.get('/api/courses?ageGroup=ancianos');
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('detalle de curso y adaptaciones', () => {
  it('devuelve nueve diapositivas ordenadas con su tipo', async () => {
    const res = await ctx.agent.get('/api/courses/a-donde-va-nuestra-basura?ageGroup=exploradores');
    expect(res.status).toBe(200);
    const { slides } = res.body.data;
    expect(slides.map((s) => s.position)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(slides.map((s) => s.type)).toEqual([
      'intro',
      'concept',
      'content',
      'content',
      'content',
      'situation',
      'situation',
      'activity',
      'resource',
    ]);
    expect(res.body.data.resources.length).toBeGreaterThan(0);
    expect(res.body.data.availableAgeGroups.sort()).toEqual([...AGES].sort());
  });
  it('cada edad recibe contenido distinto, no solo palabras cambiadas', async () => {
    const texts = [];
    for (const age of AGES) {
      const res = await ctx.agent.get(`/api/courses/a-donde-va-nuestra-basura?ageGroup=${age}`);
      texts.push(res.body.data.slides.map((s) => s.content.paragraphs.join(' ')).join('|'));
    }
    expect(new Set(texts).size).toBe(4);
  });
  it('sin ageGroup devuelve solo los metadatos', async () => {
    const res = await ctx.agent.get('/api/courses/a-donde-va-nuestra-basura');
    expect(res.status).toBe(200);
    expect(res.body.data.slides).toBeUndefined();
  });
  it('404 si el curso no existe y 400 si la edad no es válida', async () => {
    expect((await ctx.agent.get('/api/courses/no-existe?ageGroup=creadores')).status).toBe(404);
    expect((await ctx.agent.get('/api/courses/a-donde-va-nuestra-basura?ageGroup=x')).status).toBe(400);
  });
});
