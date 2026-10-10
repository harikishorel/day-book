import { drizzle } from 'drizzle-orm/mysql2';
import mysql, { type Pool } from 'mysql2/promise';
import * as schema from '@/db/schema';

// One pool per runtime instance. Pinning it to globalThis survives Next.js hot
// reloads in dev and module re-evaluation on warm serverless invocations.
const globalForDb = globalThis as typeof globalThis & { __daybookMysqlPool?: Pool };

function createPool(): Pool {
  const uri = process.env.DATABASE_URL;
  if (!uri) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.');
  }

  return mysql.createPool({
    uri,
    connectionLimit: 5,
    waitForConnections: true,
    // Serverless databases drop idle sockets; recycle ours before they do.
    enableKeepAlive: true,
    idleTimeout: 60_000,
    ssl: {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true,
    },
  });
}

export const poolConnection: Pool = (globalForDb.__daybookMysqlPool ??= createPool());

export const db = drizzle(poolConnection, { schema, mode: 'default' });
