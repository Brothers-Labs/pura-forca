import { expect, test } from '@playwright/test';

import { gotoApp, byTestId, login } from './helpers';

test.describe('acesso e administração', () => {
  test('menu lateral destaca a seção atual em cada tipo de login', async ({ page }) => {
    const activeLink = () => page.locator('a[aria-current="page"]').filter({ visible: true });

    await login(page, 'cliente@demo.puraforca.com.br');
    await gotoApp(page, '/minha-conta/pedidos');
    await expect(activeLink()).toHaveText('Meus pedidos');

    await login(page, 'parceiro@demo.puraforca.com.br');
    await gotoApp(page, '/parceiros/painel/extrato');
    await expect(activeLink()).toHaveText('Extrato e carteira');

    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/estoque');
    await expect(activeLink()).toHaveText('Estoque');
    const adminMenu = page
      .getByRole('navigation', { name: 'Administração' })
      .filter({ visible: true });
    // Groups collapse: only the one holding the current page starts open.
    await expect(adminMenu.getByRole('link', { name: 'Pedidos', exact: true })).toHaveCount(0);
    await byTestId(page, 'side-navigation-group-vendas').filter({ visible: true }).click();
    await adminMenu.getByRole('link', { name: 'Pedidos', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/pedidos/);
    await expect(activeLink()).toHaveText('Pedidos');
  });

  test('admin entra direto no Dashboard', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible();
  });

  test('admin usa o mesmo menu na administração e em Minha conta', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/minha-conta');
    const accountMenu = page
      .getByRole('navigation', { name: 'Minha conta' })
      .filter({ visible: true });

    // On the account page the account group is open and the admin areas are one tap away.
    await expect(accountMenu.getByRole('link', { name: 'Dashboard' })).toBeVisible();
    await expect(accountMenu.getByRole('link', { name: 'Dados pessoais' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await byTestId(page, 'side-navigation-group-parceiros').filter({ visible: true }).click();
    await accountMenu.getByRole('link', { name: 'Comissões' }).click();
    await expect(page).toHaveURL(/\/admin\/comissoes/);

    // The personal account closes the admin menu.
    const adminMenu = page
      .getByRole('navigation', { name: 'Administração' })
      .filter({ visible: true });
    await byTestId(page, 'side-navigation-group-minha-conta').filter({ visible: true }).click();
    await adminMenu.getByRole('link', { name: 'Meus pedidos' }).click();
    await expect(page).toHaveURL(/\/minha-conta\/pedidos/);
  });

  test('área do cliente exige login', async ({ page }) => {
    await gotoApp(page, '/minha-conta');
    await expect(page).toHaveURL(/\/entrar/);
  });

  test('cliente não acessa a administração', async ({ page }) => {
    await login(page, 'cliente@demo.puraforca.com.br');
    await expect(page).toHaveURL(/\/minha-conta/);
    await gotoApp(page, '/admin');
    await expect(page.getByText('Acesso não autorizado')).toBeVisible();
  });

  test('listagens do admin ocupam toda a largura do card', async ({ page, isMobile }) => {
    test.skip(isMobile, 'No celular a listagem vira cartões (ver admin-usability.spec.ts).');
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/marcas');
    await expect(page.getByRole('button', { name: 'Nova marca' })).toBeVisible();

    const table = page.getByRole('table').filter({ visible: true });
    await expect(table).toBeVisible();
    const widths = await table.evaluate((element) => {
      // ScrollView renders the scroll area, then its content container, then the table.
      const scrollArea = element.parentElement?.parentElement;
      return {
        table: element.getBoundingClientRect().width,
        card: scrollArea?.clientWidth ?? 0,
      };
    });
    expect(widths.card).toBeGreaterThan(0);
    expect(widths.table).toBeGreaterThanOrEqual(widths.card - 1);
  });

  test('ligações por ID são escolhidas pelo nome em uma lista com busca', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/produtos');
    await byTestId(page, 'actions-prd_001').click();
    await byTestId(page, 'edit-prd_001').click();

    const category = byTestId(page, 'field-categoryId');
    await expect(category).toContainText('Creatina');
    await expect(byTestId(page, 'field-brandId')).toContainText('Essential Nutrition');
    await expect(byTestId(page, 'field-manufacturerId')).not.toContainText('manufacturer_');

    await category.click();
    await byTestId(page, 'field-categoryId-search').fill('whey');
    await expect(byTestId(page, 'field-categoryId-option-cat_creatina')).toHaveCount(0);
    await byTestId(page, 'field-categoryId-option-cat_whey_protein').click();
    await expect(category).toContainText('Whey Protein');

    await byTestId(page, 'entity-save').click();
    await expect(page.getByText('Alterações salvas.')).toBeVisible();
    await byTestId(page, 'actions-prd_001').click();
    await byTestId(page, 'edit-prd_001').click();
    await expect(byTestId(page, 'field-categoryId')).toContainText('Whey Protein');
  });

  test('modalidades autorizadas do parceiro são um select múltiplo', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/parceiros');
    await byTestId(page, 'actions-partner_003').click();
    await byTestId(page, 'edit-partner_003').click();

    const models = byTestId(page, 'field-allowedBenefitModels');
    await expect(models).toHaveText(/Crédito para compras/);
    await models.click();
    await byTestId(page, 'field-allowedBenefitModels-option-commission').click();
    await byTestId(page, 'field-allowedBenefitModels-done').click();
    await expect(models).toHaveText(/Crédito para compras, Comissão financeira/);

    await byTestId(page, 'entity-save').click();
    await expect(page.getByText('Alterações salvas.')).toBeVisible();
    await byTestId(page, 'actions-partner_003').click();
    await byTestId(page, 'edit-partner_003').click();
    await expect(byTestId(page, 'field-allowedBenefitModels')).toHaveText(
      /Crédito para compras, Comissão financeira/,
    );
  });

  test('modalidade vigente do parceiro precisa estar entre as autorizadas', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/parceiros');
    await byTestId(page, 'actions-partner_003').click();
    await byTestId(page, 'edit-partner_003').click();

    await byTestId(page, 'field-allowedBenefitModels').click();
    await byTestId(page, 'field-allowedBenefitModels-option-commission').click();
    await byTestId(page, 'field-allowedBenefitModels-option-store_credit').click();
    await byTestId(page, 'field-allowedBenefitModels-done').click();
    await byTestId(page, 'entity-save').click();

    await expect(
      page
        .getByText('A modalidade vigente precisa estar entre as modalidades autorizadas.')
        .first(),
    ).toBeVisible();
  });

  test('alteração administrativa de produto reflete na loja', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/produtos');
    await byTestId(page, 'actions-prd_001').click();
    await byTestId(page, 'edit-prd_001').click();
    const nameField = byTestId(page, 'field-name');
    await nameField.fill('Crealift Creatina Creapure 300g Edição E2E');
    await byTestId(page, 'entity-save').click();
    await expect(page.getByText('Alterações salvas.')).toBeVisible();

    await gotoApp(page, '/produto/crealift-creatina-creapure-300g');
    await expect(byTestId(page, 'product-name')).toHaveText(
      'Crealift Creatina Creapure 300g Edição E2E',
    );
  });
});
