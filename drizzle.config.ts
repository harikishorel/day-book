import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

config({ path: '.env.local' });
config();

const raw = process.env.DATABASE_URL;
if (!raw) {
  throw new Error('DATABASE_URL is not set. Add it to .env.local before running drizzle-kit.');
}

// drizzle-kit takes discrete credentials so the TLS options can be passed explicitly.
const url = new URL(raw);

export default defineConfig({
  dialect: 'mysql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ''),
    ssl: { rejectUnauthorized: true },
  },
});
