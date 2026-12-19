import { expect, test } from '@playwright/test';

import {
  gotoApp,
  byTestId,
  addProductToCart,
  fillCheckoutUntilPayment,
  login,
  openCart,
} from './helpers';

test.describe('fluxo de compra', () => {
  test('home → catálogo → produto → carrinho → cupom → frete → checkout → pedido', async ({
    page,
  }) => {
    await gotoApp(page, '/');
    await expect(byTestId(page, 'home-screen')).toBeVisible();

    await page.getByRole('link', { name: 'Creatina', exact: true }).first().click();
    await expect(byTestId(page, 'catalog-screen')).toBeVisible();
    await expect(byTestId(page, 'product-card-crealift-creatina-creapure-300g')).toBeVisible();

    await addProductToCart(page, 'crealift-creatina-creapure-300g');
    await byTestId(page, 'drawer-view-cart').click();
    await expect(byTestId(page, 'cart-item-crealift-creatina-creapure-300g')).toBeVisible();

    await byTestId(page, 'coupon-input').fill('CREATINA20');
    await byTestId(page, 'coupon-submit').click();
    await expect(byTestId(page, 'coupon-applied')).toContainText('Desconto de R$ 20,00');

    await byTestId(page, 'shipping-postal-code').fill('01310100');
    await byTestId(page, 'shipping-calculate').click();
    await byTestId(page, 'shipping-option-shipping_standard').click();

    // The store sells only through WhatsApp: the cart offers no online checkout, which the mock
    // mode still serves by its address.
    await expect(byTestId(page, 'cart-checkout')).toHaveCount(0);
    await expect(byTestId(page, 'cart-whatsapp-checkout')).toBeVisible();
    await gotoApp(page, '/checkout');
    await expect(byTestId(page, 'checkout-screen')).toBeVisible();
    await fillCheckoutUntilPayment(page);

    await byTestId(page, 'payment-pix').click();
    await byTestId(page, 'checkout-payment-next').click();
    await byTestId(page, 'checkout-confirm').click();

    await expect(byTestId(page, 'checkout-confirmation')).toBeVisible();
    const orderNumber = (await byTestId(page, 'order-number').textContent()) ?? '';
    expect(orderNumber).toMatch(/^PF-\d+$/);
    await expect(byTestId(page, 'payment-code')).toContainText('DEMONSTRACAO');

    await byTestId(page, 'view-order').click();
    await byTestId(page, 'track-email').fill('cliente.e2e@example.com');
    await byTestId(page, 'track-submit').click();
    // The confirmation screen stays mounted (hidden) in the stack and shows the same text.
    await expect(page.getByText(`Pedido ${orderNumber}`).filter({ visible: true })).toBeVisible();
  });

  test('carrinho vazio', async ({ page }) => {
    await openCart(page);
    await expect(page.getByText('Seu carrinho está vazio')).toBeVisible();
  });

  test('cupom inválido exibe mensagem clara', async ({ page }) => {
    await addProductToCart(page, 'crealift-creatina-creapure-300g');
    await openCart(page);
    await byTestId(page, 'coupon-input').fill('NAOEXISTE');
    await byTestId(page, 'coupon-submit').click();
    await expect(byTestId(page, 'coupon-error')).toContainText('Cupom não encontrado');
  });

  test('cupom do WhatsApp aplicado no carrinho chega à mensagem do pedido', async ({ page }) => {
    await page.addInitScript(() => {
      const openedUrls: string[] = [];
      Object.assign(window, { __openedUrls: openedUrls });
      window.open = (url) => {
        openedUrls.push(String(url));
        return null;
      };
    });
    await addProductToCart(page, 'crealift-creatina-creapure-300g');
    await openCart(page);
    await byTestId(page, 'coupon-input').fill('WHATSAPP-AMIGOS');
    await byTestId(page, 'coupon-submit').click();
    await expect(byTestId(page, 'coupon-applied')).toContainText('Desconto de R$ 32,00');

    await byTestId(page, 'cart-whatsapp-checkout').click();
    await expect(byTestId(page, 'whatsapp-checkout-screen')).toBeVisible();
    await expect(byTestId(page, 'coupon-applied')).toContainText('Desconto de R$ 32,00');
    await byTestId(page, 'checkout-name').fill('Cliente Cupom');
    await byTestId(page, 'checkout-phone').fill('11999990000');
    await byTestId(page, 'checkout-identification-next').click();

    const openedUrl = await page.waitForFunction(() => {
      const urls = (window as unknown as { __openedUrls: string[] }).__openedUrls;
      return urls[0] ?? null;
    });
    const message = new URL(String(await openedUrl.jsonValue())).searchParams.get('text') ?? '';
    expect(message).toContain('*Cupom WHATSAPP-AMIGOS:* - R$ 32,00');
  });

  test('cupom exclusivo do WhatsApp é recusado no checkout online', async ({ page }) => {
    await addProductToCart(page, 'crealift-creatina-creapure-300g');
    await openCart(page);
    await byTestId(page, 'coupon-input').fill('WHATSAPP-AMIGOS');
    await byTestId(page, 'coupon-submit').click();
    await expect(byTestId(page, 'coupon-applied')).toContainText('Desconto de R$ 32,00');

    // The online checkout, still served by its address in Mock Mode, validates for the site.
    await gotoApp(page, '/checkout');
    await expect(byTestId(page, 'coupon-error').filter({ visible: true })).toContainText(
      'Este cupom é válido somente para compras pelo WhatsApp.',
    );
  });

  test('produto indisponível não pode ser comprado', async ({ page }) => {
    await gotoApp(page, '/produto/red-berry-whey-frutas-vermelhas-450g');
    await expect(byTestId(page, 'add-to-cart')).toBeDisabled();
  });

  test('erro de frete simulado', async ({ page }) => {
    await addProductToCart(page, 'crealift-creatina-creapure-300g');
    await openCart(page);
    await byTestId(page, 'shipping-postal-code').fill('00000000');
    await byTestId(page, 'shipping-calculate').click();
    await expect(byTestId(page, 'shipping-error')).toContainText('frete');
  });

  test('pagamento recusado mantém o cliente no checkout', async ({ page }) => {
    await addProductToCart(page, 'crealift-creatina-creapure-300g');
    await gotoApp(page, '/checkout');
    await fillCheckoutUntilPayment(page);
    await byTestId(page, 'payment-credit_card').click();
    await byTestId(page, 'card-holder').fill('RECUSADO');
    await byTestId(page, 'card-number').fill('4111111111111111');
    await byTestId(page, 'card-expiry').fill('1230');
    await byTestId(page, 'card-cvv').fill('123');
    await byTestId(page, 'checkout-payment-next').click();
    await byTestId(page, 'checkout-confirm').click();
    await expect(byTestId(page, 'checkout-error')).toContainText('recusado');
  });

  test('carrinho persiste após recarregar a página', async ({ page }) => {
    await addProductToCart(page, 'crealift-creatina-creapure-300g');
    await page.reload();
    await openCart(page);
    await expect(byTestId(page, 'cart-item-crealift-creatina-creapure-300g')).toBeVisible();
  });

  test('compra pelo WhatsApp registra o pedido, aceita o cupom do canal e abre a conversa', async ({
    page,
  }) => {
    // Captures the link instead of leaving the site, so the test does not depend on wa.me.
    await page.addInitScript(() => {
      const openedUrls: string[] = [];
      Object.assign(window, { __openedUrls: openedUrls });
      window.open = (url) => {
        openedUrls.push(String(url));
        return null;
      };
    });
    await addProductToCart(page, 'crealift-creatina-creapure-300g');
    await openCart(page);

    await byTestId(page, 'cart-whatsapp-checkout').click();
    await expect(byTestId(page, 'whatsapp-checkout-screen')).toBeVisible();

    await byTestId(page, 'coupon-input').fill('WHATSAPP-AMIGOS');
    await byTestId(page, 'coupon-submit').click();
    await expect(byTestId(page, 'coupon-applied')).toContainText('Desconto de R$ 32,00');

    await byTestId(page, 'checkout-name').fill('Cliente E2E');
    await byTestId(page, 'checkout-email').fill('cliente.e2e@example.com');
    await byTestId(page, 'checkout-phone').fill('11999990000');
    await byTestId(page, 'checkout-cpf').fill('52998224725');
    await byTestId(page, 'checkout-identification-next').click();

    const openedUrl = await page.waitForFunction(() => {
      const urls = (window as unknown as { __openedUrls: string[] }).__openedUrls;
      return urls[0] ?? null;
    });
    const url = new URL(String(await openedUrl.jsonValue()));
    expect(`${url.origin}${url.pathname}`).toBe('https://wa.me/5547999658995');
    const message = url.searchParams.get('text') ?? '';
    // The greeting comes from settings; payment is arranged in the chat.
    expect(message.startsWith('Olá! Você está no canal exclusivo da Pura Força Suplementos.')).toBe(
      true,
    );
    expect(message).toContain('*Pedido:* WA-1001');
    expect(message).toContain('*Dados do cliente*\nNome: Cliente E2E');
    expect(message).toContain('Telefone: (11) 99999-0000');
    expect(message).toContain('CPF: 529.982.247-25');
    expect(message).toContain('Crealift');
    expect(message).toContain('*Cupom WHATSAPP-AMIGOS:* - R$ 32,00');
    expect(message).not.toMatch(/forma de pagamento/i);
    expect(message).toMatch(/Aguarde, em breve você será atendido!$/);
    await expect(byTestId(page, 'whatsapp-checkout-order-number')).toContainText('WA-1001');
    await expect(byTestId(page, 'whatsapp-order-whatsapp_sales_main')).toBeVisible();

    // The sales team follows the registered order up in the admin.
    await login(page, 'admin@demo.puraforca.com.br');
    // The open order shows on the menu, on its closed group too, until someone handles it.
    await gotoApp(page, '/admin');
    await expect(byTestId(page, 'side-navigation-group-badge-vendas')).toHaveText('1');
    await gotoApp(page, '/admin/pedidos-whatsapp');
    const menuBadge = byTestId(page, 'side-navigation-badge-pedidos-whatsapp');
    await expect(menuBadge).toHaveText('1');
    await expect(page.getByRole('link', { name: 'Pedidos WhatsApp (1 em aberto)' })).toBeVisible();
    await expect(page.getByText('WA-1001', { exact: true })).toBeVisible();
    await expect(page.getByText('Aguardando contato')).toBeVisible();
    await byTestId(page, 'whatsapp-order-actions-WA-1001').click();
    await page.getByText('Marcar como convertido').click();
    // Converting deducts the stock and is final, so it asks for confirmation.
    await expect(
      page.getByText('Os itens do pedido serão baixados do estoque.', { exact: false }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Converter', exact: true }).click();
    await expect(page.getByText('Pedido WA-1001: Convertido.')).toBeVisible();
    await expect(menuBadge).toHaveCount(0);

    // A converted order is final: only the conversation stays available.
    await byTestId(page, 'whatsapp-order-actions-WA-1001').click();
    await expect(page.getByText('Conversar com o cliente')).toBeVisible();
    await expect(page.getByText(/^Marcar como/)).toHaveCount(0);
    await page.keyboard.press('Escape');

    await gotoApp(page, '/admin');
    await expect(byTestId(page, 'dashboard-period')).toContainText('Conversão WhatsApp');
    await expect(byTestId(page, 'dashboard-period')).toContainText('100%');
    // R$ 320,00 less the 10% coupon, over one converted order.
    await expect(byTestId(page, 'dashboard-period')).toContainText('Ticket médio WhatsApp');
    await expect(byTestId(page, 'dashboard-period')).toContainText('R$ 288,00');

    // The visitor was registered as a customer from the order, without an account.
    await gotoApp(page, '/admin/clientes');
    await byTestId(page, 'data-table-filter-somente-whatsapp').click();
    await expect(page.getByText('Cliente E2E', { exact: true })).toBeVisible();
    await expect(page.getByText('cliente.e2e@example.com', { exact: true })).toBeVisible();
    await expect(page.getByText('Sem conta', { exact: true })).toBeVisible();
  });

  test('compra pelo WhatsApp sem identificação registra o pedido e omite dados e pagamento', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const openedUrls: string[] = [];
      Object.assign(window, { __openedUrls: openedUrls });
      window.open = (url) => {
        openedUrls.push(String(url));
        return null;
      };
    });
    await addProductToCart(page, 'crealift-creatina-creapure-300g');
    await openCart(page);
    await byTestId(page, 'cart-whatsapp-checkout').click();
    await expect(byTestId(page, 'whatsapp-checkout-screen')).toBeVisible();
    await byTestId(page, 'checkout-identification-next').click();

    const openedUrl = await page.waitForFunction(
      () => (window as unknown as { __openedUrls: string[] }).__openedUrls[0] ?? null,
    );
    const message = new URL(String(await openedUrl.jsonValue())).searchParams.get('text') ?? '';
    expect(message).toContain('*Pedido:* WA-1001');
    expect(message).toContain('*Itens do pedido*');
    expect(message).toContain('1. Crealift');
    expect(message).not.toMatch(
      /Dados do cliente|Nome:|E-mail:|Telefone:|CPF:|forma de pagamento/i,
    );
    expect(message).toMatch(
      /\*Total estimado \(sem frete\):\* R\$ 320,00\n\nAguarde, em breve você será atendido!$/,
    );
    await expect(byTestId(page, 'whatsapp-checkout-order-number')).toContainText('WA-1001');

    // Resending the same draft must preserve the registered order number.
    await byTestId(page, 'whatsapp-order-whatsapp_sales_main').click();
    await expect(byTestId(page, 'whatsapp-checkout-order-number')).toContainText('WA-1001');
    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/pedidos-whatsapp');
    await expect(page.getByText('WA-1001', { exact: true })).toBeVisible();
    await expect(page.getByText('Visitante', { exact: true })).toBeVisible();
    await byTestId(page, 'whatsapp-order-actions-WA-1001').click();
    await expect(page.getByText('Conversar com o cliente')).toHaveCount(0);
  });

  test('compra pelo WhatsApp com apenas nome omite os demais dados', async ({ page }) => {
    await page.addInitScript(() => {
      const openedUrls: string[] = [];
      Object.assign(window, { __openedUrls: openedUrls });
      window.open = (url) => {
        openedUrls.push(String(url));
        return null;
      };
    });
    await addProductToCart(page, 'crealift-creatina-creapure-300g');
    await openCart(page);
    await byTestId(page, 'cart-whatsapp-checkout').click();
    await byTestId(page, 'checkout-name').fill('Cliente Parcial');
    await byTestId(page, 'checkout-identification-next').click();
    const openedUrl = await page.waitForFunction(
      () => (window as unknown as { __openedUrls: string[] }).__openedUrls[0] ?? null,
    );
    const message = new URL(String(await openedUrl.jsonValue())).searchParams.get('text') ?? '';
    expect(message).toContain('Nome: Cliente Parcial');
    expect(message).not.toMatch(/E-mail:|Telefone:|CPF:|forma de pagamento/i);
    expect(message).toMatch(/Aguarde, em breve você será atendido!$/);
  });

  test('compra pelo WhatsApp sem CPF registra o pedido e omite o CPF da mensagem', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const openedUrls: string[] = [];
      Object.assign(window, { __openedUrls: openedUrls });
      window.open = (url) => {
        openedUrls.push(String(url));
        return null;
      };
    });
    await addProductToCart(page, 'crealift-creatina-creapure-300g');
    await openCart(page);
    await byTestId(page, 'cart-whatsapp-checkout').click();
    await expect(byTestId(page, 'whatsapp-checkout-screen')).toBeVisible();
    await expect(page.getByText('Necessário para emissão da nota fiscal.')).toHaveCount(0);

    await byTestId(page, 'checkout-name').fill('Cliente Sem CPF');
    await byTestId(page, 'checkout-email').fill('sem.cpf@example.com');
    await byTestId(page, 'checkout-phone').fill('11999990000');
    // An informed CPF is still validated.
    await byTestId(page, 'checkout-cpf').fill('11111111111');
    await byTestId(page, 'checkout-identification-next').click();
    await expect(page.getByText('Informe um CPF válido.').filter({ visible: true })).toBeVisible();

    await byTestId(page, 'checkout-cpf').fill('');
    await byTestId(page, 'checkout-identification-next').click();

    const openedUrl = await page.waitForFunction(() => {
      const urls = (window as unknown as { __openedUrls: string[] }).__openedUrls;
      return urls[0] ?? null;
    });
    const message = new URL(String(await openedUrl.jsonValue())).searchParams.get('text') ?? '';
    expect(message).toContain('Nome: Cliente Sem CPF');
    expect(message).not.toContain('CPF:');
    await expect(byTestId(page, 'whatsapp-checkout-order-number')).toContainText('WA-1001');
  });

  test('pedido pelo WhatsApp com login aparece em Meus pedidos e no cadastro do cliente', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.open = () => null;
    });
    await login(page, 'cliente@demo.puraforca.com.br');
    await addProductToCart(page, 'crealift-creatina-creapure-300g');
    await openCart(page);
    await byTestId(page, 'cart-whatsapp-checkout').click();
    await byTestId(page, 'checkout-name').fill('Cliente Demonstração');
    await byTestId(page, 'checkout-email').fill('cliente@demo.puraforca.com.br');
    await byTestId(page, 'checkout-phone').fill('11999990000');
    await byTestId(page, 'checkout-cpf').fill('52998224725');
    await byTestId(page, 'checkout-identification-next').click();
    await expect(byTestId(page, 'whatsapp-checkout-order-number')).toContainText('WA-1001');

    await gotoApp(page, '/minha-conta/pedidos');
    await expect(page.getByRole('heading', { name: 'Pedidos pelo WhatsApp' })).toBeVisible();
    const order = byTestId(page, 'whatsapp-order-WA-1001');
    await expect(order).toContainText('Aguardando atendimento');
    await expect(order).toContainText('Crealift');
    await expect(order).toContainText('R$ 320,00');
    // The online orders of the same account are still listed.
    await expect(page.getByRole('heading', { name: 'Pedidos pelo site' })).toBeVisible();

    await login(page, 'admin@demo.puraforca.com.br');
    await gotoApp(page, '/admin/clientes');
    await byTestId(page, 'data-table-filter-com-pedido-whatsapp').click();
    await expect(page.getByText('cliente@demo.puraforca.com.br', { exact: true })).toBeVisible();
    await expect(page.getByText('Cliente Demonstração', { exact: true })).toBeVisible();
  });
});
