import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { createPrisma } from '../../server/src/db.js';
import { seedDatabase } from '../../prisma/seed.js';

const MIGRATIONS = path.resolve('prisma/migrations');

// Prepara una base de pruebas aislada (el nombre debe terminar en _test): crea la base si falta,
// reinicia el esquema, aplica las migraciones SQL en orden y carga el seed completo.
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL ?? 'postgresql://seed:seed@localhost:5432/seed_test';
  const target = new URL(url);
  const dbName = decodeURIComponent(target.pathname.slice(1));
  if (!dbName.endsWith('_test')) throw new Error(`Por seguridad, la base de pruebas debe terminar en _test (recibido: ${dbName}).`);

  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (!rowCount) await admin.query(`CREATE DATABASE "${dbName}"`);
  await admin.end();

  const client = new pg.Client({ connectionString: url });
  await client.connect();
  await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  const dirs = fs
    .readdirSync(MIGRATIONS, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  for (const d of dirs) await client.query(fs.readFileSync(path.join(MIGRATIONS, d, 'migration.sql'), 'utf8'));
  await client.end();

  const prisma = createPrisma(url);
  try {
    await seedDatabase(prisma, { force: true });
  } finally {
    await prisma.$disconnect();
  }
  process.env.TEST_DATABASE_URL = url;
}
