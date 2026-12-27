export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError(0, 'NETWORK', 'No pudimos conectarnos. Revisá tu conexión e intentá de nuevo.');
  }
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* respuesta sin cuerpo */
  }
  if (!res.ok) {
    const e = json?.error;
    throw new ApiError(res.status, e?.code ?? 'ERROR', e?.message ?? 'Algo salió mal. Intentá de nuevo.', e?.details);
  }
  return json?.data ?? json;
}

const qs = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
  return s ? `?${s}` : '';
};

export const api = {
  site: (signal) => request('/site', { signal }),
  categories: (signal) => request('/categories', { signal }),
  category: (slug, signal) => request(`/categories/${slug}`, { signal }),
  courses: (params = {}, signal) => request(`/courses${qs(params)}`, { signal }),
  course: (slug, ageGroup, signal) => request(`/courses/${slug}${qs({ ageGroup })}`, { signal }),
  activities: (courseId, ageGroup, signal) => request(`/courses/${courseId}/activities${qs({ ageGroup })}`, { signal }),
  completeActivity: (activityId, answer) =>
    request('/activities/complete', { method: 'POST', body: { activityId, ...(answer !== undefined ? { answer } : {}) } }),
  randomFact: (signal) => request('/facts/random', { signal }),
  progress: (sessionId, signal) => request(`/progress/${sessionId}`, { signal }),
  markSlide: (sessionId, courseId, slidePosition) => request('/progress', { method: 'POST', body: { sessionId, courseId, slidePosition } }),
  completeCourse: (sessionId, courseId) => request('/progress', { method: 'PATCH', body: { sessionId, courseId, action: 'complete' } }),
  resetCourse: (sessionId, courseId) => request('/progress', { method: 'PATCH', body: { sessionId, courseId, action: 'reset' } }),
  deleteProgress: (sessionId) => request(`/progress/${sessionId}`, { method: 'DELETE' }),
};
