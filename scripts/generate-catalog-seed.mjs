// Writes supabase/seeds/catalog.sql from the catalog kept in src/mocks/data. The builder lives in
// catalog-seed.ts (unit tested); Node 22.18+ loads it through type stripping.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildCatalogSeed } from './catalog-seed.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readData = (name) =>
  JSON.parse(readFileSync(join(root, 'src', 'mocks', 'data', `${name}.json`), 'utf8'));

const sql = buildCatalogSeed({
  categories: readData('categories'),
  manufacturers: readData('manufacturers'),
  brands: readData('brands'),
  products: readData('products'),
  variants: readData('product-variants'),
});

const target = join(root, 'supabase', 'seeds', 'catalog.sql');
writeFileSync(target, sql, 'utf8');
console.log(`Catalog seed written to ${target}.`);
