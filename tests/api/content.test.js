import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startApp, AGES } from './helpers.js';

let ctx;
beforeAll(() => {
  ctx = startApp();
});
afterAll(() => ctx.stop());

const words = (s) => s.split(/\s+/).filter(Boolean).length;

describe('integridad del contenido sembrado en PostgreSQL', () => {
  it('hay 5 categorías, 20 cursos, 80 adaptaciones y curiosidades', async () => {
    expect(await ctx.prisma.category.count()).toBe(5);
    expect(await ctx.prisma.course.count()).toBe(20);
    expect(await ctx.prisma.courseAdaptation.count()).toBe(80);
    expect(await ctx.prisma.fact.count()).toBeGreaterThanOrEqual(20);
  });

  it('cada adaptación tiene diapositivas consecutivas, actividades y un recurso; las 4 edades de un curso tienen igual cantidad', async () => {
    const courses = await ctx.prisma.course.findMany({
      include: { adaptations: { include: { slides: { orderBy: { position: 'asc' } }, activities: true, resources: true } } },
    });
    for (const c of courses) {
      expect(new Set(c.adaptations.map((a) => a.slides.length)).size, c.slug).toBe(1);
      for (const a of c.adaptations) {
        const id = `${c.slug}/${a.ageGroup}`;
        expect(a.slides.length, id).toBeGreaterThanOrEqual(9);
        expect(
          a.slides.map((s) => s.position),
          id,
        ).toEqual(a.slides.map((_, i) => i + 1));
        expect(a.activities.length, id).toBeGreaterThanOrEqual(2);
        expect(
          a.activities.filter((x) => x.correctAnswer === null),
          id,
        ).toHaveLength(1);
        expect(a.resources, id).toHaveLength(1);
        for (const s of a.slides) {
          expect(s.title.length, id).toBeGreaterThan(2);
          expect(
            s.content.paragraphs.every((p) => p.length > 10),
            id,
          ).toBe(true);
        }
      }
    }
  });

  it('los cursos ampliados cumplen el nivel de profundidad, retos y espacios para imágenes', async () => {
    const adaptations = await ctx.prisma.courseAdaptation.findMany({
      where: { slides: { some: { position: 11 } } },
      include: { course: true, slides: { orderBy: { position: 'asc' } }, activities: true },
    });
    expect(adaptations.length).toBeGreaterThanOrEqual(4);
    const min = { semillitas: 38, exploradores: 65, creadores: 90, transformadores: 100 };
    for (const a of adaptations) {
      const id = `${a.course.slug}/${a.ageGroup}`;
      const avg = a.slides.reduce((t, s) => t + words(s.content.paragraphs.join(' ')), 0) / a.slides.length;
      expect(avg, id).toBeGreaterThanOrEqual(min[a.ageGroup]);

      const visuals = a.slides.filter((s) => s.content.visual).map((s) => s.content.visual);
      expect(visuals.length, id).toBeGreaterThanOrEqual(3);
      for (const v of visuals) {
        expect(['photo', 'illustration', 'diagram', 'sequence', 'icons'], id).toContain(v.kind);
        expect(v.label.length, id).toBeGreaterThanOrEqual(20);
        // Imagen compartida entre edades (<curso>/NN) y, opcionalmente, una propia de la edad (<curso>/<edad>-NN).
        expect(v.file, id).toMatch(/^[a-z0-9-]+\/\d{2}$/);
        expect(v.fileAge, id).toMatch(/^[a-z0-9-]+\/[a-z]+-\d{2}$/);
      }
      expect(new Set(visuals.map((v) => v.layout)).size, id).toBeGreaterThanOrEqual(2);

      const reto = a.activities.find((x) => x.type === 'challenge');
      expect(reto.options.materials.length, id).toBeGreaterThanOrEqual(1);
      expect(reto.options.steps.length, id).toBeGreaterThanOrEqual(4);
      expect(reto.options.reflection.length, id).toBeGreaterThan(20);
      expect(a.activities.filter((x) => x.correctAnswer !== null).length, id).toBeGreaterThanOrEqual(2);
    }
  });

  it('las preguntas de comprensión de los cursos ampliados no se repiten entre cursos', async () => {
    const acts = await ctx.prisma.activity.findMany({
      where: { correctAnswer: { not: null }, adaptation: { slides: { some: { position: 11 } } } },
      include: { adaptation: { include: { course: true } } },
    });
    const owner = new Map();
    for (const a of acts) {
      const k = a.question.trim().toLowerCase();
      if (owner.has(k)) expect(owner.get(k), a.question).toBe(a.adaptation.course.slug);
      owner.set(k, a.adaptation.course.slug);
    }
  });

  it('los recursos sin enlace verificado nunca se marcan como verificados', async () => {
    const res = await ctx.prisma.resource.findMany();
    for (const r of res) if (!r.url) expect(r.verified).toBe(false);
  });

  it('la profundidad crece con la edad (Semillitas más breve que Transformadores)', async () => {
    const courses = await ctx.prisma.course.findMany({ include: { adaptations: { include: { slides: true } } } });
    for (const c of courses) {
      const avg = Object.fromEntries(
        c.adaptations.map((a) => [a.ageGroup, a.slides.reduce((n, s) => n + words(s.content.paragraphs.join(' ')), 0) / 9]),
      );
      expect(avg.semillitas, c.slug).toBeLessThan(avg.exploradores);
      expect(avg.semillitas, c.slug).toBeLessThan(avg.transformadores);
      expect(AGES.every((g) => avg[g] > 0)).toBe(true);
    }
  });

  it('los textos no contienen marcadores de trabajo pendientes ni enlaces inventados', async () => {
    const slides = await ctx.prisma.slide.findMany();
    const blob = JSON.stringify(slides);
    expect(blob).not.toMatch(/lorem ipsum|\bTODO\b|XXX|https?:\/\//);
  });
});
