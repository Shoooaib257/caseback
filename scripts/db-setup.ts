/**
 * Creates the table and copies in the guides saved as files. Safe to run again:
 * a guide already in the database is never replaced.
 *
 *   npx tsx --env-file=.env.local --conditions=react-server scripts/db-setup.ts
 */
import { readFile } from 'node:fs/promises';
import { neon } from '@neondatabase/serverless';
import { fileStore } from '../lib/store';

if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in .env.local first.');
const sql = neon(process.env.DATABASE_URL);

// Neon runs one statement per request.
for (const statement of (await readFile('db/schema.sql', 'utf8')).split(';').filter((s) => s.trim())) await sql.query(statement);

for (const saved of await fileStore('data/manuals', '.cache/pdf').list()) {
  const added = await sql`insert into manuals (id, saved) values (${saved.watch.id}, ${JSON.stringify(saved)}::jsonb) on conflict (id) do nothing returning id`;
  console.log(`${saved.watch.id}: ${added.length ? 'copied' : 'already there'}`);
}
