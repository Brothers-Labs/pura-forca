// Generates public/sitemap.xml from the catalog seeds.
// In API mode the backend should expose /sitemap.xml generated from the live catalog instead.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const siteUrl = (process.env.EXPO_PUBLIC_SITE_URL ?? 'https://puraforca.com.br').replace(/\/+$/, '');
const readSeed = (name) => JSON.parse(readFileSync(join(root, 'src/mocks/data', name), 'utf8'));

const escapeXml = (value) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const staticPaths = ['/', '/produtos', '/ofertas', '/atendimento', '/parceiros'];
const productPaths = readSeed('products.json')
  .filter((product) => product.flags.active)
  .map((product) => ({ path: `/produto/${product.slug}`, lastmod: product.updatedAt }));
const categoryPaths = readSeed('categories.json')
  .filter((category) => category.active)
  .map((category) => ({ path: `/categorias/${category.slug}` }));
const brandPaths = readSeed('brands.json')
  .filter((brand) => brand.active)
  .map((brand) => ({ path: `/marcas/${brand.slug}` }));
const pagePaths = readSeed('institutional-pages.json').map((page) => ({
  path: `/institucional/${page.slug}`,
  lastmod: page.updatedAt,
}));

const entries = [...staticPaths.map((path) => ({ path })), ...categoryPaths, ...brandPaths, ...productPaths, ...pagePaths];
const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...entries.map(
    ({ path, lastmod }) =>
      `  <url><loc>${escapeXml(siteUrl + path)}</loc>${lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ''}</url>`,
  ),
  '</urlset>',
  '',
].join('\n');

mkdirSync(join(root, 'public'), { recursive: true });
writeFileSync(join(root, 'public/sitemap.xml'), xml);
console.log(`sitemap.xml: ${entries.length} URLs`);
