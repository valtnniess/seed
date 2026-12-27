import { z } from 'zod';
import { AGE_GROUPS, ACTIVITY_TYPES, RESOURCE_TYPES, MIN_SLIDES, MAX_SLIDES, SLIDE_TYPES, VISUAL_KINDS, VISUAL_LAYOUTS } from '../constants.js';

export const ageGroupSchema = z.enum(AGE_GROUPS, { error: `ageGroup debe ser uno de: ${AGE_GROUPS.join(', ')}` });
const slug = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug inválido (minúsculas, números y guiones).');
const sessionId = z.uuid({ error: 'sessionId debe ser un UUID válido.' });
const intId = z.coerce.number().int().positive();
const bodyId = z.number().int().positive();

export const slugParam = z.object({ slug });
export const sessionParam = z.object({ sessionId });
export const courseIdParam = z.object({ courseId: intId });
export const idParam = z.object({ id: intId });

export const coursesQuery = z.object({ category: slug.optional(), ageGroup: ageGroupSchema.optional() });
export const courseDetailQuery = z.object({ ageGroup: ageGroupSchema.optional() });
export const activitiesQuery = z.object({ ageGroup: ageGroupSchema });
export const factsQuery = z.object({ category: z.string().min(1).max(60).optional() });

export const progressCreate = z.object({
  sessionId,
  courseId: bodyId,
  slidePosition: z.number().int().min(1).max(MAX_SLIDES),
});
export const progressPatch = z.object({
  sessionId,
  courseId: bodyId,
  action: z.enum(['complete', 'reset']),
});

export const activityComplete = z.object({
  activityId: bodyId,
  // Índice de opción (opción única) o lista de índices (clasificación).
  answer: z.union([z.number().int().min(0).max(20), z.array(z.number().int().min(0).max(20)).max(20)]).optional(),
});

// ---- Administración ----
const text = (max) => z.string().trim().min(1).max(max);
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color hexadecimal inválido.');
export const adminCategory = z.object({
  name: text(80),
  slug,
  description: text(400),
  color,
  icon: text(40),
  order: z.number().int().min(0).max(999).default(0),
  active: z.boolean().default(true),
});
export const adminCategoryPatch = adminCategory.partial();
export const adminCourse = z.object({
  categoryId: bodyId,
  title: text(160),
  slug,
  description: text(500),
  estimatedMinutes: z.number().int().min(1).max(19).default(15),
  order: z.number().int().min(0).max(999).default(0),
  active: z.boolean().default(true),
});
export const adminCoursePatch = adminCourse.partial();

const visualSchema = z.object({
  kind: z.enum(VISUAL_KINDS),
  label: text(400),
  layout: z.enum(VISUAL_LAYOUTS).default('right'),
  file: text(200).optional(),
});
const slideSchema = z.object({
  position: z.number().int().min(1).max(MAX_SLIDES),
  type: z.enum(SLIDE_TYPES),
  title: text(160),
  content: z.object({
    paragraphs: z.array(text(1500)).min(1).max(8),
    example: text(800).optional(),
    question: text(400).optional(),
    art: text(40).optional(),
    visual: visualSchema.optional(),
  }),
});
export const adminSlides = z.object({
  slides: z
    .array(slideSchema)
    .min(MIN_SLIDES)
    .max(MAX_SLIDES)
    .refine((s) => s.every((x) => x.position >= 1 && x.position <= s.length) && new Set(s.map((x) => x.position)).size === s.length, 'Las posiciones deben ser únicas y consecutivas desde 1.'),
});
const activitySchema = z.object({
  position: z.number().int().min(1).max(MAX_SLIDES).default(8),
  type: z.enum(ACTIVITY_TYPES),
  question: text(500),
  options: z.any().optional(),
  correctAnswer: z.any().optional(),
  feedback: z.record(z.string(), z.string()),
});
export const adminActivities = z.object({ activities: z.array(activitySchema).max(6) });
export const adminAdaptation = z.object({ courseId: bodyId, ageGroup: ageGroupSchema, content: text(800) });
export const adminAdaptationPatch = z.object({ content: text(800) });
export const adminResource = z.object({
  courseAdaptationId: bodyId,
  title: text(160),
  description: text(500),
  type: z.enum(RESOURCE_TYPES),
  url: z
    .url({ protocol: /^https?$/ })
    .max(500)
    .nullable()
    .optional(),
  verified: z.boolean().default(false),
  active: z.boolean().default(true),
});
export const adminResourcePatch = adminResource.partial();
export const adminFact = z.object({ text: text(400), category: text(60), active: z.boolean().default(true) });
export const adminFactPatch = adminFact.partial();
