# Testes

## Comandos

```bash
npm run test        # Jest: unitários (src/**/*.test.ts) e integração (tests/integration)
npm run build:web   # necessário antes do E2E
npm run test:e2e    # Playwright contra dist/ servido por `expo serve`
npm run test:db     # Docker: migrations e regressões SQL em PostgreSQL descartável
npm run check       # lint + typecheck + testes + build
```

`test:db` cria e remove seu próprio container, sem publicar portas nem usar credenciais do
Supabase remoto. Aplica as migrations em ordem (sem o bloco de Storage, ausente na imagem de
banco) e executa `supabase/tests/whatsapp_orders.sql`: preços, estoque, cupons, idempotência,
permissões e pedidos WhatsApp com identificação completa, parcial e ausente. O GitHub Actions
executa esse comando em um job próprio.

## Pirâmide

| Nível      | Local                                     | Cobertura                                                                                                                                                                                                                                                                      |
| ---------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unitário   | `src/**/*.test.ts`                        | Moeda e parcelamento, CPF/CEP/telefone, cupons (todas as regras), totais do carrinho, store do carrinho, consulta/facetas/ordenação de produtos, estado de filtros na URL, carteira de parceiro, HTTP client (headers, envelope de erro, contrato, rede), utilitários do admin |
| Integração | `tests/integration/mock-commerce.test.ts` | Serviços reais + backend mock: busca, catálogo, detalhe, cupom, frete, checkout (recalcula totais, baixa estoque, idempotência, recusa, estoque insuficiente, frete inválido), autenticação, cadastro, parceiros, alteração administrativa refletida na loja, Home             |
| E2E        | `tests/e2e/*.spec.ts`                     | Fluxo Home → Catálogo → Produto → Carrinho → Cupom → Frete → Checkout → Pagamento → Pedido → Rastreio; carrinho vazio; cupom inválido; produto indisponível; erro de frete; pagamento recusado; recarregamento; navegação mobile; acesso não autorizado; edição administrativa |

## Cenários simuláveis (Mock Mode)

| Cenário                                       | Gatilho                                                                                                                            |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Falha de rede                                 | Buscar o termo `erro-simulado`                                                                                                     |
| Frete indisponível                            | CEP `00000-000`                                                                                                                    |
| Cartão recusado / pendente / cancelado / erro | Titular `RECUSADO` / `PENDENTE` / `CANCELADO` / `ERRO`                                                                             |
| Cartão aprovado                               | `4111 1111 1111 1111`, validade futura, CVV qualquer                                                                               |
| Produto esgotado                              | `red-berry-whey-frutas-vermelhas-450g` (variação esgotada: sabor Laranja de `creatine-action-gummy-creatina-em-gomas-60-unidades`) |
| Cupom expirado                                | `BLACK2025`                                                                                                                        |
| Cupom de primeira compra                      | `BEMVINDO15` (falha para o cliente demonstrativo, que já tem pedidos)                                                              |
| Confirmação de Pix                            | Botão "Simular confirmação do pagamento" no detalhe do pedido                                                                      |
| Latência                                      | `EXPO_PUBLIC_MOCK_LATENCY_MS`                                                                                                      |

Cupons de exemplo: `ACADEMIA10`, `CREATINA20`, `FRETEGRATIS`, `ESSENTIAL5`, `TREINO12`.

## Responsividade

Validar em 360, 390, 430, 768, 1024, 1280, 1440 e 1920 px. O spec mobile (Pixel 7) verifica
ausência de rolagem horizontal, menu lateral e busca.

`tests/e2e/responsive.spec.ts` abre todas as rotas, públicas e autenticadas com as contas
demonstrativas, nos projetos `desktop` (1440 px), `notebook` (1280 px), `tablet` (768 px) e `mobile`
(Pixel 7). Para cada rota, verifica:

- ausência da tela 404, de erro de carregamento e de acesso negado;
- ausência de rolagem horizontal;
- imagens sem falha de carregamento;
- nenhum erro de JavaScript não tratado, incluindo erros de hidratação do HTML estático.

Rotas com parâmetros de URL (busca, filtros, rastreio, token e indicação) entram na lista porque a
URL não existe no HTML pré-renderizado.

## Performance e acessibilidade

Metas (Lighthouse Performance > 90, Accessibility > 95, SEO > 90, LCP < 2,5 s, CLS < 0,1,
INP < 200 ms) devem ser medidas no ambiente publicado com imagens reais. **Nenhuma meta foi declarada
como atingida sem medição** — ver [BACKEND_IMPLEMENTATION_STATUS.md](BACKEND_IMPLEMENTATION_STATUS.md).
