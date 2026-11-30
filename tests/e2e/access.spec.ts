import { expect, test } from '@playwright/test';

import { gotoApp, byTestId, login } from './helpers';

test.describe('acesso e administração', () => {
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

  test('alteração administrativa de produto reflete na loja', async ({ page }) => {
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/produtos');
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
