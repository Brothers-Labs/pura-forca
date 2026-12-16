import { expect, test, type Page } from '@playwright/test';

import { byTestId, gotoApp, login } from './helpers';

function parsePrice(text: string | null): number {
  return Number((text ?? '').replace(/[^\d,]/g, '').replace(',', '.'));
}

async function priceOfRow(page: Page, rowIndex: number): Promise<number> {
  // Row 0 is the header; the price is the third column of the products list.
  const cell = page
    .getByRole('row')
    .nth(rowIndex + 1)
    .getByRole('cell')
    .nth(2);
  return parsePrice(await cell.textContent());
}

test.describe('usabilidade do admin', () => {
  test('listagem busca e pagina', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/produtos');

    const pagination = byTestId(page, 'data-table-pagination');
    await expect(pagination).toContainText('1–20 de 41');
    await byTestId(page, 'data-table-next').click();
    await expect(pagination).toContainText('21–40 de 41');
    await byTestId(page, 'data-table-next').click();
    await expect(pagination).toContainText('41–41 de 41');
    await expect(byTestId(page, 'data-table-next')).toBeDisabled();

    // Searching ignores accents and case, and goes back to the first page.
    await byTestId(page, 'data-table-search').fill('CREALIFT');
    await expect(byTestId(page, 'actions-prd_001')).toBeVisible();
    await expect(pagination).toHaveCount(0);
    await byTestId(page, 'data-table-search').fill('produto inexistente');
    await expect(byTestId(page, 'data-table-no-results')).toBeVisible();
  });

  test('listagem ordena pela coluna', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/produtos');

    const priceHeader = page.getByRole('columnheader').nth(2);
    await byTestId(page, 'data-table-sort-2').click();
    await expect(priceHeader).toHaveAttribute('aria-sort', 'ascending');
    expect(await priceOfRow(page, 0)).toBeLessThanOrEqual(await priceOfRow(page, 1));

    await byTestId(page, 'data-table-sort-2').click();
    await expect(priceHeader).toHaveAttribute('aria-sort', 'descending');
    expect(await priceOfRow(page, 0)).toBeGreaterThanOrEqual(await priceOfRow(page, 1));
  });

  test('filtro rápido e ordenação ficam na URL e sobrevivem ao recarregar', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/produtos');

    const lowStock = byTestId(page, 'data-table-filter-estoque-baixo');
    const count = Number(/\((\d+)\)/.exec((await lowStock.textContent()) ?? '')?.[1]);
    expect(count).toBeGreaterThan(0);
    await lowStock.click();
    await expect(page).toHaveURL(/filtro=estoque-baixo/);
    // Header row plus one row per product in the filter.
    await expect(page.getByRole('row')).toHaveCount(count + 1);

    await byTestId(page, 'data-table-sort-3').click();
    await expect(page).toHaveURL(/ordem=estoque/);

    await page.reload();
    await page.waitForSelector('html[data-hydrated="true"]', { state: 'attached' });
    await expect(page.getByRole('row')).toHaveCount(count + 1);
    await expect(page.getByRole('columnheader').nth(3)).toHaveAttribute('aria-sort', 'ascending');

    await byTestId(page, 'data-table-filter-all').click();
    await expect(page).not.toHaveURL(/filtro=/);
    await expect(byTestId(page, 'data-table-pagination')).toContainText('1–20 de 41');
  });

  test('busca e página abrem pelo link e sobrevivem ao recarregar', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/produtos?busca=crealift&ordem=-preco');
    await expect(byTestId(page, 'data-table-search')).toHaveValue('crealift');
    await expect(byTestId(page, 'actions-prd_001')).toBeVisible();
    await expect(page.getByRole('columnheader').nth(2)).toHaveAttribute('aria-sort', 'descending');

    // Typing key by key keeps every character while the URL follows the field.
    await byTestId(page, 'data-table-search').clear();
    await byTestId(page, 'data-table-search').pressSequentially('whey protein');
    await expect(byTestId(page, 'data-table-search')).toHaveValue('whey protein');
    await expect(page).toHaveURL(/busca=whey(\+|%20)protein/);

    await byTestId(page, 'data-table-search').clear();
    await byTestId(page, 'data-table-next').click();
    await expect(page).toHaveURL(/pagina=2/);
    await page.reload();
    await page.waitForSelector('html[data-hydrated="true"]', { state: 'attached' });
    await expect(byTestId(page, 'data-table-pagination')).toContainText('21–40 de 41');
  });

  test('botão salvar fica à vista em formulários longos', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/produtos');
    await byTestId(page, 'actions-prd_001').click();
    await byTestId(page, 'edit-prd_001').click();

    // The last section is below the fold, yet Save is on screen without scrolling.
    await expect(page.getByText('Título SEO', { exact: true })).not.toBeInViewport();
    await expect(byTestId(page, 'entity-save')).toBeInViewport();
    await byTestId(page, 'field-name').fill('Crealift Creatina Creapure 300g (editado)');
    await byTestId(page, 'entity-save').click();
    await expect(page.getByText('Alterações salvas.')).toBeVisible();
  });

  test('campo de referência escolhe pelo teclado e cadastra sem sair do formulário', async ({
    page,
  }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/produtos');
    await byTestId(page, 'actions-prd_001').click();
    await byTestId(page, 'edit-prd_001').click();

    // Typing highlights the first match; Enter picks it.
    await byTestId(page, 'field-categoryId').click();
    await byTestId(page, 'field-categoryId-search').fill('whey');
    await byTestId(page, 'field-categoryId-search').press('Enter');
    await expect(byTestId(page, 'field-categoryId')).toContainText('Whey');

    // A missing manufacturer is registered from the field and linked right away.
    await byTestId(page, 'field-manufacturerId').click();
    await byTestId(page, 'field-manufacturerId-create').click();
    const dialog = page.getByRole('dialog').filter({ hasText: 'Novo fabricante' });
    await dialog.getByTestId('field-name').fill('Fabricante Teste E2E');
    await dialog.getByTestId('entity-save').click();
    await expect(page.getByText('Cadastro salvo.')).toBeVisible();
    await expect(byTestId(page, 'field-manufacturerId')).toContainText('Fabricante Teste E2E');

    await byTestId(page, 'entity-save').click();
    await expect(page.getByText('Alterações salvas.')).toBeVisible();
    await gotoApp(page, '/admin/fabricantes');
    await expect(page.getByText('Fabricante Teste E2E')).toBeVisible();
  });

  test('formulário avisa sobre alterações não salvas', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/marcas');
    await page.getByRole('button', { name: 'Nova marca' }).click();
    await expect(byTestId(page, 'entity-form-dirty')).toHaveCount(0);

    await byTestId(page, 'field-name').fill('Marca em edição');
    await expect(byTestId(page, 'entity-form-dirty')).toBeVisible();

    // Cancelling asks first; keeping the edits leaves the form as it was.
    await byTestId(page, 'entity-cancel').click();
    const confirm = page.getByRole('dialog').filter({ hasText: 'Descartar alterações?' });
    await confirm.getByRole('button', { name: 'Cancelar' }).click();
    await expect(byTestId(page, 'field-name')).toHaveValue('Marca em edição');

    await byTestId(page, 'entity-cancel').click();
    await confirm.getByRole('button', { name: 'Descartar' }).click();
    await expect(byTestId(page, 'entity-save')).toHaveCount(0);
  });

  test('menu interno pede confirmação antes de sair com alterações não salvas', async ({
    page,
  }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/marcas');
    await page.getByRole('button', { name: 'Nova marca' }).click();
    await byTestId(page, 'field-name').fill('Marca em edição');

    const menu = page.getByRole('navigation', { name: 'Administração' }).filter({ visible: true });
    const leaveDialog = page.getByRole('dialog', { name: 'Sair sem salvar?' });

    // Staying keeps the page and the edits.
    await menu.getByRole('link', { name: 'Fabricantes' }).click();
    await expect(leaveDialog).toBeVisible();
    await leaveDialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(page).toHaveURL(/\/admin\/marcas$/);
    await expect(byTestId(page, 'field-name')).toHaveValue('Marca em edição');

    await menu.getByRole('link', { name: 'Fabricantes' }).click();
    await leaveDialog.getByRole('button', { name: 'Sair sem salvar' }).click();
    await expect(page).toHaveURL(/\/admin\/fabricantes$/);

    // Nothing is unsaved on the new page, so the menu navigates right away.
    await menu.getByRole('link', { name: 'Marcas', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/marcas$/);
    await expect(leaveDialog).toHaveCount(0);
  });

  test('logo do cabeçalho pede confirmação antes de sair com alterações não salvas', async ({
    page,
  }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/marcas');
    await page.evaluate(() => {
      document.documentElement.dataset.e2eDocument = 'kept';
    });
    await page.getByRole('button', { name: 'Nova marca' }).click();
    await byTestId(page, 'field-name').fill('Marca em edição');

    const homeLink = page.getByRole('link', { name: 'Pura Força Suplementos — página inicial' });
    const leaveDialog = page.getByRole('dialog', { name: 'Sair sem salvar?' });

    await homeLink.click();
    await expect(leaveDialog).toBeVisible();
    await leaveDialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(page).toHaveURL(/\/admin\/marcas$/);
    await expect(byTestId(page, 'field-name')).toHaveValue('Marca em edição');

    await homeLink.click();
    await leaveDialog.getByRole('button', { name: 'Sair sem salvar' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('html[data-e2e-document="kept"]')).toHaveCount(1);
  });

  test('botão voltar do navegador pede confirmação com alterações não salvas', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/fabricantes');
    // A mark on the document proves the menu navigates inside the app instead of reloading it.
    await page.evaluate(() => {
      document.documentElement.dataset.e2eDocument = 'kept';
    });
    const sameDocument = page.locator('html[data-e2e-document="kept"]');
    const menu = page.getByRole('navigation', { name: 'Administração' }).filter({ visible: true });
    await menu.getByRole('link', { name: 'Marcas', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/marcas$/);
    await expect(sameDocument).toHaveCount(1);
    await page.getByRole('button', { name: 'Nova marca' }).click();
    await byTestId(page, 'field-name').fill('Marca em edição');

    const leaveDialog = page.getByRole('dialog', { name: 'Sair sem salvar?' });
    const pressBrowserBack = () => page.evaluate(() => window.history.back());

    // Staying returns to the page that holds the edits.
    await pressBrowserBack();
    await expect(leaveDialog).toBeVisible();
    await leaveDialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(page).toHaveURL(/\/admin\/marcas$/);
    await expect(byTestId(page, 'field-name')).toHaveValue('Marca em edição');

    await pressBrowserBack();
    await leaveDialog.getByRole('button', { name: 'Sair sem salvar' }).click();
    await expect(page).toHaveURL(/\/admin\/fabricantes$/);
    await expect(page.getByRole('heading', { name: 'Fabricantes', level: 1 })).toBeVisible();

    // With nothing unsaved, the history moves freely again.
    await page.evaluate(() => window.history.forward());
    await expect(page).toHaveURL(/\/admin\/marcas$/);
    await expect(leaveDialog).toHaveCount(0);
    await expect(sameDocument).toHaveCount(1);
  });

  test('menu lembra os grupos abertos depois de recarregar', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin');
    const menu = page.getByRole('navigation', { name: 'Administração' }).filter({ visible: true });
    const openMenuOnSmallScreens = async () => {
      const toggle = byTestId(page, 'side-navigation-toggle').filter({ visible: true });
      if ((await toggle.count()) > 0) await toggle.click();
    };

    await openMenuOnSmallScreens();
    await expect(menu.getByRole('link', { name: 'Pedidos', exact: true })).toHaveCount(0);
    await byTestId(page, 'side-navigation-group-vendas').filter({ visible: true }).click();
    await expect(menu.getByRole('link', { name: 'Pedidos', exact: true })).toBeVisible();

    await page.reload();
    await openMenuOnSmallScreens();
    await expect(menu.getByRole('link', { name: 'Pedidos', exact: true })).toBeVisible();
  });
});
