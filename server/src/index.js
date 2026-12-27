import 'dotenv/config';
import { loadConfig } from './config.js';
import { createPrisma } from './db.js';
import { createApp } from './app.js';

const config = loadConfig();
const prisma = createPrisma(config.databaseUrl);
const app = createApp({ config, prisma });

const server = app.listen(config.port, '0.0.0.0', () => {
  console.log(`SEED escuchando en 0.0.0.0:${config.port} (${config.env})`);
  if (!config.adminApiKey) console.warn('ADMIN_API_KEY no configurada: la administración está deshabilitada.');
});

async function shutdown(signal) {
  console.log(`${signal} recibido, cerrando…`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
