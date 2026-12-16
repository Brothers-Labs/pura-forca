import { expect, test } from '@playwright/test';

import { gotoApp, byTestId, login } from './helpers';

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

  test('menu da conta recolhe e abre no celular', async ({ page }) => {
    await login(page, 'cliente@demo.puraforca.com.br');
    const menu = page.getByRole('navigation', { name: 'Minha conta' }).filter({ visible: true });
    const toggle = byTestId(page, 'side-navigation-toggle');

    await expect(toggle).toContainText('Dados pessoais');
    await expect(menu.getByRole('link', { name: 'Endereços' })).toHaveCount(0);

    await toggle.click();
    await menu.getByRole('link', { name: 'Endereços' }).click();
    await expect(page).toHaveURL(/\/minha-conta\/enderecos/);
    await expect(byTestId(page, 'side-navigation-toggle')).toContainText('Endereços');
  });

  test('menu do admin no celular mostra a seção atual e abre os grupos', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/pedidos');
    const menu = page.getByRole('navigation', { name: 'Administração' }).filter({ visible: true });
    const toggle = byTestId(page, 'side-navigation-toggle');

    await expect(toggle).toContainText('Vendas');
    await expect(toggle).toContainText('Pedidos');
    await toggle.click();

    // Only the group of the current page starts open.
    await expect(menu.getByRole('link', { name: 'Pedidos WhatsApp' })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Produtos' })).toHaveCount(0);
    await byTestId(page, 'side-navigation-group-catalogo').filter({ visible: true }).click();
    await menu.getByRole('link', { name: 'Produtos' }).click();
    await expect(page).toHaveURL(/\/admin\/produtos/);
  });
});
