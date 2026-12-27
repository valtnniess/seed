import { timingSafeEqual, createHash } from 'node:crypto';
import { AppError } from './errors.js';

const digest = (v) => createHash('sha256').update(String(v)).digest();

export function adminAuth(adminApiKey) {
  return (req, _res, next) => {
    if (!adminApiKey) {
      return next(new AppError(503, 'ADMIN_DISABLED', 'La administración no está habilitada en este servidor.'));
    }
    const provided = req.get('x-admin-key');
    if (!provided || !timingSafeEqual(digest(provided), digest(adminApiKey))) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Clave administrativa ausente o incorrecta.'));
    }
    next();
  };
}
