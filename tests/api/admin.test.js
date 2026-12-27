import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startApp, makeConfig, admin, ADMIN_KEY } from './helpers.js';

let ctx;
beforeAll(() => {
  ctx = startApp();
});
afterAll(() => ctx.stop());

describe('protección de la administración', () => {
  it('sin clave o con clave incorrecta responde 401', async () => {
    expect((await ctx.agent.get('/api/admin/categories')).status).toBe(401);
    expect((await ctx.agent.get('/api/admin/categories').set('x-admin-key', 'incorrecta')).status).toBe(401);
    expect((await ctx.agent.post('/api/admin/categories').send({})).status).toBe(401);
    expect((await ctx.agent.delete('/api/admin/courses/1')).status).toBe(401);
  });
  it('con la clave correcta permite consultar', async () => {
    const res = await admin(ctx.agent.get('/api/admin/categories'));
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(5);
  });
  it('si el servidor no tiene clave configurada, la administración queda deshabilitada', async () => {
    const off = startApp({ config: makeConfig({ ADMIN_API_KEY: undefined }) });
    try {
      const res = await off.agent.get('/api/admin/categories').set('x-admin-key', ADMIN_KEY);
      expect(res.status).toBe(503);
    } finally {
      await off.stop();
    }
  });
  it('la clave nunca aparece en respuestas ni cabeceras', async () => {
    const res = await admin(ctx.agent.get('/api/admin/courses'));
    expect(JSON.stringify(res.body) + JSON.stringify(res.headers)).not.toContain(ADMIN_KEY);
    const pub = await ctx.agent.get('/api/site');
    expect(JSON.stringify(pub.body)).not.toContain(ADMIN_KEY);
  });
  it('CORS no permite la cabecera administrativa desde orígenes ajenos', async () => {
    const res = await ctx.agent
      .options('/api/admin/categories')
      .set('Origin', 'http://evil.test')
      .set('Access-Control-Request-Method', 'GET')
      .set('Access-Control-Request-Headers', 'x-admin-key');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('gestión de contenidos', () => {
  const cat = {
    name: 'Prueba',
    slug: 'categoria-de-prueba',
    description: 'Una categoría creada por las pruebas.',
    color: '#B8C480',
    icon: 'leaf',
    order: 99,
  };

  it('crea, edita, desactiva y reactiva una categoría con su curso y recursos', async () => {
    const c = await admin(ctx.agent.post('/api/admin/categories')).send(cat);
    expect(c.status).toBe(201);
    const catId = c.body.data.id;
    try {
      await flow(catId);
    } finally {
      await ctx.prisma.course.deleteMany({ where: { categoryId: catId } });
      await ctx.prisma.category.delete({ where: { id: catId } });
    }
  });

  async function flow(catId) {
    const course = await admin(ctx.agent.post('/api/admin/courses')).send({
      categoryId: catId,
      title: 'Curso de prueba',
      slug: 'curso-de-prueba',
      description: 'Descripción',
      estimatedMinutes: 10,
      order: 1,
    });
    expect(course.status).toBe(201);
    const courseId = course.body.data.id;

    const ad = await admin(ctx.agent.post('/api/admin/adaptations')).send({
      courseId,
      ageGroup: 'creadores',
      content: 'Resumen para creadores.',
    });
    expect(ad.status).toBe(201);
    const adId = ad.body.data.id;

    const slides = Array.from({ length: 9 }, (_, i) => ({
      position: i + 1,
      type: 'content',
      title: `Diapositiva ${i + 1}`,
      content: { paragraphs: ['Texto breve.'] },
    }));
    expect((await admin(ctx.agent.put(`/api/admin/adaptations/${adId}/slides`)).send({ slides })).status).toBe(200);
    expect(
      (
        await admin(ctx.agent.put(`/api/admin/adaptations/${adId}/activities`)).send({
          activities: [
            {
              position: 7,
              type: 'multiple_choice',
              question: '¿Cuánto es 1+1?',
              options: ['1', '2'],
              correctAnswer: 1,
              feedback: { correct: 'Sí.', incorrect: 'No.' },
            },
          ],
        })
      ).status,
    ).toBe(200);
    const r = await admin(ctx.agent.post('/api/admin/resources')).send({
      courseAdaptationId: adId,
      title: 'Recurso',
      description: 'Texto',
      type: 'article',
    });
    expect(r.status).toBe(201);
    expect(r.body.data).toMatchObject({ url: null, verified: false });

    // Visible públicamente y con el contenido cargado
    const pub = await ctx.agent.get('/api/courses/curso-de-prueba?ageGroup=creadores');
    expect(pub.status).toBe(200);
    expect(pub.body.data.slides).toHaveLength(9);
    const acts = (await ctx.agent.get(`/api/courses/${courseId}/activities?ageGroup=creadores`)).body.data;
    expect(acts[0].evaluable).toBe(true);

    // Edición
    const edited = await admin(ctx.agent.patch(`/api/admin/courses/${courseId}`)).send({ title: 'Título editado' });
    expect(edited.body.data.title).toBe('Título editado');

    // Desactivar el curso lo oculta; la categoría desactivada oculta todo
    expect((await admin(ctx.agent.delete(`/api/admin/courses/${courseId}`))).body.data.active).toBe(false);
    expect((await ctx.agent.get('/api/courses/curso-de-prueba?ageGroup=creadores')).status).toBe(404);
    await admin(ctx.agent.patch(`/api/admin/courses/${courseId}`)).send({ active: true });
    expect((await admin(ctx.agent.delete(`/api/admin/adaptations/${adId}`))).body.data.active).toBe(false);
    expect((await ctx.agent.get('/api/courses/curso-de-prueba?ageGroup=creadores')).status).toBe(404);
    await admin(ctx.agent.delete(`/api/admin/categories/${catId}`));
    const slugs = (await ctx.agent.get('/api/categories')).body.data.map((x) => x.slug);
    expect(slugs).not.toContain('categoria-de-prueba');
    expect((await ctx.agent.get('/api/courses')).body.data.every((x) => x.slug !== 'curso-de-prueba')).toBe(true);
  }

  it('valida entradas y evita duplicados', async () => {
    const bad = await admin(ctx.agent.post('/api/admin/categories')).send({ ...cat, color: 'rojo', slug: 'Mal Slug' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.details.length).toBeGreaterThanOrEqual(2);
    const dup = await admin(ctx.agent.post('/api/admin/categories')).send({ ...cat, slug: 'ecolocal' });
    expect(dup.status).toBe(409);
    expect((await admin(ctx.agent.patch('/api/admin/categories/999999')).send({ name: 'x' })).status).toBe(404);
    expect(
      (await admin(ctx.agent.post('/api/admin/courses')).send({ categoryId: 999999, title: 'x', slug: 'x', description: 'x' })).status,
    ).toBe(409);
    const slides = await admin(ctx.agent.put('/api/admin/adaptations/1/slides')).send({ slides: [] });
    expect(slides.status).toBe(400);
    const url = await admin(ctx.agent.post('/api/admin/resources')).send({
      courseAdaptationId: 1,
      title: 'a',
      description: 'b',
      type: 'video',
      url: 'javascript:alert(1)',
    });
    expect(url.status).toBe(400);
  });

  it('gestiona curiosidades', async () => {
    const f = await admin(ctx.agent.post('/api/admin/facts')).send({ text: 'Dato de prueba.', category: 'ecolocal' });
    expect(f.status).toBe(201);
    await admin(ctx.agent.delete(`/api/admin/facts/${f.body.data.id}`));
    expect((await ctx.prisma.fact.findUnique({ where: { id: f.body.data.id } })).active).toBe(false);
    await ctx.prisma.fact.delete({ where: { id: f.body.data.id } });
  });
});
