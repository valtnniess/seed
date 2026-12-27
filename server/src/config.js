import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL es obligatoria'),
  ADMIN_API_KEY: z.string().optional(),
  ALLOWED_ORIGINS: z.string().optional(),
  RENDER_EXTERNAL_URL: z.string().optional(),
  SERVE_CLIENT: z.enum(['true', 'false']).optional(),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  CONTACT_EMAIL: z.string().optional(),
  CONTACT_PHONE: z.string().optional(),
  CONTACT_SOCIAL: z.string().optional(),
});

export function loadConfig(env = process.env) {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Configuración de entorno inválida: ${detail}`);
  }
  const e = parsed.data;
  const origins = new Set(
    (e.ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((o) => o.trim().replace(/\/$/, ''))
      .filter(Boolean),
  );
  if (e.RENDER_EXTERNAL_URL) origins.add(e.RENDER_EXTERNAL_URL.replace(/\/$/, ''));
  if (e.NODE_ENV !== 'production' && origins.size === 0) origins.add('http://localhost:5173');
  if (e.ADMIN_API_KEY && e.ADMIN_API_KEY.length < 16) {
    throw new Error('ADMIN_API_KEY debe tener al menos 16 caracteres.');
  }
  return {
    env: e.NODE_ENV,
    port: e.PORT,
    databaseUrl: e.DATABASE_URL,
    adminApiKey: e.ADMIN_API_KEY || null,
    allowedOrigins: [...origins],
    serveClient: e.SERVE_CLIENT ? e.SERVE_CLIENT === 'true' : e.NODE_ENV === 'production',
    rateLimitMax: e.RATE_LIMIT_MAX,
    contact: {
      email: e.CONTACT_EMAIL || null,
      phone: e.CONTACT_PHONE || null,
      social: e.CONTACT_SOCIAL || null,
    },
  };
}
