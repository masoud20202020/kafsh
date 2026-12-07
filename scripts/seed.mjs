#!/usr/bin/env node
/** Re-run catalog seeding only when the catalog tables are empty. */
import { migrate, seedIfEmpty } from '../server/db.js';

migrate();
seedIfEmpty();
console.log('[seed] done (existing data was preserved)');
