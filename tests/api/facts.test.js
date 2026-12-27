import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startApp } from './helpers.js';

let ctx;
beforeAll(() => {
  ctx = startApp();
});
afterAll(() => ctx.stop());

describe('curiosidad del día', () => {
  it('devuelve una curiosidad real de la base de datos', async () => {
    const res = await ctx.agent.get('/api/facts/random');
    expect(res.status).toBe(200);
    const { id, text, category } = res.body.data;
    const row = await ctx.prisma.fact.findUnique({ where: { id } });
    expect(row.text).toBe(text);
    expect(category).toBe(row.category);
    expect(res.headers['cache-control']).toBe('no-store');
  });
  it('varía entre llamadas', async () => {
    const seen = new Set();
    for (let i = 0; i < 40; i++) seen.add((await ctx.agent.get('/api/facts/random')).body.data.id);
    expect(seen.size).toBeGreaterThan(3);
  });
  it('filtra por categoría y responde 404 si no hay', async () => {
    const ok = await ctx.agent.get('/api/facts/random?category=ecolocal');
    expect(ok.body.data.category).toBe('ecolocal');
    expect((await ctx.agent.get('/api/facts/random?category=inexistente')).status).toBe(404);
  });
});
