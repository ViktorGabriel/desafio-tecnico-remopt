import { Client } from 'pg';
import { resolveTestDbName } from './testDb';

/** Cria o banco de testes caso ainda não exista. */
export default async function globalSetup(): Promise<void> {
  const testDb = resolveTestDbName();
  const client = new Client({
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER ?? 'mercado',
    password: process.env.DB_PASSWORD ?? 'mercado',
    database: 'postgres',
  });

  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [testDb]);
    if (!rowCount) {
      await client.query(`CREATE DATABASE "${testDb.replace(/"/g, '""')}"`);
    }
  } finally {
    await client.end();
  }
}
