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

  test('listagem ordena pela coluna', async ({ page, isMobile }) => {
    test.skip(isMobile, 'No celular a listagem vira cartões, sem cabeçalho de colunas.');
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

  test('no celular cada registro vira um cartão com as ações', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Layout exclusivo do celular.');
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/parceiros');

    await expect(byTestId(page, 'data-table-cards')).toBeVisible();
    await expect(page.getByRole('table')).toHaveCount(0);
    await byTestId(page, 'actions-partner_003').click();
    await expect(byTestId(page, 'edit-partner_003')).toBeVisible();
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
