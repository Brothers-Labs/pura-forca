import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

import products from '../../src/mocks/data/products.json';
import { byTestId, gotoApp } from './helpers';

const PRODUCT_SLUG = 'crealift-creatina-creapure-300g';
const HYDRATION_ERROR_PATTERN = /hydrat|#418|#423|#425|did not match/i;

interface JsonLdNode {
  readonly '@type': string;
  readonly [key: string]: unknown;
}

/** Raw server response: what a crawler reads before (or without) running JavaScript. */
async function fetchRawHtml(request: APIRequestContext, path: string): Promise<string> {
  const response = await request.get(path);
  expect(response.status(), path).toBe(200);
  return response.text();
}

function readJsonLd(html: string): JsonLdNode[] {
  return [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(
    (match) => JSON.parse(match[1] ?? 'null') as JsonLdNode,
  );
}

function readTag(html: string, pattern: RegExp): string | null {
  return pattern.exec(html)?.[1] ?? null;
}

function toSitePath(url: string): string {
  const { pathname } = new URL(url);
  return pathname;
}

function trackHydrationErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && HYDRATION_ERROR_PATTERN.test(message.text())) {
      errors.push(message.text());
    }
  });
  return errors;
}

test.describe('SEO do HTML pré-renderizado', () => {
  test('produto traz nome, preço e JSON-LD sem executar JavaScript', async ({ request }) => {
    const product = products.find((item) => item.slug === PRODUCT_SLUG);
    if (!product) throw new Error(`Seed product ${PRODUCT_SLUG} not found`);
    const html = await fetchRawHtml(request, `/produto/${PRODUCT_SLUG}`);
    const expectedPrice = (product.pricing.priceInCents / 100).toFixed(2);

    expect(html).toContain(product.name);
    expect(html).toContain(`R$ ${expectedPrice.replace('.', ',')}`);
    expect(readTag(html, /<title>(.*?)<\/title>/)).toBe(product.seo.title);
    expect(html).toMatch(
      /<link rel="canonical" href="https?:\/\/[^"]+\/produto\/crealift-creatina-creapure-300g"/,
    );
    expect(html).toContain('<meta name="twitter:card"');

    const nodes = readJsonLd(html);
    const productNode = nodes.find((node) => node['@type'] === 'Product');
    expect(productNode).toMatchObject({
      '@context': 'https://schema.org',
      name: product.name,
      sku: product.sku,
      offers: { '@type': 'Offer', priceCurrency: 'BRL', price: expectedPrice },
    });
    expect(nodes.some((node) => node['@type'] === 'BreadcrumbList')).toBe(true);
  });

  test('página institucional sai pré-renderizada com as seções e sem aviso de revisão', async ({
    request,
  }) => {
    const html = await fetchRawHtml(request, '/institucional/trocas-e-devolucoes');

    expect(html).toContain('Trocas e devoluções');
    expect(html).toContain('1. Direito de arrependimento');
    expect(html).toContain('art. 49 do Código de Defesa do Consumidor');
    expect(html).not.toContain('Conteúdo em revisão jurídica');
  });

  test('home declara Organization e WebSite com busca', async ({ request }) => {
    const nodes = readJsonLd(await fetchRawHtml(request, '/'));

    expect(nodes.map((node) => node['@type'])).toEqual(
      expect.arrayContaining(['Organization', 'WebSite']),
    );
  });

  test('robots.txt bloqueia rastreadores fora de produção e o sitemap lista o catálogo', async ({
    request,
  }) => {
    const robots = await (await request.get('/robots.txt')).text();
    const sitemap = await (await request.get('/sitemap.xml')).text();

    expect(robots).toBe('User-agent: *\nDisallow: /\n');
    expect(sitemap).toContain(`/produto/${PRODUCT_SLUG}</loc>`);
    expect(sitemap).not.toContain('/busca<');
    expect(sitemap).not.toContain('[slug]');
    expect(sitemap).not.toContain('/minha-conta');
  });

  test('cada página do sitemap tem título, descrição e H1 únicos', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text();
    const paths = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) =>
      toSitePath(match[1] ?? ''),
    );
    const titles = new Map<string, string>();
    const descriptions = new Map<string, string>();

    for (const path of paths) {
      const html = await fetchRawHtml(request, path);
      const title = readTag(html, /<title>(.*?)<\/title>/);
      const description = readTag(html, /<meta name="description" content="([^"]*)"/);

      expect(title, `${path} title`).toBeTruthy();
      expect(description, `${path} description`).toBeTruthy();
      expect(html.match(/<h1[ >]/g)?.length ?? 0, `${path} h1`).toBe(1);
      expect(titles.get(title ?? ''), `${path} duplicates title of`).toBeUndefined();
      expect(
        descriptions.get(description ?? ''),
        `${path} duplicates description of`,
      ).toBeUndefined();
      titles.set(title ?? '', path);
      descriptions.set(description ?? '', path);
    }
    expect(paths.length).toBeGreaterThan(10);
  });

  test('toda imagem renderizada tem texto alternativo', async ({ request }) => {
    for (const path of ['/', `/produto/${PRODUCT_SLUG}`, '/produtos']) {
      const html = await fetchRawHtml(request, path);
      expect(html.match(/<img(?![^>]*\balt=)[^>]*>/g) ?? [], path).toEqual([]);
    }
  });
});

test.describe('hidratação das páginas pré-renderizadas', () => {
  for (const path of [
    '/',
    `/produto/${PRODUCT_SLUG}`,
    '/categorias/creatina',
    '/marcas/essential-nutrition',
  ]) {
    test(`${path} hidrata sem divergência`, async ({ page }) => {
      const errors = trackHydrationErrors(page);
      await gotoApp(page, path);
      await page.waitForLoadState('networkidle');

      expect(errors).toEqual([]);
    });
  }

  /** The browser must never wait on route loaders: filters and navigation fetch through hooks. */
  function trackLoaderRequests(page: Page): string[] {
    const requests: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/_expo/loaders/')) requests.push(request.url());
    });
    return requests;
  }

  test('navegação pelo cliente abre o produto sem esperar loaders', async ({ page }) => {
    const errors = trackHydrationErrors(page);
    const loaderRequests = trackLoaderRequests(page);
    await gotoApp(page, '/produtos');
    await page.locator(`a[href="/produto/${PRODUCT_SLUG}"]`).first().click();

    await expect(page).toHaveURL(new RegExp(`/produto/${PRODUCT_SLUG}$`));
    await expect(byTestId(page, 'product-name')).toBeVisible();
    expect(errors).toEqual([]);
    expect(loaderRequests).toEqual([]);
  });

  test('trocar a ordenação mantém a grade visível e não consulta loaders', async ({ page }) => {
    const loaderRequests = trackLoaderRequests(page);
    await gotoApp(page, '/produtos');
    await byTestId(page, 'sort-select').click();
    await byTestId(page, 'sort-price_asc').click();

    await expect(page).toHaveURL(/ordem=price_asc/);
    await expect(byTestId(page, 'catalog-screen')).toBeVisible();
    await expect(byTestId(page, 'results-count')).toContainText('produtos encontrados');
    expect(loaderRequests).toEqual([]);
  });

  test('entrada com parâmetros de campanha hidrata com os dados embutidos', async ({ page }) => {
    const errors = trackHydrationErrors(page);
    const loaderRequests = trackLoaderRequests(page);
    await gotoApp(page, `/produto/${PRODUCT_SLUG}?utm_source=e2e&utm_medium=teste`);

    await expect(byTestId(page, 'product-name')).toBeVisible();
    expect(errors).toEqual([]);
    expect(loaderRequests).toEqual([]);
  });

  test('produto criado depois do build cai no template e consulta a fonte ao vivo', async ({
    page,
  }) => {
    const errors = trackHydrationErrors(page);
    await gotoApp(page, '/produto/produto-criado-depois-do-build');

    await expect(page.getByText('Produto não encontrado').filter({ visible: true })).toBeVisible();
    expect(errors).toEqual([]);
  });
});
