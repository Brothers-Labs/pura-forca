import { expect, test, type Page } from '@playwright/test';

import { addProductToCart, byTestId, gotoApp, login } from './helpers';

async function captureConversations(page: Page) {
  await page.addInitScript(() => {
    const openedUrls: string[] = [];
    Object.assign(window, { __openedUrls: openedUrls });
    window.open = (url) => {
      openedUrls.push(String(url));
      return null;
    };
  });
}

async function editCatalogProduct(page: Page) {
  await login(page, 'admin@demo.puraforca.com.br');
  await gotoApp(page, '/admin/produtos');
  await byTestId(page, 'actions-prd_001').click();
  await byTestId(page, 'edit-prd_001').click();
}

test('mensagem usa preço e nome confirmados pelo backend após alteração do catálogo', async ({
  page,
}) => {
  await captureConversations(page);
  await addProductToCart(page, 'crealift-creatina-creapure-300g');
  await editCatalogProduct(page);
  await byTestId(page, 'field-name').fill('Crealift atualizado no backend');
  await byTestId(page, 'field-pricing.priceInCents').fill('35000');
  await byTestId(page, 'entity-save').click();
  await expect(page.getByText('Alterações salvas.')).toBeVisible();

  await gotoApp(page, '/checkout/whatsapp');
  await byTestId(page, 'checkout-identification-next').click();
  const opened = await page.waitForFunction(
    () => (window as unknown as { __openedUrls: string[] }).__openedUrls[0] ?? null,
  );
  const message = new URL(String(await opened.jsonValue())).searchParams.get('text') ?? '';
  expect(message).toContain('Crealift atualizado no backend');
  expect(message).toContain('1 x R$ 350,00 = R$ 350,00');
  expect(message).not.toContain('R$ 320,00');
  await expect(byTestId(page, 'whatsapp-checkout-order-number')).toContainText('WA-1001');
});

test('estoque rejeitado pelo backend impede abrir a conversa e mostra o erro', async ({ page }) => {
  await captureConversations(page);
  await addProductToCart(page, 'crealift-creatina-creapure-300g');
  await editCatalogProduct(page);
  await byTestId(page, 'field-inventory.availableQuantity').fill('0');
  await byTestId(page, 'entity-save').click();
  await expect(page.getByText('Alterações salvas.')).toBeVisible();

  await gotoApp(page, '/checkout/whatsapp');
  await byTestId(page, 'checkout-identification-next').click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Estoque insuficiente' }).first(),
  ).toBeVisible();
  expect(
    await page.evaluate(() => (window as unknown as { __openedUrls: string[] }).__openedUrls),
  ).toEqual([]);
  await expect(byTestId(page, 'whatsapp-checkout-order-number')).toHaveCount(0);
});

test('cupom rejeitado não é retirado silenciosamente para abrir o WhatsApp', async ({ page }) => {
  await captureConversations(page);
  await addProductToCart(page, 'crealift-creatina-creapure-300g');
  await gotoApp(page, '/checkout/whatsapp');
  await byTestId(page, 'coupon-input').fill('NAOEXISTE');
  await byTestId(page, 'coupon-submit').click();
  await expect(byTestId(page, 'coupon-error')).toContainText('Cupom não encontrado');
  await byTestId(page, 'checkout-identification-next').click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Cupom não encontrado' }).first(),
  ).toBeVisible();
  expect(
    await page.evaluate(() => (window as unknown as { __openedUrls: string[] }).__openedUrls),
  ).toEqual([]);
  await expect(byTestId(page, 'whatsapp-checkout-order-number')).toHaveCount(0);
});
