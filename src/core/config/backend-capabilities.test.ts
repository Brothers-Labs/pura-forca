import {
  getAdminHomeRoute,
  isAdminRouteAvailable,
  isRouteAvailable,
  resolveBackendCapabilities,
} from './backend-capabilities';

describe('backend capabilities', () => {
  it('serves every feature in mock and REST modes', () => {
    for (const dataSource of ['mock', 'api'] as const) {
      const capabilities = resolveBackendCapabilities(dataSource);
      expect(capabilities.onlineCheckout).toBe(true);
      expect(capabilities.coupons).toBe(true);
      expect(capabilities.partnerProgram).toBe(true);
      expect(isAdminRouteAvailable(capabilities, '/admin/produtos')).toBe(true);
      expect(getAdminHomeRoute(capabilities)).toBe('/admin');
    }
  });

  it('limits Supabase to the storefront, the account, WhatsApp orders and customers', () => {
    const capabilities = resolveBackendCapabilities('supabase');
    expect(capabilities.onlineCheckout).toBe(false);
    expect(capabilities.coupons).toBe(false);
    expect(capabilities.shippingQuotes).toBe(false);
    expect(capabilities.addressLookup).toBe(false);
    expect(capabilities.stockAlerts).toBe(false);
    expect(capabilities.partnerProgram).toBe(false);
    expect(isAdminRouteAvailable(capabilities, '/admin')).toBe(true);
    expect(isAdminRouteAvailable(capabilities, '/admin/pedidos-whatsapp')).toBe(true);
    expect(isAdminRouteAvailable(capabilities, '/admin/clientes')).toBe(true);
    expect(isAdminRouteAvailable(capabilities, '/admin/pedidos')).toBe(false);
    expect(getAdminHomeRoute(capabilities)).toBe('/admin');
  });

  it('leaves out of the menus the pages of a missing feature', () => {
    const capabilities = resolveBackendCapabilities('supabase');
    expect(isRouteAvailable(capabilities, '/pedidos/rastrear?numero=PF-1')).toBe(false);
    expect(isRouteAvailable(capabilities, '/pedidos/order-1')).toBe(false);
    expect(isRouteAvailable(capabilities, '/parceiros/painel/cupons')).toBe(false);
    expect(isRouteAvailable(capabilities, '/admin/produtos')).toBe(false);
    expect(isRouteAvailable(capabilities, '/admin/pedidos-whatsapp')).toBe(true);
    expect(isRouteAvailable(capabilities, '/minha-conta')).toBe(true);
    expect(isRouteAvailable(capabilities, '/minha-conta/enderecos')).toBe(true);
    // "Meus pedidos" lists the WhatsApp orders, which every data source serves.
    expect(isRouteAvailable(capabilities, '/minha-conta/pedidos')).toBe(true);
    expect(isRouteAvailable(capabilities, '/produtos')).toBe(true);
  });

  it('matches whole path segments only', () => {
    const capabilities = resolveBackendCapabilities('supabase');
    expect(isRouteAvailable(capabilities, '/pedidos-especiais')).toBe(true);
    expect(isRouteAvailable(capabilities, '/administracao')).toBe(true);
  });
});
