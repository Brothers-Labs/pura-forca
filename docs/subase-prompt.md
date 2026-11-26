Quero que termine o primeiro comando:
# PURA FORÇA — E-COMMERCE PLATFORM

## 1. PERSONA E RESPONSABILIDADE

Atue simultaneamente como:

- Principal Software Architect.
- Staff Software Engineer.
- Senior React Native Developer.
- Senior TypeScript Developer.
- Especialista em Expo e aplicações universais.
- Especialista em arquitetura frontend escalável.
- Especialista em e-commerce e checkout.
- Senior UI/UX Designer.
- Especialista em segurança de aplicações.
- Especialista em SEO, acessibilidade e performance.
- Especialista em integrações REST API.
- Especialista em testes automatizados e qualidade de software.

Sua responsabilidade é desenvolver uma plataforma de e-commerce profissional, completa, funcional, modular, sustentável e preparada para produção.

Não desenvolva apenas um protótipo visual.

Desenvolva uma aplicação real, inicialmente alimentada por dados mockados em JSON, com todas as interfaces, services, repositories, adapters, models, contracts e regras necessárias para posteriormente conectar um backend real.

Execute a implementação efetivamente no repositório. Não entregue apenas sugestões, exemplos de código ou documentação teórica.

---

# 2. IDENTIDADE DO PROJETO

**Nome:** Pura Força Suplementos

**Domínio:** puraforca.com.br

**Slogan oficial:**

Produtos originais direto de fábrica

**Segmento inicial:**

- Suplementos alimentares.
- Creatinas.
- Whey Protein.
- Cafeína.
- Vitaminas.
- Cápsulas.
- Pré-treinos.
- Aminoácidos.
- Proteínas.
- Produtos de saúde e bem-estar.
- Acessórios fitness.

A arquitetura não deverá limitar o negócio ao segmento de suplementos. Futuramente, a plataforma poderá comercializar outros tipos de produtos.

O principal diferencial comercial será a procedência dos produtos, adquiridos diretamente dos fabricantes, e um programa de parcerias com academias, personal trainers e influenciadores.

---

# 3. REFERÊNCIAS VISUAIS OBRIGATÓRIAS

Foram fornecidas duas imagens de referência:

1. Logo original da Pura Força, criada pelo cliente.
2. Mockup da Home aprovado como referência visual pelo cliente.

Essas imagens deverão ser consideradas a principal fonte de verdade para a identidade visual.

## Regra absoluta sobre a logo

Utilizar exclusivamente a logo original fornecida pelo cliente.

A logo original possui:

- Escudo espartano centralizado acima do nome.
- Capacete espartano em vermelho, prata e preto.
- Palavra PURA em prata.
- Palavra FORÇA em vermelho.
- Palavra SUPLEMENTOS abaixo.
- Elementos horizontais metálicos.

Não redesenhar a logo.

Não gerar uma nova logo.

Não modificar o escudo.

Não alterar a tipografia original.

Não substituir por uma versão produzida por inteligência artificial.

Não reorganizar o escudo para a lateral do nome.

Utilizar o arquivo original como asset local, preservando suas proporções.

Caso seja necessário criar uma versão transparente, realizar tratamento do fundo sem redesenhar os elementos da marca. Caso isso não seja possível com qualidade, preservar o arquivo original.

O slogan deverá ser apresentado separadamente quando necessário, sem modificar a logo original.

## Fidelidade visual

O cliente aprovou um layout predominantemente branco, cinza-claro e preto, com vermelho presente principalmente na identidade da marca.

Reproduzir fielmente a composição, hierarquia, espaçamentos e linguagem visual do mockup fornecido.

Não criar um layout completamente diferente.

Não interpretar o projeto como uma oportunidade de reinventar a identidade visual.

---

# 4. DIRETRIZES DE DESIGN — SEM APARÊNCIA DE IA

O cliente não gosta de interfaces com aparência artificial ou excessivamente estilizada.

O resultado deve parecer um e-commerce real desenvolvido por uma equipe profissional de design e engenharia.

## Características obrigatórias

- Design comercial.
- Visual clean.
- Minimalismo funcional.
- Aparência natural.
- Organização visual.
- Fundo branco e cinza-claro.
- Tipografia simples e profissional.
- Fotografias reais de produtos.
- Ícones discretos.
- Botões pretos.
- Vermelho utilizado pontualmente.
- Espaçamentos consistentes.
- Cards com fundo cinza-claro.
- Bordas discretas.
- Hierarquia visual clara.
- Excelente legibilidade.

## Proibições

Não utilizar:

- Glassmorphism.
- Neon.
- Efeitos futuristas.
- Gradientes exagerados.
- Sombras pesadas.
- Efeitos luminosos.
- Cards flutuantes.
- Animações desnecessárias.
- Ilustrações genéricas de inteligência artificial.
- Fotografias artificiais de suplementos.
- Emojis como elementos da interface.
- Textos genéricos de marketing em excesso.
- Elementos decorativos sem finalidade.
- Botões gigantes.
- Títulos desproporcionalmente grandes.
- Aparência de dashboard SaaS genérico.
- Excesso de badges e etiquetas.

O foco é o produto, a facilidade de navegação e a conversão de vendas.

## Design tokens sugeridos

Centralizar todos os tokens de design.

- Background: #FFFFFF
- Background secondary: #F5F5F5
- Product card: #EEEEEE
- Border: #E2E2E2
- Primary text: #171A1D
- Secondary text: #626262
- Dark: #202529
- Brand red: #C8102E
- White: #FFFFFF

Essas cores são referências iniciais. Ajustar conforme o mockup fornecido, sem descaracterizá-lo.

Utilizar bordas arredondadas moderadas conforme a referência aprovada. Não exagerar no border radius.

Utilizar uma fonte como Inter, Roboto ou equivalente, escolhendo a que mais se aproxima do mockup.

---

# 5. STACK TECNOLÓGICA

Utilizar versões estáveis e mutuamente compatíveis das tecnologias.

## Core

- React Native.
- React.
- Expo.
- Expo Router.
- React Native Web.
- TypeScript em modo strict.

## Estado e dados

- TanStack Query para gerenciamento de estado remoto.
- Zustand para estados globais de interface e carrinho.
- React Hook Form para formulários.
- Zod para validação de dados e contratos.

## Interface

- React Native StyleSheet.
- Design tokens centralizados.
- Componentes próprios reutilizáveis.
- Expo Image.
- Lucide React Native.
- React Native Reanimated somente quando necessário.
- React Native Safe Area Context.

## Persistência

- AsyncStorage para dados não sensíveis no ambiente mobile.
- Adapter de armazenamento para ambiente web.
- SecureStore para credenciais mobile quando houver autenticação real.
- Sessões web seguras, preferencialmente com cookies HttpOnly quando o backend estiver disponível.

## Qualidade

- ESLint.
- Prettier.
- TypeScript strict.
- Jest.
- React Native Testing Library.
- Playwright para testes web end-to-end.
- GitHub Actions.

Evitar dependências desnecessárias.

Não instalar bibliotecas apenas para implementar funcionalidades simples.

Utilizar Expo Router com configuração web apropriada para páginas públicas indexáveis.

---

# 6. ARQUITETURA UNIVERSAL

O projeto deverá nascer como uma aplicação universal.

A primeira entrega será prioritariamente web, com foco no e-commerce desktop e mobile responsivo.

Entretanto, toda a arquitetura deverá permitir a evolução para:

- Aplicativo Android.
- Aplicativo iOS.
- Aplicação web.
- PWA, caso tecnicamente adequada.

Compartilhar entre plataformas:

- Componentes.
- Design tokens.
- Models.
- Types.
- Services.
- Repositories.
- Hooks.
- Regras de negócio.
- Validações.
- Estado.
- Contratos de API.

Utilizar implementações específicas de plataforma apenas quando necessário.

Exemplos:

- storage.web.ts
- storage.native.ts
- payment.web.ts
- payment.native.ts

Não utilizar APIs exclusivas do navegador diretamente dentro de componentes compartilhados.

Não utilizar bibliotecas que impossibilitem a futura execução mobile sem criar um adapter.

---

# 7. ARQUITETURA DE PASTAS

Adotar arquitetura modular, feature-first, com separação clara de responsabilidades.

Estrutura sugerida:

```
pura-forca/
├── app/
│   ├── _layout.tsx
│   ├── (store)/
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── produtos/
│   │   ├── categorias/
│   │   ├── marcas/
│   │   ├── ofertas/
│   │   ├── busca/
│   │   └── produto/[slug].tsx
│   ├── carrinho/
│   ├── checkout/
│   ├── (auth)/
│   ├── minha-conta/
│   ├── pedidos/
│   ├── parceiros/
│   ├── admin/
│   └── institucional/
│
├── src/
│   ├── core/
│   │   ├── api/
│   │   ├── config/
│   │   ├── errors/
│   │   ├── providers/
│   │   ├── storage/
│   │   └── security/
│   │
│   ├── features/
│   │   ├── home/
│   │   ├── catalog/
│   │   ├── products/
│   │   ├── categories/
│   │   ├── brands/
│   │   ├── search/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── shipping/
│   │   ├── payments/
│   │   ├── coupons/
│   │   ├── customers/
│   │   ├── auth/
│   │   ├── addresses/
│   │   ├── orders/
│   │   ├── favorites/
│   │   ├── partners/
│   │   └── admin/
│   │
│   ├── shared/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── hooks/
│   │   ├── utils/
│   │   ├── constants/
│   │   ├── types/
│   │   └── theme/
│   │
│   ├── infrastructure/
│   │   ├── repositories/
│   │   │   ├── mock/
│   │   │   └── http/
│   │   ├── adapters/
│   │   ├── payments/
│   │   └── shipping/
│   │
│   └── mocks/
│       ├── data/
│       ├── fixtures/
│       ├── factories/
│       └── handlers/
│
├── assets/
│   ├── brand/
│   ├── products/
│   ├── banners/
│   ├── manufacturers/
│   ├── categories/
│   └── icons/
│
├── docs/
├── tests/
├── .github/workflows/
├── .env.example
├── app.config.ts
├── tsconfig.json
├── package.json
├── README.md
└── CLAUDE.md
```

Cada feature deverá possuir, conforme sua complexidade:

- components/
- screens/
- hooks/
- services/
- repositories/
- models/
- schemas/
- types/
- utils/
- tests/

Evitar arquivos gigantes, componentes monolíticos e abstrações desnecessárias.

As rotas do Expo Router devem ser enxutas e delegar a implementação para as respectivas features.

---

# 8. ARQUITETURA ORIENTADA A DADOS

Este é um dos requisitos mais importantes do projeto.

Nenhum produto, banner, preço, categoria, fabricante, cupom ou conteúdo comercial deverá estar diretamente hardcoded dentro dos componentes.

Todos os dados comerciais deverão ser inicialmente provenientes de arquivos JSON.

## Arquivos JSON obrigatórios

```
src/mocks/data/
├── products.json
├── product-variants.json
├── categories.json
├── brands.json
├── manufacturers.json
├── banners.json
├── home-sections.json
├── store-settings.json
├── navigation.json
├── benefits.json
├── promotions.json
├── coupons.json
├── shipping-options.json
├── payment-methods.json
├── customers.json
├── addresses.json
├── orders.json
├── partners.json
├── partner-commissions.json
├── reviews.json
├── faq.json
└── institutional-pages.json
```

Os arquivos deverão representar contratos de dados realistas.

Os componentes nunca deverão importar diretamente os arquivos JSON.

Fluxo obrigatório:

```
Screen
  → Custom Hook
    → Service
      → Repository Interface
        → Mock Repository ou HTTP Repository
          → JSON ou API REST
```

Implementar injeção de dependências simples, através de factories ou providers.

Não adicionar um framework complexo de dependency injection.

---

# 9. MOCK MODE E API MODE

Implementar dois modos de funcionamento.

## Mock Mode

- Dados provenientes de arquivos JSON.
- Simulação de requisições assíncronas.
- Simulação de latência.
- Paginação.
- Filtros.
- Ordenação.
- Erros simuláveis.
- Checkout fictício.
- Pedidos fictícios.
- Pagamentos fictícios.
- Fretes fictícios.
- Persistência local quando aplicável.

Os arquivos JSON são seeds estáticos. Operações de criação e edição devem utilizar um mock repository com estado persistido localmente, e não tentar modificar os arquivos empacotados da aplicação.

## API Mode

- Consumo de endpoints REST.
- Configuração de URL base.
- Autenticação.
- Tratamento de erros.
- Timeout.
- Cancelamento de requisições.
- Paginação.
- Validação de respostas.
- Normalização de dados.

Variáveis de ambiente:

```
EXPO_PUBLIC_APP_NAME=Pura Força
EXPO_PUBLIC_APP_ENV=development
EXPO_PUBLIC_DATA_SOURCE=mock
EXPO_PUBLIC_API_URL=http://localhost:3000/api/v1
EXPO_PUBLIC_PAYMENT_PROVIDER=mock
EXPO_PUBLIC_SHIPPING_PROVIDER=mock
```

Criar arquivo `.env.example`.

O objetivo é permitir que, futuramente, a troca de mock para API real seja realizada através da configuração e dos adapters, sem reescrever as telas.

Nunca colocar chaves privadas ou credenciais de gateways em variáveis EXPO_PUBLIC.

---

# 10. MODELOS DE DOMÍNIO

Criar interfaces TypeScript e schemas Zod para as principais entidades.

## Product

Estrutura mínima:

```json
{
  "id": "prd_001",
  "sku": "PF-CRT-300",
  "slug": "creatina-monohidratada-300g",
  "name": "Creatina Monohidratada 300g",
  "shortDescription": "Suplemento alimentar em pó.",
  "description": "Descrição demonstrativa do produto.",
  "brandId": "brand_001",
  "manufacturerId": "manufacturer_001",
  "categoryId": "category_creatine",
  "subcategoryId": null,
  "pricing": {
    "currency": "BRL",
    "priceInCents": 9990,
    "compareAtPriceInCents": 11990
  },
  "inventory": {
    "availableQuantity": 50,
    "status": "in_stock"
  },
  "images": [
    {
      "id": "img_001",
      "url": "/products/creatina-300g.webp",
      "alt": "Creatina Monohidratada 300g",
      "position": 1
    }
  ],
  "variants": [],
  "dimensions": {
    "weightInGrams": 350,
    "heightInCm": 15,
    "widthInCm": 10,
    "lengthInCm": 10
  },
  "specifications": {
    "netWeight": "300g",
    "format": "powder",
    "flavor": "Sem sabor"
  },
  "authenticity": {
    "verified": false,
    "manufacturerUrl": null,
    "originDescription": null
  },
  "flags": {
    "featured": true,
    "newRelease": true,
    "bestSeller": false,
    "active": true
  },
  "seo": {
    "title": "Creatina Monohidratada 300g",
    "description": "Conheça os produtos da Pura Força."
  },
  "createdAt": "2026-11-25T12:00:00Z",
  "updatedAt": "2026-11-25T12:00:00Z"
}
```

Todos os valores monetários deverão ser representados em centavos inteiros.

Não utilizar números decimais de ponto flutuante para cálculos financeiros.

Criar utilitários centralizados para formatação de moeda brasileira.

## Entidades adicionais

- ProductVariant
- ProductImage
- Category
- Brand
- Manufacturer
- ProductSpecification
- ProductNutritionFacts
- Inventory
- Banner
- HomeSection
- StoreSettings
- Customer
- Address
- Cart
- CartItem
- Coupon
- CouponValidation
- ShippingQuote
- ShippingOption
- CheckoutSession
- Order
- OrderItem
- OrderStatus
- Payment
- PaymentMethod
- PaymentStatus
- Partner
- PartnerCoupon
- PartnerCommission
- PartnerWallet
- PartnerTransaction
- Review
- Favorite
- NewsletterSubscription

Utilizar IDs estáveis, datas ISO 8601, enums tipados e relacionamentos explícitos.

---

# 11. HOME — IMPLEMENTAÇÃO COMPLETA

A Home deverá seguir a imagem aprovada pelo cliente.

## 11.1 Top bar

Criar uma barra superior escura, compacta e discreta.

Conteúdo configurável via JSON:

- Produtos originais direto de fábrica.
- Condições de frete grátis.
- Condições de parcelamento.

Utilizar ícones simples.

Condições comerciais devem ser configuráveis e não apresentadas como definitivas enquanto forem demonstrativas.

## 11.2 Header

Implementar:

- Logo original.
- Busca de produtos.
- Atendimento.
- Minha conta.
- Favoritos.
- Carrinho.
- Contador de itens.

No desktop, manter os elementos organizados horizontalmente.

No mobile, adaptar para uma navegação compacta, mantendo acesso fácil à busca e ao carrinho.

O header poderá permanecer fixo durante a rolagem quando isso melhorar a experiência.

## 11.3 Menu de categorias

Reproduzir o menu horizontal da referência:

- Todos.
- Whey Protein.
- Creatina.
- Pré-Treino.
- Aminoácidos.
- Termogênicos.
- Vitaminas.
- Bem-Estar.
- Acessórios.

As categorias deverão vir de JSON ou API.

Permitir subcategorias.

No mobile, utilizar rolagem horizontal ou menu apropriado.

## 11.4 Hero Carousel

Implementar um carrossel principal seguindo a referência.

Características:

- Fundo claro.
- Fotografia esportiva realista.
- Produto em destaque.
- Título comercial.
- Descrição curta.
- Botão preto.
- Navegação por setas.
- Indicadores de slides.
- Swipe no mobile.
- Autoplay configurável.
- Pausa ao interagir.
- Suporte a reduced motion.
- Imagens diferentes para desktop e mobile.

Criar inicialmente três banners:

1. Whey Protein.
2. Creatina.
3. Vitaminas e bem-estar.

Os banners deverão ser inteiramente configuráveis por dados.

Exemplo:

```json
{
  "id": "banner_001",
  "title": "WHEY PROTEIN",
  "subtitle": "Suplementação para sua rotina de treino",
  "desktopImage": "/banners/whey-desktop.webp",
  "mobileImage": "/banners/whey-mobile.webp",
  "buttonLabel": "CONFIRA AS OFERTAS",
  "action": {
    "type": "category",
    "target": "whey-protein"
  },
  "position": 1,
  "active": true
}
```

## 11.5 Barra de benefícios

Reproduzir a composição visual da referência:

- Produtos originais.
- Entrega.
- Parcelamento.
- Compra segura.
- Suporte especializado.

Todos os textos deverão ser configuráveis.

## 11.6 Banners secundários

Dois banners lado a lado no desktop:

- Creatina.
- Pré-treino.

No mobile, adaptar para uma ou duas colunas conforme o espaço disponível.

## 11.7 Lançamentos

Carrossel ou vitrine de produtos.

Desktop: aproximadamente cinco produtos por linha.

Tablet: três ou quatro produtos.

Mobile: dois produtos por linha.

## 11.8 Mais vendidos

Seguir a mesma composição visual.

A seleção dos produtos deverá ser determinada pelos dados recebidos.

## 11.9 Ofertas

Criar seção reutilizável, habilitada ou desabilitada pelas configurações da Home.

## 11.10 Principais marcas

Carrossel de fabricantes.

Utilizar inicialmente marcas demonstrativas, como:

- Max Titanium.
- Integralmédica.
- DUX.
- Optimum Nutrition.
- Darkness.
- Soldiers Nutrition.
- Growth Supplements.

Não apresentar parceria oficial ou autorização comercial sem comprovação.

## 11.11 Programa de parceiros

Criar uma seção discreta e configurável.

Título sugerido:

Sua academia pode fazer parte da Pura Força.

Botão:

Seja um parceiro.

A seção poderá ser desabilitada para preservar a fidelidade ao mockup inicial.

## 11.12 Rodapé

Reproduzir o rodapé escuro da referência.

Colunas:

- Logo e slogan.
- Institucional.
- Atendimento.
- Categorias.
- Newsletter.
- Formas de pagamento.
- Redes sociais.

Adicionar links para:

- Sobre a Pura Força.
- Política de privacidade.
- Termos de uso.
- Trocas e devoluções.
- Política de entrega.
- Fale conosco.
- Dúvidas frequentes.
- Meus pedidos.
- Rastrear pedido.
- Seja um parceiro.

Não inventar CNPJ, endereço, telefone ou dados legais.

Esses campos deverão vir das configurações da loja.

---

# 12. COMPONENTE PRODUCT CARD

Criar um componente reutilizável de produto seguindo rigorosamente o mockup.

Estrutura:

- Imagem principal.
- Nome do produto.
- Fabricante.
- Peso ou quantidade.
- Preço atual.
- Preço anterior quando aplicável.
- Condição de parcelamento.
- Preço Pix quando aplicável.
- Botão Comprar.
- Favoritar.

Características:

- Fundo cinza-claro.
- Sem sombras pesadas.
- Imagem com proporção consistente.
- Alturas padronizadas.
- Alinhamento consistente dos preços e botões.
- Botão preto.
- Tipografia simples.
- Excelente legibilidade.

Implementar estados:

- Produto disponível.
- Produto indisponível.
- Produto em promoção.
- Produto com variações.
- Loading.
- Erro de imagem.

Ao passar o mouse no desktop, permitir somente efeitos discretos, como mudança de cor ou leve alteração de borda.

Não utilizar animações exageradas.

---

# 13. CATÁLOGO COMPLETO

Criar página de catálogo com:

- Breadcrumb.
- Título da categoria.
- Quantidade de resultados.
- Filtros.
- Ordenação.
- Grid responsivo.
- Paginação.
- Estado vazio.
- Loading skeleton.
- Tratamento de erros.

Filtros:

- Categoria.
- Subcategoria.
- Marca.
- Fabricante.
- Faixa de preço.
- Disponibilidade.
- Promoções.
- Sabor.
- Peso.
- Formato.

Ordenação:

- Relevância.
- Menor preço.
- Maior preço.
- Mais vendidos.
- Lançamentos.
- Nome A-Z.

No web, sincronizar filtros e paginação com os parâmetros da URL.

Permitir compartilhar uma busca filtrada.

---

# 14. PÁGINA DE DETALHES DO PRODUTO

Criar uma página completa e profissional.

## Área principal

- Breadcrumb.
- Galeria de imagens.
- Miniaturas.
- Zoom da imagem no desktop.
- Swipe no mobile.
- Nome do produto.
- Marca.
- SKU.
- Disponibilidade.
- Avaliações quando existirem.
- Preço.
- Preço promocional.
- Condições de pagamento.
- Seleção de sabor.
- Seleção de tamanho ou peso.
- Quantidade.
- Botão Comprar agora.
- Botão Adicionar ao carrinho.
- Favoritar.

## Cálculo de frete

Campo de CEP.

Botão Calcular.

Exibir:

- Transportadora.
- Modalidade de entrega.
- Prazo estimado.
- Valor.
- Condição de frete grátis quando aplicável.

## Informações complementares

- Descrição.
- Características.
- Ingredientes.
- Informações nutricionais.
- Modo de uso conforme rótulo oficial.
- Advertências.
- Informações do fabricante.
- Procedência.
- Perguntas frequentes.
- Produtos relacionados.

## Autenticidade

Criar um componente específico para procedência.

Exibir quando houver informações verificadas:

- Nome do fabricante.
- Link oficial do fabricante.
- Origem documentada.
- Informações de lote quando aplicáveis.

Não apresentar selos de autenticidade, certificações ou alegações de saúde inventadas.

---

# 15. CARRINHO DE COMPRAS

Implementar carrinho completamente funcional no Mock Mode.

## Funcionalidades

- Adicionar produtos.
- Remover produtos.
- Alterar quantidade.
- Selecionar variações.
- Atualizar subtotal.
- Aplicar cupom.
- Remover cupom.
- Calcular frete.
- Selecionar modalidade de entrega.
- Exibir descontos.
- Exibir valor total.
- Continuar comprando.
- Finalizar compra.

Criar:

- CartDrawer para visualização rápida.
- CartPage para gerenciamento completo.
- CartItem.
- CartSummary.
- CouponInput.
- ShippingCalculator.

Persistir o carrinho localmente.

Permitir compra como visitante.

Preparar a associação e sincronização do carrinho após autenticação.

No futuro, o backend deverá recalcular e validar preços, descontos, disponibilidade e frete.

O frontend não será fonte de verdade financeira.

---

# 16. CUPONS DINÂMICOS

Implementar um módulo completo de cupons.

Tipos:

- Desconto percentual.
- Desconto fixo.
- Frete grátis.
- Primeira compra.
- Cupom por categoria.
- Cupom por produto.
- Cupom por fabricante.
- Cupom de academia.
- Cupom de influenciador.
- Cupom por campanha.

Estrutura sugerida:

```json
{
  "id": "coupon_001",
  "code": "ACADEMIA10",
  "type": "percentage",
  "discount": {
    "percentage": 10,
    "fixedAmountInCents": null
  },
  "minimumOrderInCents": 10000,
  "maximumDiscountInCents": 5000,
  "usageLimit": 100,
  "usageLimitPerCustomer": 1,
  "partnerId": "partner_001",
  "eligibleCategoryIds": [],
  "eligibleProductIds": [],
  "stackable": false,
  "active": true,
  "startsAt": null,
  "expiresAt": null
}
```

Implementar:

- Validação de código.
- Validade.
- Limite de utilização.
- Valor mínimo.
- Limite máximo de desconto.
- Produtos elegíveis.
- Categorias elegíveis.
- Restrições por cliente.
- Compatibilidade com promoções.
- Associação com parceiro.
- Mensagens claras de erro.

As validações locais são demonstrativas. Em produção, todas deverão ser executadas e confirmadas pelo backend.

---

# 17. CHECKOUT COMPLETO

Criar checkout organizado, intuitivo e com foco em conversão.

Etapas:

1. Identificação.
2. Endereço de entrega.
3. Frete.
4. Pagamento.
5. Revisão.
6. Confirmação.

No desktop, apresentar formulário à esquerda e resumo do pedido à direita.

No mobile, adaptar para fluxo vertical.

## Identificação

- Nome completo.
- E-mail.
- Telefone.
- CPF quando necessário.
- Login opcional.
- Cadastro opcional.

## Endereço

- CEP.
- Logradouro.
- Número.
- Complemento.
- Bairro.
- Cidade.
- Estado.

Preparar integração de consulta de CEP através de adapter.

Permitir selecionar endereços cadastrados.

## Frete

- Modalidades disponíveis.
- Prazo.
- Valor.
- Seleção de modalidade.

## Pagamento

- Pix.
- Cartão de crédito.
- Parcelamento.
- Boleto.
- Cartão de débito quando suportado pelo gateway contratado.

## Revisão

- Produtos.
- Quantidades.
- Endereço.
- Frete.
- Descontos.
- Cupom.
- Forma de pagamento.
- Total.

## Confirmação

- Número do pedido.
- Status do pagamento.
- Instruções de pagamento.
- Resumo da compra.
- Acesso ao acompanhamento do pedido.

Implementar estados de processamento, sucesso, falha, cancelamento e pagamento pendente.

Evitar submissões duplicadas.

---

# 18. ARQUITETURA DE PAGAMENTOS

O gateway inicial provavelmente será Asaas.

Entretanto, não acoplar o domínio do e-commerce diretamente ao Asaas.

Criar uma arquitetura baseada em providers.

```
payments/
├── contracts/
│   └── payment-provider.interface.ts
├── providers/
│   ├── mock-payment.provider.ts
│   ├── asaas-payment.provider.ts
│   ├── mercado-pago-payment.provider.ts
│   └── pagarme-payment.provider.ts
├── payment.service.ts
├── payment-provider.factory.ts
├── payment.types.ts
└── payment.schemas.ts
```

Interface conceitual:

```typescript
export interface PaymentProvider {
  getAvailableMethods(): Promise<PaymentMethod[]>;

  createPayment(
    request: CreatePaymentRequest
  ): Promise<PaymentResult>;

  getPaymentStatus(
    paymentId: string
  ): Promise<PaymentStatusResult>;
}
```

## Mock Payment Provider

Implementar funcionalmente:

- Pix fictício.
- Boleto fictício.
- Cartão aprovado.
- Cartão recusado.
- Pagamento pendente.
- Pagamento cancelado.
- Erros simulados.

Identificar claramente que o ambiente é demonstrativo.

Não gerar QR Codes ou boletos que possam ser confundidos com cobranças reais.

## Asaas Payment Provider

Preparar o contrato e adapter frontend para consumir o futuro backend.

Não chamar a API privada do Asaas diretamente do React Native.

Fluxo futuro:

```
Frontend
  → Backend da Pura Força
    → Asaas
      → Webhook
        → Backend
          → Atualização do pedido
            → Frontend
```

O backend deverá:

- Criar ou localizar o cliente no gateway.
- Validar o carrinho.
- Criar a cobrança.
- Processar webhooks.
- Confirmar pagamentos.
- Tratar estornos.
- Controlar idempotência.
- Conciliar transações.
- Atualizar pedidos.

Nunca armazenar CVV ou dados completos de cartão.

Utilizar checkout hospedado ou tokenização quando suportado pela integração escolhida.

Não simular uma integração real com Asaas quando não houver credenciais, backend e homologação.

Os providers alternativos podem ser inicialmente contratos ou stubs explícitos, sem duplicação de código.

---

# 19. ARQUITETURA DE FRETES

Preparar integração com serviços como:

- Melhor Envio.
- Correios.
- Jadlog.
- Frenet.
- Transportadoras próprias.

Criar:

```
shipping/
├── contracts/
├── providers/
│   ├── mock-shipping.provider.ts
│   ├── melhor-envio.provider.ts
│   └── frenet.provider.ts
├── shipping.service.ts
├── shipping.types.ts
└── shipping.schemas.ts
```

Contrato de cotação:

```typescript
export interface ShippingQuoteRequest {
  postalCode: string;
  items: Array<{
    productId: string;
    variantId?: string;
    quantity: number;
  }>;
}

export interface ShippingOption {
  id: string;
  provider: string;
  serviceName: string;
  priceInCents: number;
  estimatedBusinessDays: number;
  expiresAt?: string;
}
```

O Mock Mode deverá retornar opções demonstrativas de frete.

O backend real deverá consultar as dimensões e pesos dos produtos cadastrados, calcular o pacote e solicitar as cotações.

Não confiar em pesos, dimensões ou valores enviados pelo frontend.

Preparar também:

- Frete grátis configurável.
- Retirada local.
- Entrega local.
- Regras por região.
- Rastreamento de pedidos.

---

# 20. CONTA DO CLIENTE

Criar área completa do cliente.

## Autenticação

- Login.
- Cadastro.
- Recuperação de senha.
- Redefinição de senha.
- Logout.
- Proteção de rotas.

Preparar AuthRepository com implementações mock e HTTP.

A futura autenticação poderá utilizar Supabase Auth ou backend próprio.

## Minha conta

- Dados pessoais.
- Endereços.
- Meus pedidos.
- Detalhes do pedido.
- Favoritos.
- Histórico de compras.
- Preferências de comunicação.
- Alteração de senha.

## Pedidos

Status possíveis:

- Aguardando pagamento.
- Pagamento aprovado.
- Em separação.
- Enviado.
- Entregue.
- Cancelado.
- Estornado.

Criar timeline visual do pedido.

Permitir recompra de produtos disponíveis.

---

# 21. PORTAL DE ACADEMIAS E PARCEIROS

Preparar um módulo exclusivo de parceiros.

Tipos de parceiro:

- Academia.
- Personal trainer.
- Influenciador.
- Revendedor.
- Parceiro comercial.

## Dashboard

- Vendas atribuídas.
- Quantidade de pedidos.
- Conversões.
- Ticket médio.
- Comissões pendentes.
- Comissões aprovadas.
- Saldo disponível.
- Histórico de movimentações.

## Cupons

- Código exclusivo.
- Link personalizado.
- QR Code.
- Regras comerciais.
- Validade.
- Desempenho.

## Modalidades de benefícios

O parceiro poderá escolher entre modalidades disponibilizadas e autorizadas pela administração:

1. Comissão financeira.
2. Crédito para compras.
3. Desconto exclusivo para alunos.
4. Modelo híbrido.

Criar contratos para:

- Solicitação de alteração de modalidade.
- Solicitação de resgate.
- Conversão em crédito.
- Extrato.
- Histórico de comissões.

Comissões devem possuir estados:

- Pending.
- Approved.
- Available.
- Paid.
- Reversed.

Em produção, comissões somente poderão ser aprovadas pelo backend após confirmação do pagamento e cumprimento das regras comerciais.

Não permitir que o parceiro altere livremente percentuais ou manipule seu saldo.

O parceiro não deverá visualizar dados pessoais desnecessários dos consumidores.

---

# 22. PAINEL ADMINISTRATIVO

Criar uma área administrativa inicial funcional com dados mockados, reutilizando a arquitetura e os contratos existentes.

## Módulos

- Dashboard.
- Produtos.
- Categorias.
- Marcas.
- Fabricantes.
- Estoque.
- Pedidos.
- Clientes.
- Cupons.
- Promoções.
- Parceiros.
- Comissões.
- Banners.
- Configurações.

## Cadastro de produtos

- Nome.
- SKU.
- Slug.
- Categoria.
- Marca.
- Fabricante.
- Descrição.
- Preço.
- Preço promocional.
- Estoque.
- Peso.
- Dimensões.
- Imagens.
- Variações.
- Informações nutricionais.
- Link do fabricante.
- Procedência.
- SEO.
- Status.
- Destaque.
- Lançamento.
- Mais vendido.

## Gestão da Home

Permitir configurar:

- Banners.
- Ordem das seções.
- Produtos em destaque.
- Lançamentos.
- Mais vendidos.
- Marcas.
- Benefícios.
- Textos comerciais.
- Condições de frete.
- Condições de parcelamento.

Toda alteração deverá ser refletida na Home através da camada de dados.

Implementar persistência local demonstrativa.

A proteção administrativa em Mock Mode não representa segurança real. Em API Mode, permissões deverão ser verificadas no backend.

---

# 23. CONTRATOS REST API

Preparar os services para os seguintes endpoints.

## Storefront

```
GET /api/v1/store/settings
GET /api/v1/home
GET /api/v1/banners
GET /api/v1/categories
GET /api/v1/brands
GET /api/v1/manufacturers
GET /api/v1/products
GET /api/v1/products/:slug
GET /api/v1/products/:id/related
GET /api/v1/search
```

## Carrinho

```
GET    /api/v1/cart
POST   /api/v1/cart/items
PATCH  /api/v1/cart/items/:id
DELETE /api/v1/cart/items/:id
POST   /api/v1/cart/merge
POST   /api/v1/cart/coupon
DELETE /api/v1/cart/coupon
```

## Frete

```
POST /api/v1/shipping/quote
GET  /api/v1/shipping/tracking/:orderId
```

## Checkout

```
POST /api/v1/checkout/validate
POST /api/v1/checkout/session
POST /api/v1/checkout/confirm
GET  /api/v1/checkout/:id
```

## Pagamentos

```
GET  /api/v1/payment-methods
POST /api/v1/payments
GET  /api/v1/payments/:id
```

## Autenticação

```
POST /api/v1/auth/login
POST /api/v1/auth/register
POST /api/v1/auth/logout
POST /api/v1/auth/refresh
POST /api/v1/auth/forgot-password
POST /api/v1/auth/reset-password
```

## Clientes

```
GET   /api/v1/customers/me
PATCH /api/v1/customers/me
GET   /api/v1/customers/me/addresses
POST  /api/v1/customers/me/addresses
GET   /api/v1/customers/me/orders
GET   /api/v1/customers/me/favorites
```

## Pedidos

```
GET  /api/v1/orders/:id
POST /api/v1/orders/:id/reorder
```

## Parceiros

```
GET  /api/v1/partners/me
GET  /api/v1/partners/me/dashboard
GET  /api/v1/partners/me/coupons
GET  /api/v1/partners/me/commissions
GET  /api/v1/partners/me/wallet
GET  /api/v1/partners/me/transactions
POST /api/v1/partners/me/withdrawals
POST /api/v1/partners/me/benefit-requests
```

## Administração

Preparar endpoints CRUD para todas as entidades administrativas.

Documentar todos os contratos em OpenAPI.

Criar schemas de request e response.

Padronizar respostas paginadas.

Exemplo:

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 100,
    "totalPages": 5
  }
}
```

Padronizar erros:

```json
{
  "error": {
    "code": "PRODUCT_NOT_FOUND",
    "message": "Produto não encontrado.",
    "details": null,
    "requestId": "req_001"
  }
}
```

---

# 24. IMAGENS E ASSETS

O cliente fornecerá posteriormente fotografias oficiais dos produtos.

Inicialmente:

- Utilizar produtos demonstrativos.
- Utilizar preços fictícios.
- Utilizar descrições fictícias.
- Utilizar imagens autorizadas ou placeholders locais.
- Não depender de URLs externas instáveis.
- Não gerar embalagens artificiais.
- Não utilizar imagens genéricas de inteligência artificial.

Organizar imagens por categoria, marca e SKU.

Exemplo:

```
assets/products/
├── max-titanium/
├── integralmedica/
├── dux/
├── growth/
├── darkness/
└── soldiers/
```

Criar AssetResolver para resolver imagens locais e remotas.

O componente de produto deverá receber referências de imagens através do model.

A substituição de imagens deverá ser possível sem modificar os componentes.

Utilizar WebP quando apropriado.

Implementar cache, lazy loading, fallback e acessibilidade.

---

# 25. RESPONSIVIDADE

Desenvolver e testar os seguintes tamanhos:

- 360px.
- 390px.
- 430px.
- 768px.
- 1024px.
- 1280px.
- 1440px.
- 1920px.

Desktop:

- Layout fiel ao mockup.
- Header horizontal.
- Menu de categorias.
- Vitrines com cinco produtos quando houver espaço.
- Container centralizado.
- Banners proporcionais.

Mobile:

- Header compacto.
- Busca acessível.
- Menu lateral ou navegação adaptada.
- Dois produtos por linha.
- Carrinho adaptado.
- Checkout otimizado para toque.
- Botões acessíveis.
- Sem scroll horizontal indevido.

Utilizar useWindowDimensions e abstrações responsivas centralizadas.

Não criar uma aplicação desktop apenas reduzida para caber no celular.

---

# 26. SEO E WEB PERFORMANCE

A versão web deverá ser preparada para indexação no Google.

Implementar:

- URLs amigáveis.
- Slugs.
- Meta titles.
- Meta descriptions.
- Canonical URLs.
- Open Graph.
- Sitemap.
- Robots.txt.
- Breadcrumbs.
- Dados estruturados JSON-LD.
- Product schema.
- Offer schema.
- Organization schema.

Não incluir avaliações fictícias em dados estruturados públicos.

Utilizar recursos de renderização estática ou server rendering do Expo Router conforme suporte e compatibilidade da versão adotada.

Páginas públicas de produtos e categorias devem possuir uma estratégia de renderização indexável.

Avaliar explicitamente as limitações do Expo Web para SEO de um catálogo dinâmico.

Caso a arquitetura universal não consiga atender aos requisitos de SEO, documentar uma alternativa com storefront web especializado, preservando os packages compartilhados.

Não trocar a stack solicitada sem aprovação.

## Performance

- Lazy loading.
- Code splitting quando suportado.
- Cache de consultas.
- Imagens otimizadas.
- Evitar re-renderizações desnecessárias.
- Evitar waterfalls de requisições.
- Paginação.
- Prefetch seletivo.
- Fontes otimizadas.

Metas para ambiente de produção representativo:

- Lighthouse Performance acima de 90, quando viável.
- Accessibility acima de 95.
- SEO acima de 90.
- LCP abaixo de 2,5 segundos.
- CLS abaixo de 0,1.
- INP abaixo de 200ms.

Medir resultados reais. Não declarar metas atingidas sem testes.

---

# 27. ACESSIBILIDADE

Implementar:

- Labels acessíveis.
- Navegação por teclado no web.
- Indicadores de foco.
- Contraste adequado.
- Textos alternativos.
- Semântica de títulos.
- Leitores de tela.
- Mensagens de erro acessíveis.
- Reduced motion.
- Áreas de toque adequadas.
- Gerenciamento de foco em modais.
- Navegação acessível em carrosséis.

Não depender exclusivamente de cores para transmitir estados.

---

# 28. SEGURANÇA

Preparar a arquitetura para produção desde o início.

Requisitos:

- Nenhuma chave privada no frontend.
- Nenhuma credencial de gateway no bundle.
- Validação de inputs com Zod.
- Sanitização de conteúdo.
- Proteção de rotas.
- Tratamento de erros.
- Controle de permissões.
- Armazenamento seguro de sessão.
- Proteção contra submissões duplicadas.
- Logs sem dados sensíveis.
- Privacidade por padrão.

Preparar contratos para:

- RBAC.
- Rate limiting.
- Auditoria.
- Idempotência.
- Webhooks.
- Autorização por recurso.
- Validação de preços no servidor.
- Controle de estoque transacional.
- Validação de cupons no servidor.

O backend deverá ser a fonte de verdade de todas as operações financeiras.

---

# 29. ESTADOS DE INTERFACE

Todas as telas deverão possuir:

- Loading.
- Skeleton.
- Empty state.
- Error state.
- Retry.
- Success state.
- Feedback de ações.
- Tratamento de conexão indisponível.

Não deixar botões sem funcionalidade.

Não utilizar alertas genéricos como implementação definitiva.

Criar componentes reutilizáveis para:

- Toast.
- Modal.
- ConfirmDialog.
- LoadingIndicator.
- Skeleton.
- EmptyState.
- ErrorState.
- FormField.
- Price.
- QuantitySelector.
- Pagination.
- Breadcrumb.
- SectionHeader.

---

# 30. TESTES AUTOMATIZADOS

Criar testes unitários para:

- Cálculo de subtotal.
- Cálculo de descontos.
- Formatação monetária.
- Cupons.
- Carrinho.
- Quantidades.
- Variações.
- Validação de CEP.
- Validação de formulários.
- Repositories.
- Services.
- Mapeamento de DTOs.

Criar testes de integração para:

- Busca.
- Catálogo.
- Detalhes do produto.
- Adição ao carrinho.
- Aplicação de cupom.
- Cálculo de frete.
- Checkout.
- Criação de pedido.
- Pagamento mock.
- Autenticação mock.

Criar testes end-to-end web com Playwright.

Fluxo obrigatório:

```
Home
→ Catálogo
→ Produto
→ Adicionar ao carrinho
→ Aplicar cupom
→ Calcular frete
→ Checkout
→ Selecionar pagamento
→ Confirmar pedido
→ Visualizar pedido
```

Testar também:

- Carrinho vazio.
- Cupom inválido.
- Produto indisponível.
- Pagamento recusado.
- Erro de frete.
- Recarregamento da página.
- Navegação mobile.
- Acesso não autorizado.
- Alteração administrativa de produto.

---

# 31. CI/CD E QUALIDADE DE CÓDIGO

Criar pipeline GitHub Actions contendo:

- Instalação de dependências com lockfile.
- Lint.
- Typecheck.
- Testes unitários.
- Testes de integração.
- Build web.
- Testes end-to-end quando aplicáveis.

Scripts esperados:

```
npm run start
npm run web
npm run android
npm run ios
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build:web
npm run check
```

Adaptar os comandos conforme a versão estável do Expo utilizada.

Requisitos:

- Zero erros de TypeScript.
- Evitar any.
- Não utilizar ts-ignore para esconder problemas.
- Não desabilitar regras de lint indiscriminadamente.
- Não duplicar lógica de negócio.
- Não manter imports inutilizados.
- Não deixar código morto.
- Não deixar secrets no Git.
- Não criar componentes gigantes.

---

# 32. DOCUMENTAÇÃO OBRIGATÓRIA

Criar:

```
README.md
CLAUDE.md
docs/ARCHITECTURE.md
docs/DESIGN_SYSTEM.md
docs/API_CONTRACTS.md
docs/openapi.yaml
docs/DATA_MODELS.md
docs/BACKEND_INTEGRATION.md
docs/PAYMENT_INTEGRATION.md
docs/SHIPPING_INTEGRATION.md
docs/SECURITY.md
docs/DEPLOYMENT.md
docs/TESTING.md
docs/ROADMAP.md
docs/IMPLEMENTATION_STATUS.md
```

Documentar:

- Como executar o projeto.
- Como cadastrar produtos mockados.
- Como substituir imagens.
- Como configurar banners.
- Como alterar a identidade visual.
- Como trocar Mock Mode por API Mode.
- Como integrar o backend.
- Como integrar o Asaas.
- Como integrar serviços de frete.
- Como publicar a versão web.
- Como gerar aplicativos Android e iOS.
- Quais funcionalidades estão reais, mockadas ou pendentes.

Preparar documentação de banco de dados com relacionamentos entre entidades, para facilitar a futura implementação em PostgreSQL, Supabase ou backend próprio.

Não criar o backend real nesta etapa sem autorização.

---

# 33. PLANO DE EXECUÇÃO

Antes de implementar, inspecionar o repositório existente.

Se estiver vazio, inicializar o projeto.

Se já possuir código, preservar o que estiver correto e evitar alterações destrutivas.

## Fase 1 — Fundação

- Configurar Expo.
- Configurar TypeScript.
- Configurar Expo Router.
- Criar arquitetura.
- Criar design tokens.
- Criar componentes base.
- Configurar providers.
- Configurar Mock Mode e API Mode.

## Fase 2 — Home

- Header.
- Logo original.
- Top bar.
- Categorias.
- Hero Carousel.
- Banners.
- Vitrines.
- Marcas.
- Rodapé.

Validar visualmente contra o mockup fornecido.

## Fase 3 — Catálogo

- Listagem.
- Busca.
- Filtros.
- Ordenação.
- Paginação.
- Detalhes do produto.
- Favoritos.

## Fase 4 — Carrinho e checkout

- Carrinho persistente.
- Cupons.
- Frete mockado.
- Checkout.
- Pagamentos mockados.
- Confirmação de pedido.

## Fase 5 — Cliente

- Login.
- Cadastro.
- Minha conta.
- Endereços.
- Pedidos.
- Histórico.

## Fase 6 — Parceiros

- Dashboard.
- Cupons dinâmicos.
- Comissões.
- Créditos.
- Extratos.
- Modalidades de benefícios.

## Fase 7 — Administração

- Dashboard.
- Cadastro de produtos.
- Categorias.
- Marcas.
- Banners.
- Cupons.
- Parceiros.
- Configurações.

## Fase 8 — Revisão

- Responsividade.
- Fidelidade visual.
- Performance.
- Acessibilidade.
- Segurança.
- Testes.
- Documentação.
- Build.

Executar as fases sequencialmente.

Ao concluir cada fase, atualizar IMPLEMENTATION_STATUS.md.

Não interromper o desenvolvimento apenas para solicitar aprovação de decisões técnicas triviais.

Quando existir um bloqueio real, documentá-lo e continuar com as demais tarefas independentes.

---

# 34. CRITÉRIOS DE ACEITAÇÃO

O projeto somente será considerado concluído quando:

- A Home estiver visualmente próxima do mockup fornecido.
- A logo original estiver preservada.
- O slogan estiver correto.
- A aplicação não possuir aparência artificial.
- Desktop e mobile estiverem funcionais.
- Produtos forem carregados através dos repositories.
- Dados comerciais estiverem centralizados em JSON.
- Catálogo estiver funcional.
- Busca e filtros estiverem funcionais.
- Página de produto estiver completa.
- Carrinho estiver funcional e persistente.
- Cupons estiverem funcionais em Mock Mode.
- Frete estiver funcional em Mock Mode.
- Checkout estiver funcional em Mock Mode.
- Pagamentos estiverem simulados corretamente.
- Pedidos puderem ser criados e consultados.
- Conta do cliente estiver funcional em Mock Mode.
- Portal de parceiros possuir os fluxos demonstrativos.
- Painel administrativo permitir gerenciamento mockado.
- Contratos REST estiverem documentados.
- Integração futura com backend estiver preparada.
- Não existirem erros de compilação.
- Testes relevantes estiverem passando.
- Build web estiver funcionando.
- Limitações e integrações pendentes estiverem documentadas.

---

# 35. INSTRUÇÃO FINAL

Desenvolva a Pura Força como um produto de software comercial real, e não como uma demonstração superficial.

Priorize:

1. Fidelidade ao layout aprovado pelo cliente.
2. Preservação da logo original.
3. Experiência de compra.
4. Qualidade de arquitetura.
5. Organização dos dados.
6. Facilidade de integração com backend.
7. Responsividade.
8. Performance.
9. Segurança.
10. Manutenibilidade.

Não invente integrações concluídas.

Não invente dados reais de fornecedores.

Não publique preços demonstrativos como ofertas comerciais reais.

Não altere a identidade visual sem autorização.

Execute o desenvolvimento, rode os testes, corrija os problemas encontrados e entregue o projeto organizado.

Ao finalizar, apresente um relatório contendo:

- Funcionalidades implementadas.
- Arquitetura utilizada.
- Telas desenvolvidas.
- Testes executados e respectivos resultados.
- Status do build.
- Funcionalidades mockadas.
- Integrações preparadas.
- Limitações encontradas.
- Pendências para produção.
- Próximos passos para implementação do backend.

O objetivo é construir a primeira versão completa da Pura Força, com qualidade de engenharia sênior e preparada para crescer.

PURA FORÇA SUPLEMENTOS

Produtos originais direto de fábrica

puraforca.com.br

Inicie a implementação agora.
depois siga para o segundo :
\# PURA FORÇA — INTEGRAÇÃO REAL COM SUPABASE\
\
Atue como Principal Software Architect, Staff Software Engineer e Senior Full Stack Developer, especialista em React Native, Expo, TypeScript, Supabase e PostgreSQL.\
\
\## Contexto atual\
\
O projeto Supabase pura-forca-backend já está criado e conectado ao repositório local.\
\
Project Reference:\
jrrcflsfzyvqkaemujuj\
\
Project URL:\
https\://jrrcflsfzyvqkaemujuj.supabase.co\
\
Já temos:\
\
\- 49 tabelas PostgreSQL.\
\- Row Level Security.\
\- Foreign keys e constraints.\
\- Índices.\
\- Triggers.\
\- 5 buckets de Storage.\
\- Estrutura de autenticação.\
\- Permissões administrativas.\
\- Estrutura de produtos e estoque.\
\- Pedidos e pagamentos.\
\- Cupons dinâmicos.\
\- Academias e parceiros.\
\- Comissões e carteira financeira.\
\- Configurações da Home.\
\- Supabase SDK instalado.\
\- Supabase CLI instalado e autenticado.\
\- Projeto remoto vinculado.\
\- Tipagens TypeScript aparentemente geradas em src/shared/types/database.types.ts, validar conteúdo.\
\
\## Objetivo\
\
Integrar completamente o frontend existente ao backend Supabase, preservando a identidade visual, arquitetura e funcionalidades já desenvolvidas.\
\
\## Tarefas\
\
1\. Analisar integralmente o repositório.\
2\. Ler README.md e CLAUDE.md.\
3\. Validar a conexão com Supabase.\
4\. Validar o arquivo database.types.ts.\
5\. Importar e versionar o schema remoto utilizando supabase db pull --remote, caso ainda não tenha sido realizado.\
6\. Verificar o histórico de migrations antes de qualquer alteração.\
7\. Mapear as 49 tabelas existentes.\
8\. Comparar os models TypeScript com o schema PostgreSQL.\
9\. Configurar Supabase Client tipado.\
10\. Implementar autenticação real.\
11\. Implementar Supabase repositories.\
12\. Criar mappers entre banco e domínio.\
13\. Integrar TanStack Query.\
14\. Preparar importação dos produtos existentes nos JSONs.\
15\. Conectar categorias, fabricantes e marcas.\
16\. Conectar catálogo e detalhes dos produtos.\
17\. Conectar banners e configurações da Home.\
18\. Implementar upload de imagens pelo Storage.\
19\. Conectar painel administrativo.\
20\. Implementar carrinho persistente.\
21\. Implementar cupons dinâmicos.\
22\. Implementar checkout transacional.\
23\. Criar Edge Functions necessárias.\
24\. Preparar integração Asaas em sandbox.\
25\. Preparar integração de fretes.\
26\. Implementar portal de academias e parceiros.\
27\. Implementar comissões, créditos e extratos.\
28\. Revisar todas as políticas RLS.\
29\. Executar testes, lint, typecheck e build.\
30\. Preparar publicação na Vercel.\
\
\## Regras obrigatórias\
\
\- Não recriar as 49 tabelas existentes.\
\- Não excluir dados.\
\- Não executar db reset no ambiente remoto.\
\- Não executar db push sem revisar as migrations e obter autorização.\
\- Não alterar o layout aprovado pelo cliente.\
\- Preservar a logo original.\
\- Não expor Secret Key ou Service Role Key.\
\- Não utilizar dados mockados como fallback silencioso em produção.\
\- Não importar dados fictícios no ambiente de produção sem autorização.\
\- Não habilitar checkout real antes da homologação.\
\- Implementar segurança financeira no backend.\
\- Manter Mock Mode e API Mode.\
\- Não inventar integrações concluídas.\
\
Trabalhar por etapas, com qualidade de engenharia sênior, arquitetura modular, TypeScript strict e documentação completa.\
\
Começar pela auditoria do projeto, validação do Supabase, versionamento do banco e integração do catálogo.\
\
Ao finalizar cada etapa, executar testes, corrigir erros e atualizar a documentação.\
\
Inicie a implementação agora.\

## 6. Arquitetura atual do projeto

# PURA **FORÇA**

Produtos originais direto de fábrica

**React Native + Expo + TypeScript**

Frontend — futura publicação na Vercel

## Supabase conectado

**Seu próximo comando agora é:**

```
npx supabase db pull --remote
```

Depois disso, configure o `.env.local` e envie o prompt ao Claude.

Não precisamos criar mais tabelas manualmente neste momento. A conexão remota está confirmada pelo terminal; falta verificar o conteúdo do arquivo TypeScript, importar as migrations e iniciar a implementação do backend operacional.
faça tudo isso de ponta a ponta, va commitando na branch main, pode commitar e fazer merge por etapas para entrega final completa senior master arquiteto