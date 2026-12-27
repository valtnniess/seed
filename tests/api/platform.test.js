import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { startApp, makeConfig, ORIGIN } from './helpers.js';

let ctx;
beforeAll(() => {
  ctx = startApp();
});
afterAll(() => ctx.stop());

describe('salud y base del servidor', () => {
  it('GET /api/health responde ok y confirma la base de datos', async () => {
    const res = await ctx.agent.get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', database: 'ok' });
  });

  it('rutas inexistentes devuelven 404 JSON coherente', async () => {
    const res = await ctx.agent.get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('JSON inválido devuelve 400 sin detalles internos', async () => {
    const res = await ctx.agent.post('/api/progress').set('content-type', 'application/json').send('{ no es json');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
    expect(JSON.stringify(res.body)).not.toMatch(/stack|node_modules|prisma/i);
  });

  it('cuerpos demasiado grandes se rechazan con 413', async () => {
    const res = await ctx.agent.post('/api/progress').send({ junk: 'x'.repeat(200_000) });
    expect(res.status).toBe(413);
  });

  it('expone el contacto configurable (vacío por defecto)', async () => {
    const res = await ctx.agent.get('/api/site');
    expect(res.body.contact).toEqual({ email: null, phone: null, social: null });
  });
});

describe('seguridad HTTP', () => {
  it('Helmet agrega cabeceras y oculta X-Powered-By', async () => {
    const res = await ctx.agent.get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
    expect(res.headers['content-security-policy']).toContain("frame-ancestors 'none'");
  });

  it('CORS acepta solo los orígenes autorizados', async () => {
    const ok = await ctx.agent.get('/api/health').set('Origin', ORIGIN);
    expect(ok.headers['access-control-allow-origin']).toBe(ORIGIN);
    const bad = await ctx.agent.get('/api/health').set('Origin', 'http://evil.test');
    expect(bad.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('el rate limiting responde 429 al superar el límite', async () => {
    const small = startApp({ rateLimits: { general: 3 } });
    try {
      const codes = [];
      for (let i = 0; i < 5; i++) codes.push((await small.agent.get('/api/health')).status);
      expect(codes.slice(0, 3)).toEqual([200, 200, 200]);
      expect(codes[4]).toBe(429);
      const res = await small.agent.get('/api/health');
      expect(res.body.error.code).toBe('RATE_LIMITED');
    } finally {
      await small.stop();
    }
  });
});

describe('configuración', () => {
  it('rechaza una ADMIN_API_KEY corta', () => {
    expect(() => makeConfig({ ADMIN_API_KEY: 'corta' })).toThrow(/al menos 16/);
  });
  it('exige DATABASE_URL', () => {
    expect(() => makeConfig({ DATABASE_URL: undefined })).toThrow(/DATABASE_URL/);
  });
  it('en producción sirve el cliente y no abre orígenes por defecto', () => {
    const c = makeConfig({ NODE_ENV: 'production', ALLOWED_ORIGINS: undefined });
    expect(c.serveClient).toBe(true);
    expect(c.allowedOrigins).toEqual([]);
  });
});

describe('servir el frontend compilado', () => {
  it('con SERVE_CLIENT, las rutas del cliente devuelven index.html y /api sigue siendo JSON', async () => {
    const fs = await import('node:fs');
    if (!fs.existsSync('client/dist/index.html')) return; // requiere `npm run build`
    const s = startApp({ config: makeConfig({ SERVE_CLIENT: 'true' }) });
    try {
      const page = await request(s.app).get('/curso/lo-que-sea');
      expect(page.status).toBe(200);
      expect(page.text).toContain('<div id="root">');
      const api = await request(s.app).get('/api/nada');
      expect(api.status).toBe(404);
      expect(api.headers['content-type']).toMatch(/json/);
    } finally {
      await s.stop();
    }
  });
});
