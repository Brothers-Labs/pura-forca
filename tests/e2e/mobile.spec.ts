import { expect, test } from '@playwright/test';

import { gotoApp, byTestId } from './helpers';

test.describe('navegação mobile', () => {
  test('menu lateral, busca e ausência de rolagem horizontal', async ({ page }) => {
    await gotoApp(page, '/');
    await expect(byTestId(page, 'home-screen')).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);

    await page.getByRole('button', { name: 'Abrir menu' }).click();
    await page.getByRole('link', { name: 'Vitaminas' }).last().click();
    await expect(byTestId(page, 'catalog-screen')).toBeVisible();

    await byTestId(page, 'search-input').fill('whey');
    await byTestId(page, 'search-submit').click();
    await expect(byTestId(page, 'results-count')).toContainText('produto');
  });
});
