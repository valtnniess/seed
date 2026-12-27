import { AppError, notFound } from '../middleware/errors.js';
import { EVALUABLE_TYPES } from '../constants.js';

const isEvaluable = (a) => EVALUABLE_TYPES.includes(a.type) && a.correctAnswer !== null && a.correctAnswer !== undefined;

export function activitiesService(prisma) {
  return {
    async listForCourse(courseId, ageGroup) {
      const adaptation = await prisma.courseAdaptation.findFirst({
        where: { courseId, ageGroup, active: true, course: { active: true, category: { active: true } } },
        select: {
          activities: {
            orderBy: [{ position: 'asc' }, { id: 'asc' }],
            select: { id: true, position: true, type: true, question: true, options: true, correctAnswer: true },
          },
        },
      });
      if (!adaptation) throw notFound('Curso o adaptación');
      // Nunca se envía la respuesta correcta ni la retroalimentación en el listado.
      return adaptation.activities.map(({ correctAnswer, ...a }) => ({ ...a, evaluable: isEvaluable({ ...a, correctAnswer }) }));
    },

    async complete({ activityId, answer }) {
      const activity = await prisma.activity.findFirst({
        where: { id: activityId, adaptation: { active: true, course: { active: true, category: { active: true } } } },
      });
      if (!activity) throw notFound('Actividad');
      const fb = activity.feedback ?? {};

      if (!isEvaluable(activity)) {
        // Retos, observaciones y reflexiones no se califican ni se guardan respuestas.
        return { activityId, evaluable: false, feedback: fb.message ?? fb.correct ?? '' };
      }
      if (answer === undefined) throw new AppError(400, 'VALIDATION_ERROR', 'Falta la respuesta (answer).');

      if (activity.type === 'classification') {
        const { items = [], categories = [] } = activity.options ?? {};
        const expected = activity.correctAnswer;
        if (!Array.isArray(answer) || answer.length !== items.length || answer.some((v) => v >= categories.length)) {
          throw new AppError(400, 'VALIDATION_ERROR', 'La respuesta de clasificación debe asignar una categoría válida a cada elemento.');
        }
        const results = expected.map((e, i) => answer[i] === e);
        const correct = results.every(Boolean);
        return { activityId, evaluable: true, correct, results, correctAnswer: expected, feedback: correct ? fb.correct : fb.incorrect };
      }

      const options = activity.options ?? [];
      if (typeof answer !== 'number' || answer >= options.length) {
        throw new AppError(400, 'VALIDATION_ERROR', 'La opción elegida no existe.');
      }
      const correct = answer === activity.correctAnswer;
      return { activityId, evaluable: true, correct, correctAnswer: activity.correctAnswer, feedback: correct ? fb.correct : fb.incorrect };
    },
  };
}
