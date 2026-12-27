import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createPrisma } from '../server/src/db.js';
import { AGE_GROUPS, EVALUABLE_TYPES } from '../server/src/constants.js';
import { categories } from '../content/categories.js';
import { facts } from '../content/facts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COURSES_DIR = path.resolve(__dirname, '../content/courses');

// Tipos de diapositiva del formato anterior (9 fijas).
const LEGACY_TYPES = ['intro', 'concept', 'content', 'content', 'content', 'situation', 'situation', 'activity', 'resource'];
// Abreviaturas de los recursos visuales en los archivos de contenido.
const KINDS = { foto: 'photo', ilus: 'illustration', diag: 'diagram', sec: 'sequence', icon: 'icons' };
// Profundidad mínima (palabras promedio por diapositiva) para el formato nuevo.
export const MIN_AVG_WORDS = { semillitas: 38, exploradores: 65, creadores: 90, transformadores: 100 };
export const V2_SLIDES = { min: 11, max: 16 };

export async function loadCourses() {
  const files = fs
    .readdirSync(COURSES_DIR)
    .filter((f) => f.endsWith('.js'))
    .sort();
  const courses = [];
  for (const f of files) courses.push((await import(pathToFileURL(path.join(COURSES_DIR, f)).href)).default);
  return courses;
}

const words = (s) => s.split(/\s+/).filter(Boolean).length;
const pad = (n) => String(n).padStart(2, '0');
const visual = (v, base, extra = {}) => (v ? { kind: KINDS[v.k], label: v.l, layout: v.ly ?? 'right', file: base, ...extra } : undefined);

/** Convierte cualquier curso (formato nuevo o anterior) a una estructura común lista para guardar. */
export function normalizeAdaptation(course, age) {
  const a = course.ages[age];
  if (course.version === 2) {
    const slides = a.slides.map((s, i) => ({
      type: s.t,
      title: s.title,
      content: {
        paragraphs: s.p,
        ...(s.ex ? { example: s.ex } : {}),
        ...(s.q ? { question: s.q } : {}),
        art: course.art,
        ...(s.v ? { visual: visual(s.v, `${course.slug}/${pad(i + 1)}`, { fileAge: `${course.slug}/${age}-${pad(i + 1)}` }) } : {}),
      },
    }));
    const retoAt = slides.findIndex((s) => s.type === 'activity') + 1;
    const r = a.reto;
    const activities = [
      ...a.checks.map((c) => toCheck(c, c.at)),
      {
        position: retoAt,
        type: 'challenge',
        question: r.title,
        options: {
          title: r.title,
          time: r.time ?? null,
          adult: Boolean(r.adult),
          materials: r.materials,
          steps: r.steps.map((st, i) => {
            const o = typeof st === 'string' ? { s: st } : st;
            return { text: o.s, ...(o.v ? { visual: visual(o.v, `${course.slug}/${age}-reto-${pad(i + 1)}`, { optional: true }) } : {}) };
          }),
          reflection: r.reflection,
        },
        correctAnswer: null,
        feedback: { message: r.msg },
      },
    ];
    return { summary: a.summary, slides, activities, resource: a.resource };
  }
  // Formato anterior: 9 diapositivas fijas, un quiz en la 7 y un reto simple en la 8.
  const slides = a.slides.map(([title, paragraphs, question], i) => ({
    type: LEGACY_TYPES[i],
    title,
    content: { paragraphs, ...(question ? { question } : {}), art: course.art },
  }));
  const ch = a.challenge;
  return {
    summary: a.summary,
    slides,
    activities: [
      toCheck(a.quiz, 7),
      { position: 8, type: ch.t ?? 'challenge', question: ch.q, options: null, correctAnswer: null, feedback: { message: ch.msg } },
    ],
    resource: a.resource,
  };
}

function toCheck(q, position) {
  const base = { position, question: q.q, feedback: { correct: q.ok, incorrect: q.no } };
  return q.t === 'classification'
    ? { ...base, type: 'classification', options: { items: q.items, categories: q.cats }, correctAnswer: q.a }
    : { ...base, type: q.t, options: q.o, correctAnswer: q.a };
}

function validateCheck(q, fail, where) {
  if (!EVALUABLE_TYPES.includes(q.t)) fail(`${where}: tipo de pregunta inválido`);
  if (q.t === 'classification') {
    if (q.items.length !== q.a.length || q.a.some((n) => n < 0 || n >= q.cats.length)) fail(`${where}: clasificación inconsistente`);
  } else if (q.o.length < 2 || q.o.length > 4 || !Number.isInteger(q.a) || q.a < 0 || q.a >= q.o.length) {
    fail(`${where}: opciones/respuesta inconsistentes`);
  }
  if (!q.ok || !q.no) fail(`${where}: falta retroalimentación ok/no`);
}

export function validateCourse(c) {
  const fail = (m) => {
    throw new Error(`curso "${c.slug}": ${m}`);
  };
  if (!c.slug || !c.title || !c.category || !c.art) fail('faltan slug/title/category/art');
  for (const age of AGE_GROUPS) if (!c.ages?.[age]?.summary) fail(`falta la adaptación ${age}`);

  if (c.version !== 2) {
    for (const age of AGE_GROUPS) {
      const a = c.ages[age];
      if (a.slides?.length !== 9) fail(`${age}: el formato anterior exige 9 diapositivas`);
      validateCheck(a.quiz ?? {}, fail, `${age} quiz`);
      if (!a.challenge?.q || !a.challenge?.msg) fail(`${age}: falta el reto`);
      if (!a.resource?.title) fail(`${age}: falta el recurso`);
    }
    return;
  }

  const counts = new Set(AGE_GROUPS.map((g) => c.ages[g].slides?.length));
  if (counts.size !== 1) fail(`las 4 edades deben tener la misma cantidad de diapositivas (hay ${[...counts].join(', ')})`);
  for (const age of AGE_GROUPS) {
    const a = c.ages[age];
    const w = `${age}`;
    const n = a.slides.length;
    if (n < V2_SLIDES.min || n > V2_SLIDES.max)
      fail(`${w}: debe tener entre ${V2_SLIDES.min} y ${V2_SLIDES.max} diapositivas (tiene ${n})`);
    const types = a.slides.map((s) => s.t);
    if (types[0] !== 'intro' || types[1] !== 'concept' || types[n - 1] !== 'resource')
      fail(`${w}: el orden debe empezar con intro, concept y terminar con resource`);
    if (types.filter((t) => t === 'activity').length !== 1) fail(`${w}: debe haber exactamente una diapositiva de tipo activity (el reto)`);
    if (types.filter((t) => t === 'situation').length < 2) fail(`${w}: faltan situaciones reales (mínimo 2)`);
    if (types.filter((t) => t === 'content').length < 3) fail(`${w}: faltan diapositivas de contenido (mínimo 3)`);
    a.slides.forEach((s, i) => {
      if (!s.title || !Array.isArray(s.p) || !s.p.length) fail(`${w}: diapositiva ${i + 1} incompleta`);
      if (s.v && (!KINDS[s.v.k] || !s.v.l || s.v.l.length < 20))
        fail(`${w}: diapositiva ${i + 1} tiene un espacio visual sin tipo válido o sin una indicación específica`);
    });
    const avg = a.slides.reduce((t, s) => t + words(s.p.join(' ')), 0) / n;
    if (avg < MIN_AVG_WORDS[age]) fail(`${w}: contenido muy breve (${avg.toFixed(0)} palabras promedio; mínimo ${MIN_AVG_WORDS[age]})`);
    if (a.slides.filter((s) => s.v).length < 3) fail(`${w}: se esperan al menos 3 espacios para imágenes`);
    if (!a.checks || a.checks.length < 2) fail(`${w}: se necesitan al menos 2 preguntas de comprensión`);
    for (const q of a.checks) {
      if (!Number.isInteger(q.at) || q.at < 3 || q.at > n - 2) fail(`${w}: una pregunta apunta a una diapositiva inválida`);
      validateCheck(q, fail, `${w} pregunta "${(q.q ?? '').slice(0, 30)}"`);
    }
    const r = a.reto;
    if (!r?.title || !r.reflection || !r.msg) fail(`${w}: el reto necesita title, reflection y msg`);
    if (!Array.isArray(r.materials) || !r.materials.length)
      fail(`${w}: el reto necesita materiales (usá un texto que diga que no hacen falta)`);
    if (!Array.isArray(r.steps) || r.steps.length < 4) fail(`${w}: el reto necesita al menos 4 pasos`);
    if (!a.resource?.title || !a.resource?.desc) fail(`${w}: falta el recurso`);
  }
}

/** Estado de migración al formato nuevo (para `npm run content:status`). */
export async function contentStatus() {
  const courses = await loadCourses();
  return courses.map((c) => ({ slug: c.slug, title: c.title, version: c.version === 2 ? 2 : 1 }));
}

function assertUniqueQuestions(courses) {
  const seen = new Map();
  for (const c of courses.filter((x) => x.version === 2)) {
    for (const age of AGE_GROUPS) {
      for (const q of c.ages[age].checks) {
        const key = q.q.trim().toLowerCase();
        if (seen.has(key) && seen.get(key) !== c.slug)
          throw new Error(`pregunta repetida entre cursos (${seen.get(key)} y ${c.slug}): ${q.q}`);
        seen.set(key, c.slug);
      }
    }
  }
}

export async function seedDatabase(prisma, { force = false, log = () => {} } = {}) {
  if (!force && (await prisma.category.count()) > 0) {
    log('La base ya tiene contenido; se omite el seed (usá SEED_FORCE=true para reescribirlo).');
    return { skipped: true };
  }
  const courses = await loadCourses();
  courses.forEach(validateCourse);
  assertUniqueQuestions(courses);

  const catIds = {};
  for (const [i, c] of categories.entries()) {
    const data = { name: c.name, description: c.description, color: c.color, icon: c.icon, order: i + 1, active: true };
    const row = await prisma.category.upsert({ where: { slug: c.slug }, create: { slug: c.slug, ...data }, update: data });
    catIds[c.slug] = row.id;
  }

  const perCat = {};
  for (const c of courses) {
    perCat[c.category] = (perCat[c.category] ?? 0) + 1;
    const courseData = {
      categoryId: catIds[c.category],
      title: c.title,
      description: c.description,
      estimatedMinutes: c.minutes ?? 15,
      order: perCat[c.category],
      active: true,
    };
    const course = await prisma.course.upsert({ where: { slug: c.slug }, create: { slug: c.slug, ...courseData }, update: courseData });

    for (const age of AGE_GROUPS) {
      const n = normalizeAdaptation(c, age);
      const adaptation = await prisma.courseAdaptation.upsert({
        where: { courseId_ageGroup: { courseId: course.id, ageGroup: age } },
        create: { courseId: course.id, ageGroup: age, content: n.summary, active: true },
        update: { content: n.summary, active: true },
      });
      await prisma.$transaction([
        prisma.slide.deleteMany({ where: { adaptationId: adaptation.id } }),
        prisma.activity.deleteMany({ where: { courseAdaptationId: adaptation.id } }),
        prisma.resource.deleteMany({ where: { courseAdaptationId: adaptation.id } }),
        prisma.slide.createMany({ data: n.slides.map((s, i) => ({ adaptationId: adaptation.id, position: i + 1, ...s })) }),
        prisma.activity.createMany({
          data: n.activities.map((a) => ({
            courseAdaptationId: adaptation.id,
            ...a,
            options: a.options ?? undefined,
            correctAnswer: a.correctAnswer ?? undefined,
          })),
        }),
        prisma.resource.create({
          data: {
            courseAdaptationId: adaptation.id,
            title: n.resource.title,
            description: n.resource.desc,
            type: n.resource.type ?? 'activity',
            url: n.resource.url ?? null,
            verified: Boolean(n.resource.url && n.resource.verified),
          },
        }),
      ]);
    }
  }

  await prisma.fact.deleteMany({});
  await prisma.fact.createMany({ data: facts });
  const summary = {
    categories: categories.length,
    courses: courses.length,
    adaptations: courses.length * AGE_GROUPS.length,
    facts: facts.length,
  };
  log(`Seed completado: ${JSON.stringify(summary)}`);
  return summary;
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL es obligatoria.');
    process.exit(1);
  }
  const prisma = createPrisma(url);
  seedDatabase(prisma, { force: process.env.SEED_FORCE === 'true', log: console.log })
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
