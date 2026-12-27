import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { loadConfig } from '../../server/src/config.js';
import { createApp } from '../../server/src/app.js';
import { createPrisma } from '../../server/src/db.js';

export const ADMIN_KEY = 'clave-admin-de-pruebas-1234567890';
export const ORIGIN = 'http://allowed.test';
export const dbUrl = () => process.env.TEST_DATABASE_URL;

export function makeConfig(overrides = {}) {
  return loadConfig({
    NODE_ENV: 'test',
    DATABASE_URL: dbUrl(),
    ADMIN_API_KEY: ADMIN_KEY,
    ALLOWED_ORIGINS: ORIGIN,
    RATE_LIMIT_MAX: '100000',
    ...overrides,
  });
}

export function startApp({ config = makeConfig(), rateLimits, logger = { error() {}, log() {} } } = {}) {
  const prisma = createPrisma(config.databaseUrl);
  const app = createApp({ config, prisma, logger, rateLimits });
  return { app, prisma, agent: request(app), stop: () => prisma.$disconnect() };
}

export const newSession = () => randomUUID();
export const admin = (req) => req.set('x-admin-key', ADMIN_KEY);
export const AGES = ['semillitas', 'exploradores', 'creadores', 'transformadores'];
