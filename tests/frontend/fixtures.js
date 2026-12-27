import { vi } from 'vitest';

export const slides = Array.from({ length: 9 }, (_, i) => ({
  position: i + 1,
  type: ['intro', 'concept', 'content', 'content', 'content', 'situation', 'situation', 'activity', 'resource'][i],
  title: `Título ${i + 1}`,
  content: { paragraphs: [`Párrafo de la diapositiva ${i + 1}.`], art: 'trash', ...(i === 0 ? { question: '¿Qué pensás?' } : {}) },
}));
export const category = {
  id: 1,
  name: 'ECOLOCAL',
  slug: 'ecolocal',
  description: 'Medioambiente.',
  color: '#B8C480',
  icon: 'leaf',
  courseCount: 4,
  order: 1,
};
export const courseSummary = {
  id: 1,
  title: '¿A dónde va nuestra basura?',
  slug: 'a-donde-va-nuestra-basura',
  description: 'Residuos',
  summary: 'Resumen adaptado',
  estimatedMinutes: 15,
  order: 1,
  category: { slug: 'ecolocal', name: 'ECOLOCAL', color: '#B8C480', icon: 'leaf' },
};
export const courseDetail = {
  ...courseSummary,
  ageGroup: 'semillitas',
  availableAgeGroups: ['semillitas'],
  slides,
  resources: [{ id: 1, title: 'Video breve', description: 'Pendiente', type: 'video', url: null, verified: false }],
};
export const activities = [
  {
    id: 10,
    position: 7,
    type: 'multiple_choice',
    question: '¿Qué se hace con la cáscara?',
    options: ['Tirarla al río', 'Hacer abono'],
    evaluable: true,
  },
  { id: 11, position: 8, type: 'challenge', question: 'Encontrá tres cosas.', options: null, evaluable: false },
];

// fetch simulado con estado de progreso en memoria; registra las llamadas.
export function mockApi({ progress = [], failMark = false } = {}) {
  const calls = [];
  const state = { progress: [...progress] };
  const json = (data, status = 200) =>
    Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(status < 400 ? { data } : data) });
  vi.stubGlobal(
    'fetch',
    vi.fn((url, init = {}) => {
      const method = init.method ?? 'GET';
      const body = init.body ? JSON.parse(init.body) : undefined;
      calls.push({ url, method, body });
      if (url === '/api/site') return json({ contact: { email: null, phone: null, social: null } });
      if (url === '/api/categories') return json([category]);
      if (url === '/api/categories/ecolocal') return json({ ...category, courses: [courseSummary] });
      if (url.startsWith('/api/courses?')) return json([courseSummary]);
      if (url.startsWith('/api/courses/a-donde-va-nuestra-basura')) return json(courseDetail);
      if (url.startsWith('/api/courses/1/activities')) return json(activities);
      if (url === '/api/facts/random') return json({ id: 1, text: 'El vidrio se recicla sin perder calidad.', category: 'ecolocal' });
      if (url.startsWith('/api/progress/') && method === 'GET') return json(state.progress);
      if (url.startsWith('/api/progress/') && method === 'DELETE') {
        const n = state.progress.length;
        state.progress = [];
        return json({ deleted: n });
      }
      if (url === '/api/progress' && method === 'POST') {
        if (failMark) return json({ error: { message: 'No se pudo guardar.' } }, 500);
        const row = state.progress[0] ?? { courseId: 1, completedSlides: [], completed: false };
        row.completedSlides = [...new Set([...row.completedSlides, body.slidePosition])];
        state.progress = [row];
        return json(row);
      }
      if (url === '/api/progress' && method === 'PATCH') {
        const row = state.progress[0];
        if (body.action === 'complete' && row.completedSlides.length < 9) return json({ error: { message: 'Incompleto' } }, 409);
        row.completed = body.action === 'complete';
        if (body.action === 'reset') row.completedSlides = [];
        return json(row);
      }
      if (url === '/api/activities/complete') {
        return body.activityId === 10
          ? json({
              activityId: 10,
              evaluable: true,
              correct: body.answer === 1,
              correctAnswer: 1,
              feedback: body.answer === 1 ? 'El abono ayuda a las plantas.' : 'Casi: piensa en el abono.',
            })
          : json({ activityId: 11, evaluable: false, feedback: '¡Excelente reto!' });
      }
      return json({ error: { message: 'no mock' } }, 404);
    }),
  );
  return { calls, state };
}
