// Writes supabase/seeds/institutional_pages.sql from the pages kept in src/mocks/data. The builder
// lives in institutional-seed.ts (unit tested); Node 22.18+ loads it through type stripping.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildInstitutionalPagesSeed } from './institutional-seed.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pages = JSON.parse(
  readFileSync(join(root, 'src', 'mocks', 'data', 'institutional-pages.json'), 'utf8'),
);

const target = join(root, 'supabase', 'seeds', 'institutional_pages.sql');
writeFileSync(target, buildInstitutionalPagesSeed(pages), 'utf8');
console.log(`Institutional pages seed written to ${target}.`);
