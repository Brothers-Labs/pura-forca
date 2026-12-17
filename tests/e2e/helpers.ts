import { expect, type Locator, type Page } from '@playwright/test';

/**
 * The router keeps previous screens mounted (hidden), so test ids can repeat in the DOM.
 * Only the visible instance belongs to the current screen.
 */
export function byTestId(page: Page, testId: string): Locator {
  return page.getByTestId(testId).filter({ visible: true });
}

export const DEMO_PASSWORD = 'Demo@1234';
export const DEMO_ADMIN_EMAIL = 'admin@demo.puraforca.com.br';

/** Navigates and waits until React has hydrated the static HTML. */
export async function gotoApp(page: Page, path: string) {
  await page.goto(path);
  await page.waitForSelector('html[data-hydrated="true"]', { state: 'attached' });
}

export async function addProductToCart(page: Page, slug: string) {
  await gotoApp(page, `/produto/${slug}`);
  await expect(byTestId(page, 'product-name')).toBeVisible();
  await byTestId(page, 'add-to-cart').click();
  await expect(byTestId(page, 'drawer-view-cart')).toBeVisible();
}

export async function openCart(page: Page) {
  await gotoApp(page, '/carrinho');
  await expect(byTestId(page, 'cart-screen')).toBeVisible();
}

export async function login(page: Page, email: string) {
  await gotoApp(page, '/entrar');
  await byTestId(page, 'login-email').fill(email);
  await byTestId(page, 'login-password').fill(DEMO_PASSWORD);
  await byTestId(page, 'login-submit').click();
  // Administrators land on the admin dashboard; everyone else on their account.
  await expect(page).toHaveURL(email === DEMO_ADMIN_EMAIL ? /\/admin$/ : /\/minha-conta/);
}

export async function fillCheckoutUntilPayment(page: Page) {
  await byTestId(page, 'checkout-name').fill('Cliente E2E');
  await byTestId(page, 'checkout-email').fill('cliente.e2e@example.com');
  await byTestId(page, 'checkout-phone').fill('11999990000');
  await byTestId(page, 'checkout-cpf').fill('52998224725');
  await byTestId(page, 'checkout-identification-next').click();

  await byTestId(page, 'address-postal-code').fill('01310100');
  await byTestId(page, 'address-street').fill('Avenida Paulista');
  await byTestId(page, 'address-number').fill('1000');
  await byTestId(page, 'address-neighborhood').fill('Bela Vista');
  await byTestId(page, 'address-city').fill('São Paulo');
  await byTestId(page, 'address-state').fill('SP');
  await byTestId(page, 'checkout-address-next').click();

  await byTestId(page, 'shipping-option-shipping_standard').click();
  await byTestId(page, 'checkout-shipping-next').click();
}
