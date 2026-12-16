import { expect, test, type Page } from '@playwright/test';

import { gotoApp, login } from './helpers';

interface RouteCheck {
  readonly path: string;
  /** Demo account required to render the screen instead of the login redirect. */
  readonly account?: string;
}

const CUSTOMER = 'cliente@demo.puraforca.com.br';
const PARTNER = 'parceiro@demo.puraforca.com.br';
const ADMIN = 'admin@demo.puraforca.com.br';

const publicRoutes: readonly RouteCheck[] = [
  { path: '/' },
  { path: '/produtos' },
  { path: '/ofertas' },
  { path: '/busca?q=whey' },
  { path: '/categorias/whey-protein' },
  { path: '/marcas/essential-nutrition' },
  { path: '/produto/creatine-action-gummy-creatina-em-gomas-60-unidades' },
  { path: '/carrinho' },
  { path: '/favoritos' },
  { path: '/checkout' },
  { path: '/checkout/whatsapp' },
  { path: '/atendimento' },
  { path: '/parceiros' },
  { path: '/pedidos/rastrear' },
  { path: '/institucional/sobre' },
  { path: '/institucional/politica-de-privacidade' },
  { path: '/entrar' },
  { path: '/cadastro' },
  { path: '/recuperar-senha' },
  { path: '/redefinir-senha' },
  // Query strings are absent from the prerendered HTML, so they exercise hydration.
  { path: '/produtos?ordem=price_asc&marca=essential-nutrition&disponivel=1&promocao=1' },
  { path: '/pedidos/rastrear?numero=PF-000001' },
  { path: '/redefinir-senha?token=e2e-token' },
  { path: '/entrar?redirect=/carrinho' },
  { path: '/?parceiro=academia-demo&cupom=DEMO10' },
];

const privateRoutes: readonly RouteCheck[] = [
  { path: '/minha-conta', account: CUSTOMER },
  { path: '/minha-conta/pedidos', account: CUSTOMER },
  { path: '/minha-conta/enderecos', account: CUSTOMER },
  { path: '/minha-conta/seguranca', account: CUSTOMER },
  { path: '/pedidos/order_001', account: CUSTOMER },
  { path: '/parceiros/painel', account: PARTNER },
  { path: '/parceiros/painel/comissoes', account: PARTNER },
  { path: '/parceiros/painel/extrato', account: PARTNER },
  { path: '/parceiros/painel/cupons', account: PARTNER },
  { path: '/parceiros/painel/beneficios', account: PARTNER },
  ...[
    '',
    '/produtos',
    '/categorias',
    '/marcas',
    '/fabricantes',
    '/estoque',
    '/pedidos',
    '/pedidos-whatsapp',
    '/clientes',
    '/cupons',
    '/promocoes',
    '/banners',
    '/home',
    '/parceiros',
    '/comissoes',
    '/beneficios',
    '/whatsapp',
    '/configuracoes',
  ].map((suffix) => ({ path: `/admin${suffix}`, account: ADMIN })),
];

/** Collects uncaught page errors; any of them means a broken screen. */
function trackPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function expectHealthyScreen(page: Page, errors: readonly string[]) {
  await page.waitForLoadState('networkidle');

  await expect(page.getByText('Página não encontrada')).toHaveCount(0);
  await expect(page.getByText('Não foi possível carregar').filter({ visible: true })).toHaveCount(
    0,
  );
  await expect(page.getByText('Acesso não autorizado').filter({ visible: true })).toHaveCount(0);

  const layout = await page.evaluate(() => ({
    hasHorizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
    brokenImages: Array.from(document.images)
      .filter((image) => image.complete && image.naturalWidth === 0)
      .map((image) => image.currentSrc || image.src),
  }));
  expect(layout.hasHorizontalOverflow, 'horizontal overflow').toBe(false);
  expect(layout.brokenImages, 'broken images').toEqual([]);
  expect(errors, 'uncaught page errors').toEqual([]);
}

/** Visible inputs whose boxes intersect: the symptom of a form field collapsing to its label. */
async function findOverlappingInputs(page: Page): Promise<string[]> {
  return page.$$eval('input, textarea', (elements) => {
    const boxes = elements
      .map((element) => ({
        name: element.getAttribute('aria-label') ?? element.tagName.toLowerCase(),
        box: element.getBoundingClientRect(),
      }))
      .filter(({ box }) => box.width > 0 && box.height > 0);
    const overlaps: string[] = [];
    boxes.forEach((current, index) => {
      for (const other of boxes.slice(index + 1)) {
        const intersects =
          current.box.left < other.box.right &&
          other.box.left < current.box.right &&
          current.box.top < other.box.bottom &&
          other.box.top < current.box.bottom;
        if (intersects) overlaps.push(`${current.name} × ${other.name}`);
      }
    });
    return overlaps;
  });
}

test.describe('formulários', () => {
  for (const path of ['/cadastro', '/entrar', '/recuperar-senha', '/pedidos/rastrear']) {
    test(`${path} não sobrepõe campos`, async ({ page }) => {
      await gotoApp(page, path);
      expect(await findOverlappingInputs(page)).toEqual([]);
    });
  }
});

test.describe('rotas responsivas', () => {
  for (const route of publicRoutes) {
    test(`pública ${route.path}`, async ({ page }) => {
      const errors = trackPageErrors(page);
      await gotoApp(page, route.path);
      await expectHealthyScreen(page, errors);
    });
  }

  for (const route of privateRoutes) {
    test(`autenticada ${route.path}`, async ({ page }) => {
      const errors = trackPageErrors(page);
      if (route.account) await login(page, route.account);
      await gotoApp(page, route.path);
      await expect(page).not.toHaveURL(/\/entrar/);
      await expectHealthyScreen(page, errors);
    });
  }
});
