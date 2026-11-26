/**
 * Pure builders for the crawler files written next to the static export. Kept free of imports so
 * Node runs it directly (type stripping) and Jest tests it without a bundler.
 */

export interface PageSeo {
  readonly canonicalUrl: string | null;
  readonly isIndexable: boolean;
  readonly imageUrls: readonly string[];
}

/** Areas that are private or transactional; crawling them wastes budget and leaks nothing useful. */
export const PRIVATE_PATH_PREFIXES: readonly string[] = [
  '/admin',
  '/minha-conta',
  '/checkout',
  '/carrinho',
  '/parceiros/painel',
];

const HTML_ENTITIES: Readonly<Record<string, string>> = {
  '&amp;': '&',
  '&quot;': '"',
  '&#x27;': "'",
  '&#39;': "'",
  '&lt;': '<',
  '&gt;': '>',
};

function decodeHtmlEntities(value: string): string {
  return value.replace(
    /&(?:amp|quot|#x27|#39|lt|gt);/g,
    (entity) => HTML_ENTITIES[entity] ?? entity,
  );
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function findTags(html: string, tagName: 'link' | 'meta'): string[] {
  return html.match(new RegExp(`<${tagName}\\b[^>]*>`, 'gi')) ?? [];
}

function readAttribute(tag: string, name: string): string | null {
  const match = new RegExp(`\\b${name}="([^"]*)"`, 'i').exec(tag);
  return match?.[1] === undefined ? null : decodeHtmlEntities(match[1]);
}

/**
 * Exported route files that must not be listed: route-group duplicates such as "(store)/…",
 * dynamic templates such as "produto/[slug].html" and Expo Router internals.
 */
export function isPublishablePagePath(relativePath: string): boolean {
  const normalized = relativePath.replace(/\\/g, '/');
  if (!normalized.endsWith('.html')) return false;
  return !normalized
    .split('/')
    .some((segment) => /^\(.+\)$/.test(segment) || segment.includes('[') || /^[+_]/.test(segment));
}

export function extractPageSeo(html: string): PageSeo {
  const canonicalTag = findTags(html, 'link').find(
    (tag) => readAttribute(tag, 'rel') === 'canonical',
  );
  const metaTags = findTags(html, 'meta');
  const robots = metaTags.find((tag) => readAttribute(tag, 'name') === 'robots');
  const imageUrls = metaTags
    .filter((tag) => readAttribute(tag, 'property') === 'og:image')
    .flatMap((tag) => readAttribute(tag, 'content') ?? []);
  return {
    canonicalUrl: canonicalTag ? readAttribute(canonicalTag, 'href') : null,
    isIndexable: !/noindex/i.test(robots ? (readAttribute(robots, 'content') ?? '') : ''),
    imageUrls,
  };
}

function isPrivateUrl(url: string): boolean {
  const { pathname } = new URL(url);
  return PRIVATE_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/** One entry per canonical URL, sorted so the file is stable between builds. */
export function selectSitemapPages(pages: readonly PageSeo[]): PageSeo[] {
  const byCanonical = new Map<string, PageSeo>();
  for (const page of pages) {
    if (!page.isIndexable || !page.canonicalUrl || isPrivateUrl(page.canonicalUrl)) continue;
    if (!byCanonical.has(page.canonicalUrl)) byCanonical.set(page.canonicalUrl, page);
  }
  return [...byCanonical.values()].sort((a, b) =>
    (a.canonicalUrl ?? '').localeCompare(b.canonicalUrl ?? ''),
  );
}

export function buildSitemap(pages: readonly PageSeo[]): string {
  const entries = selectSitemapPages(pages).map((page) => {
    const images = page.imageUrls.map(
      (url) => `    <image:image><image:loc>${escapeXml(url)}</image:loc></image:image>`,
    );
    return [
      `  <url>`,
      `    <loc>${escapeXml(page.canonicalUrl ?? '')}</loc>`,
      ...images,
      `  </url>`,
    ].join('\n');
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n');
}

/** Outside production every crawler is turned away, so demos never compete with the real store. */
export function buildRobots(input: {
  readonly siteUrl: string;
  readonly isProduction: boolean;
}): string {
  if (!input.isProduction) return ['User-agent: *', 'Disallow: /', ''].join('\n');
  const origin = new URL(input.siteUrl).origin;
  return [
    'User-agent: *',
    'Allow: /',
    ...PRIVATE_PATH_PREFIXES.map((prefix) => `Disallow: ${prefix}`),
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
}
