// Writes sitemap.xml, robots.txt and the public logo into the static export.
// Runs after `expo export`: the sitemap lists exactly the pages that were prerendered, whose slugs
// came from the catalog services through generateStaticParams. The builders live in
// seo-files.ts (unit tested); Node 22.18+ loads it through type stripping.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildRobots, buildSitemap, extractPageSeo, isPublishablePagePath } from './seo-files.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = join(root, 'dist');
// Public copy of the original logo, referenced by og:image and Organization.logo.
const logoSource = join(root, 'assets', 'brand', 'pura-forca-logo.webp');
const logoTarget = join(distDir, 'brand', 'pura-forca-logo.webp');

function listHtmlFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return listHtmlFiles(path);
    return entry.name.endsWith('.html') ? [path] : [];
  });
}

const pages = listHtmlFiles(distDir)
  .filter((file) => isPublishablePagePath(relative(distDir, file)))
  .map((file) => extractPageSeo(readFileSync(file, 'utf8')));

const home = extractPageSeo(readFileSync(join(distDir, 'index.html'), 'utf8'));
if (!home.canonicalUrl) {
  throw new Error('dist/index.html has no canonical URL; the site URL cannot be determined.');
}

const sitemap = buildSitemap(pages);
const urlCount = (sitemap.match(/<loc>/g) ?? []).length;
if (urlCount === 0) {
  throw new Error('No indexable page was exported; refusing to write an empty sitemap.');
}

const isProduction = process.env.EXPO_PUBLIC_APP_ENV === 'production';
writeFileSync(join(distDir, 'sitemap.xml'), sitemap);
writeFileSync(
  join(distDir, 'robots.txt'),
  buildRobots({ siteUrl: home.canonicalUrl, isProduction }),
);
mkdirSync(dirname(logoTarget), { recursive: true });
copyFileSync(logoSource, logoTarget);

process.stdout.write(
  `SEO files: ${urlCount} URLs in sitemap.xml; robots.txt ${isProduction ? 'allows' : 'blocks'} crawling.\n`,
);
