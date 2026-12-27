import { ZodError } from 'zod';

export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const notFound = (what = 'Recurso') => new AppError(404, 'NOT_FOUND', `${what} no encontrado.`);

export function apiNotFound(req, _res, next) {
  next(new AppError(404, 'NOT_FOUND', `La ruta ${req.method} ${req.originalUrl.split('?')[0]} no existe.`));
}

const send = (res, status, code, message, details) =>
  res.status(status).json({ error: { code, message, ...(details ? { details } : {}) } });

export function errorHandler(logger = console) {
  return (err, req, res, _next) => {
    if (err instanceof AppError) return send(res, err.status, err.code, err.message, err.details);
    if (err instanceof ZodError) {
      return send(
        res,
        400,
        'VALIDATION_ERROR',
        'Los datos enviados no son válidos.',
        err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      );
    }
    if (err?.type === 'entity.parse.failed') return send(res, 400, 'INVALID_JSON', 'El cuerpo no es JSON válido.');
    if (err?.type === 'entity.too.large') return send(res, 413, 'PAYLOAD_TOO_LARGE', 'El cuerpo es demasiado grande.');
    if (err?.code === 'P2002') return send(res, 409, 'CONFLICT', 'Ya existe un registro con esos valores únicos.');
    if (err?.code === 'P2025') return send(res, 404, 'NOT_FOUND', 'Recurso no encontrado.');
    if (err?.code === 'P2003') return send(res, 409, 'CONFLICT', 'La operación viola una relación entre registros.');
    logger.error(`[error] ${req.method} ${req.originalUrl}`, err);
    return send(res, 500, 'INTERNAL_ERROR', 'Ocurrió un error interno. Intentá de nuevo más tarde.');
  };
}
