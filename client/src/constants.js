export const AGE_GROUPS = [
  {
    id: 'semillitas',
    name: 'Semillitas',
    range: '6–8 años',
    blurb: 'Frases cortas, ejemplos de todos los días y retos para hacer en casa.',
    art: 'sprout',
  },
  {
    id: 'exploradores',
    name: 'Exploradores',
    range: '9–11 años',
    blurb: 'Situaciones de la escuela y la comunidad, con preguntas para pensar.',
    art: 'leaf',
  },
  {
    id: 'creadores',
    name: 'Creadores',
    range: '12–17 años',
    blurb: 'Ideas con más profundidad, pensamiento crítico y participación.',
    art: 'branch',
  },
  {
    id: 'transformadores',
    name: 'Transformadores',
    range: '18 años o más',
    blurb: 'Conceptos desarrollados, aplicaciones prácticas y recursos variados.',
    art: 'tree',
  },
];
export const AGE_IDS = AGE_GROUPS.map((a) => a.id);
export const SLIDES_PER_COURSE = 9;
export const STORAGE_KEYS = { session: 'seed.sessionId', age: 'seed.ageGroup' };
