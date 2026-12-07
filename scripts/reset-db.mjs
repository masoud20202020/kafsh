#!/usr/bin/env node
/** DANGER: delete the SQLite database and rebuild it from the seed. */
import fs from 'node:fs';
import path from 'node:path';

const dataDir = process.env.DATA_DIR || path.resolve(process.cwd(), 'data');
for (const file of ['kafsh.sqlite', 'kafsh.sqlite-wal', 'kafsh.sqlite-shm']) {
  const target = path.join(dataDir, file);
  if (fs.existsSync(target)) {
    fs.rmSync(target);
    console.log(`removed ${target}`);
  }
}
const { migrate, seedIfEmpty } = await import('../server/db.js');
migrate();
seedIfEmpty();
console.log('[db:reset] database rebuilt from seed');
