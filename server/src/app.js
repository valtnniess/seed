import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { publicRoutes } from './routes/public.js';
import { adminRoutes } from './routes/admin.js';
import { adminAuth } from './middleware/adminAuth.js';
import { apiNotFound, errorHandler } from './middleware/errors.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

const limiter = (max, windowMs = 15 * 60 * 1000, message = 'Demasiadas solicitudes. Esperá un momento e intentá de nuevo.') =>
  rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({ error: { code: 'RATE_LIMITED', message } }),
  });

export function createApp({ config, prisma, logger = console, rateLimits = {} }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Render termina TLS en un proxy.

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          fontSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
        },
      },
      referrerPolicy: { policy: 'no-referrer' },
    }),
  );

  app.use(
    cors({
      // Las solicitudes del mismo origen no envían Origin; solo se aceptan los orígenes configurados.
      origin: (origin, cb) => cb(null, !origin || config.allowedOrigins.includes(origin)),
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      allowedHeaders: ['Content-Type', 'x-admin-key'],
      maxAge: 600,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));

  const max = rateLimits.general ?? config.rateLimitMax;
  app.use('/api', limiter(max));
  app.use('/api', (req, res, next) =>
    ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method) && !req.path.startsWith('/admin') ? writeLimiter(req, res, next) : next(),
  );
  const writeLimiter = limiter(rateLimits.write ?? 200);

  app.use(
    '/api/admin',
    limiter(rateLimits.admin ?? 60, 15 * 60 * 1000, 'Demasiados intentos en administración.'),
    adminAuth(config.adminApiKey),
    adminRoutes({ prisma }),
  );
  app.use('/api', publicRoutes({ prisma, config }));
  app.use('/api', apiNotFound);

  if (config.serveClient && fs.existsSync(path.join(CLIENT_DIST, 'index.html'))) {
    app.use('/assets', express.static(path.join(CLIENT_DIST, 'assets'), { immutable: true, maxAge: '1y' }));
    app.use(express.static(CLIENT_DIST, { maxAge: '1h', index: false }));
    app.use((req, res, next) => {
      if (!['GET', 'HEAD'].includes(req.method) || req.path.startsWith('/api')) return next();
      res.sendFile(path.join(CLIENT_DIST, 'index.html'));
    });
  }

  app.use(errorHandler(logger));
  return app;
}
