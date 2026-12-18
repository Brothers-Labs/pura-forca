import { expect, test } from '@playwright/test';

import { addProductToCart, byTestId, gotoApp, openCart } from './helpers';

// Run against the Supabase production export as well as the mock export. No orders are submitted.
test('vitrine inicia e permite montar carrinho sem chamar pagamento ou frete', async ({ page }) => {
  const errors: string[] = [];
  const commerceRequests: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (/\/api\/v1\/(payments|shipping)(\/|\?|$)/.test(request.url())) {
      commerceRequests.push(request.url());
    }
  });

  await gotoApp(page, '/');
  await addProductToCart(page, 'crealift-creatina-creapure-300g');
  await expect(byTestId(page, 'drawer-whatsapp-checkout')).toBeVisible();
  await openCart(page);
  await expect(page.getByText('Seu carrinho está vazio')).toHaveCount(0);

  expect(errors).toEqual([]);
  expect(commerceRequests).toEqual([]);
});
