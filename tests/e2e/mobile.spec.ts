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

  test('listagem do admin no celular vira cartões ordenáveis e abre o formulário à vista', async ({
    page,
  }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/produtos');
    await expect(byTestId(page, 'data-table-cards')).toBeVisible();
    await expect(page.getByRole('table')).toHaveCount(0);

    // Cards carry their own checkbox; the batch bar works the same as on wide screens.
    await page
      .getByRole('checkbox', { name: /^Selecionar / })
      .nth(1)
      .click();
    const batchBar = byTestId(page, 'data-table-batch-bar');
    await expect(batchBar).toContainText('1 selecionado');
    await byTestId(page, 'data-table-clear-selection').click();
    await expect(batchBar).toHaveCount(0);

    const priceChip = byTestId(page, 'data-table-mobile-sort-2');
    await priceChip.click();
    await expect(priceChip).toContainText('↑');
    await priceChip.click();
    await expect(priceChip).toContainText('↓');

    // The form opens above the list; editing the last card must bring it into view.
    const lastActions = page.locator('[data-testid^="actions-"]').filter({ visible: true }).last();
    const actionsTestId = (await lastActions.getAttribute('data-testid')) ?? '';
    await lastActions.click();
    await byTestId(page, actionsTestId.replace('actions-', 'edit-')).click();
    await expect(byTestId(page, 'field-name')).toBeInViewport();
  });

  test('dashboard do admin mostra duas métricas por linha no celular', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin');

    const awaiting = await page.getByText('Aguardando pagamento', { exact: true }).boundingBox();
    const whatsApp = await page.getByText('WhatsApp em aberto', { exact: true }).boundingBox();
    expect(awaiting).not.toBeNull();
    expect(whatsApp).not.toBeNull();
    expect(Math.abs((awaiting?.y ?? 0) - (whatsApp?.y ?? 0))).toBeLessThan(2);
  });
});
