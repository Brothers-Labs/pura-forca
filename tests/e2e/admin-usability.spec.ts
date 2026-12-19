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

    // The first header is the selection column.
    const priceHeader = page.getByRole('columnheader').nth(3);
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
    await expect(page.getByRole('columnheader').nth(4)).toHaveAttribute('aria-sort', 'ascending');

    await byTestId(page, 'data-table-filter-all').click();
    await expect(page).not.toHaveURL(/filtro=/);
    await expect(byTestId(page, 'data-table-pagination')).toContainText('1–20 de 41');
  });

  test('busca e página abrem pelo link e sobrevivem ao recarregar', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/produtos?busca=crealift&ordem=-preco');
    await expect(byTestId(page, 'data-table-search')).toHaveValue('crealift');
    await expect(byTestId(page, 'actions-prd_001')).toBeVisible();
    await expect(page.getByRole('columnheader').nth(3)).toHaveAttribute('aria-sort', 'descending');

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
    // The options load with the form; Enter needs the highlighted match to be listed.
    await expect(page.getByRole('option', { name: /Whey/ }).first()).toBeVisible();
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

  test('salvar valida o formulário e leva ao primeiro campo com erro', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/marcas');
    await page.getByRole('button', { name: 'Nova marca' }).click();
    // Letters never reach a number field.
    await byTestId(page, 'field-position').fill('abc');
    await expect(byTestId(page, 'field-position')).toHaveValue('');
    await byTestId(page, 'entity-save').click();

    // Nothing is sent: every problem shows on its field and the first one gets the focus.
    const summary = byTestId(page, 'entity-form-errors');
    await expect(summary).toContainText(
      'Revise os campos destacados: 3 campos precisam de ajuste.',
    );
    const name = byTestId(page, 'field-name');
    await expect(name).toBeFocused();
    await expect(name).toBeInViewport();
    await expect(name).toHaveAttribute('aria-invalid', 'true');

    // Once shown, the messages follow the edits.
    await name.fill('Marca Validada');
    await expect(name).toHaveAttribute('aria-invalid', 'false');
    await expect(summary).toContainText('2 campos precisam de ajuste.');
    await byTestId(page, 'field-slug').fill('Marca Validada');
    await expect(page.getByText('Use apenas letras minúsculas, números e hífens.')).toBeVisible();

    await byTestId(page, 'field-slug').fill('marca-validada');
    await byTestId(page, 'field-position').fill('5');
    await byTestId(page, 'field-manufacturerId').click();
    await byTestId(page, 'field-manufacturerId-search').fill('Nutra Gold');
    // The reference query is asynchronous; Enter only selects a listed result.
    await expect(page.getByRole('option', { name: 'Nutra Gold', exact: true })).toBeVisible();
    await byTestId(page, 'field-manufacturerId-search').press('Enter');
    await expect(byTestId(page, 'field-manufacturerId')).toContainText('Nutra Gold');
    await expect(summary).toHaveCount(0);
    await byTestId(page, 'entity-save').click();
    await expect(page.getByText('Alterações salvas.')).toBeVisible();
    await expect(page.getByText('Marca Validada')).toBeVisible();
  });

  test('campos de valor e de número aceitam só dígitos', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/produtos');
    await page.getByRole('button', { name: 'Novo produto' }).click();

    // Amounts fill from the cents up, as on a card machine.
    const price = byTestId(page, 'field-pricing.priceInCents');
    await price.fill('');
    await price.pressSequentially('14990');
    await expect(price).toHaveValue('R$ 149,90');
    await price.press('Backspace');
    await expect(price).toHaveValue('R$ 14,99');
    await price.fill('123456');
    await expect(price).toHaveValue('R$ 1.234,56');

    const width = byTestId(page, 'field-dimensions.widthInCm');
    await width.fill('');
    await width.pressSequentially('10esfsef');
    await expect(width).toHaveValue('10');
  });

  test('campos de data usam máscara e calendário', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-16T15:00:00.000Z'));
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/cupons');
    await page.getByRole('button', { name: 'Novo cupom' }).click();

    const startsAt = byTestId(page, 'field-startsAt');
    await startsAt.pressSequentially('16122026');
    await expect(startsAt).toHaveValue('16/12/2026');

    // The calendar opens on the current month and fills the field with the chosen day.
    await byTestId(page, 'field-expiresAt-open-calendar').click();
    const calendar = page.getByRole('dialog', { name: 'Expiração' });
    await expect(calendar.getByText('Dezembro de 2026')).toBeVisible();
    await byTestId(page, 'field-expiresAt-next-month').click();
    await expect(calendar.getByText('Janeiro de 2027')).toBeVisible();
    await byTestId(page, 'field-expiresAt-day-15').click();
    await expect(calendar).toHaveCount(0);
    await expect(byTestId(page, 'field-expiresAt')).toHaveValue('15/01/2027');

    // A day that does not exist is reported on its field.
    await startsAt.fill('31/02/2027');
    await byTestId(page, 'entity-save').click();
    await expect(page.getByText('Informe uma data válida (DD/MM/AAAA).')).toBeVisible();
  });

  test('dashboard compara o período escolhido com o anterior', async ({ page }) => {
    // 18/11/2026, 12:00 in São Paulo: the demo order PF-100489 (15/11) falls in the last 7 days.
    await page.clock.setFixedTime(new Date('2026-11-18T15:00:00.000Z'));
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin');

    const performance = byTestId(page, 'dashboard-period');
    await expect(page.getByText('Comparado com os 7 dias anteriores.')).toBeVisible();
    await expect(performance).toContainText('R$ 149,40');
    await expect(performance).toContainText('Sem base anterior');

    await byTestId(page, 'dashboard-period-hoje').click();
    await expect(page).toHaveURL(/\/admin\?periodo=hoje$/);
    await expect(page.getByText('Comparado com ontem até este horário.')).toBeVisible();
    await expect(performance).toContainText('R$ 0,00');
    await expect(performance).not.toContainText('Sem base anterior');

    // The period is part of the link, so reloading keeps it.
    await page.reload();
    await expect(page.getByText('Comparado com ontem até este horário.')).toBeVisible();
  });

  test('ações em lote ativam e desativam os registros selecionados', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/produtos?busca=creatina');
    const inactiveFilter = byTestId(page, 'data-table-filter-inativos');
    await expect(inactiveFilter).toContainText('(0)');

    await byTestId(page, 'data-table-select-page').click();
    const bar = byTestId(page, 'data-table-batch-bar');
    const selectedLabel = (await bar.getByText(/selecionados?$/).textContent()) ?? '';
    const selectedCount = Number.parseInt(selectedLabel, 10);
    expect(selectedCount).toBeGreaterThan(1);

    await byTestId(page, 'data-table-batch-desativar').click();
    await expect(page.getByText(`${selectedCount} registros desativados.`)).toBeVisible();
    await expect(bar).toHaveCount(0);
    await expect(inactiveFilter).toContainText(`(${selectedCount})`);

    await inactiveFilter.click();
    await byTestId(page, 'data-table-select-page').click();
    await byTestId(page, 'data-table-batch-ativar').click();
    await expect(page.getByText(`${selectedCount} registros ativados.`)).toBeVisible();
    await expect(inactiveFilter).toContainText('(0)');
  });

  test('exclusão em lote pede confirmação e respeita a seleção', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/marcas');
    const bar = byTestId(page, 'data-table-batch-bar');

    await byTestId(page, 'data-table-select-page').click();
    await expect(bar).toContainText('3 selecionados');
    await byTestId(page, 'data-table-batch-excluir').click();
    const confirm = page.getByRole('dialog', { name: 'Excluir 3 registros?' });
    await confirm.getByRole('button', { name: 'Cancelar' }).click();
    await expect(bar).toContainText('3 selecionados');
    await byTestId(page, 'data-table-clear-selection').click();
    await expect(bar).toHaveCount(0);

    await page.getByRole('checkbox', { name: 'Selecionar True' }).click();
    await expect(bar).toContainText('1 selecionado');
    await byTestId(page, 'data-table-batch-excluir').click();
    await page
      .getByRole('dialog', { name: 'Excluir 1 registro?' })
      .getByRole('button', { name: 'Excluir' })
      .click();
    await expect(page.getByText('1 registro excluído.')).toBeVisible();
    await expect(page.getByRole('cell', { name: 'True', exact: true })).toHaveCount(0);
    await expect(page.getByText('Essential Nutrition')).toBeVisible();
  });

  test('exporta a lista filtrada ou a seleção em CSV', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/marcas');

    // Reads the generated file in the page, as bytes, so the byte order mark can be checked.
    const captureNextFile = () =>
      page.evaluate(
        () =>
          new Promise<string>((resolve) => {
            const createObjectURL = URL.createObjectURL.bind(URL);
            URL.createObjectURL = (blob: Blob) => {
              URL.createObjectURL = createObjectURL;
              void blob
                .arrayBuffer()
                .then((bytes) =>
                  resolve(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)),
                );
              return createObjectURL(blob);
            };
          }),
      );
    const readExport = async () => {
      const content = captureNextFile();
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        byTestId(page, 'data-table-export').click(),
      ]);
      return { fileName: download.suggestedFilename(), lines: (await content).split('\r\n') };
    };

    const full = await readExport();
    expect(full.fileName).toMatch(/^marcas-\d{4}-\d{2}-\d{2}\.csv$/);
    // The byte order mark lets spreadsheets read the accents as UTF-8.
    expect(full.lines[0]).toBe('﻿Nome;Slug;Destaque');
    expect(full.lines).toHaveLength(4);
    expect(full.lines).toContain('Nutra Gold;nutra-gold;Sim');
    await expect(page.getByText('3 registros exportados.')).toBeVisible();

    await page.getByRole('checkbox', { name: 'Selecionar Nutra Gold' }).click();
    await expect(byTestId(page, 'data-table-export')).toContainText('Exportar selecionados (1)');
    const selected = await readExport();
    expect(selected.lines).toEqual(['﻿Nome;Slug;Destaque', 'Nutra Gold;nutra-gold;Sim']);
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
