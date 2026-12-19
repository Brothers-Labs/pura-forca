# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). O projeto ainda não
tem versões publicadas; as entradas são agrupadas por entrega em `staging`.

## [Não publicado]

### Corrigido

- Carregamento da Home: até o JavaScript hidratar, a página mostrava as vitrines quebradas (cards
  com largura zero e preço na vertical), porque o HTML estático é gerado sem viewport e a largura
  dos cards vinha de uma medição que só ocorre no navegador. Agora aparece um skeleton fiel ao
  layout (banner, vantagens e duas vitrines). O conteúdo real continua no HTML, oculto, e o SEO
  não perde as vitrines. O mesmo vale para as vitrines de relacionados e da busca e para a grade do
  catálogo e dos favoritos, que mostram skeleton até medir a largura (`DeferredContent`).

### Alterado

- Carregamento com skeleton em todo o site: o indicador giratório deu lugar a placeholders no
  formato do conteúdo (grade de produtos, página do produto, carrinho, menu de categorias, páginas
  de texto, listas, formulários, tabelas e indicadores do admin), estáticos e anunciados a leitores
  de tela como "Carregando…". Componentes em `src/shared/components/state-views.tsx`.
- Cupom de desconto de volta no carrinho, validado para a compra pelo WhatsApp; o cupom aplicado
  segue para a mensagem do pedido com o desconto cadastrado.
- Lançamento: `vercel.json` deixa de enviar `X-Robots-Tag: noindex, nofollow`, e a loja em produção
  pode ser indexada. Os previews continuam fora dos buscadores pelo `robots.txt` e pela Vercel.
- `docs/PRODUCTION_READINESS.md` reescrito para o lançamento pelo WhatsApp, com as pendências
  verificadas em 18/12/2026 (domínio sem DNS, estoque fictício, dados legais vazios).
- Nome, e-mail, telefone e CPF opcionais na compra pelo WhatsApp; dados informados continuam
  validados. A mensagem omite campos vazios e opções de pagamento, e termina com
  "Aguarde, em breve você será atendido!". Pedidos anônimos não criam contatos fictícios; o admin
  não oferece conversa com um telefone ausente. Requer a migration
  `20261218010000_optional_whatsapp_identification.sql` antes da publicação no Supabase.
- Venda somente pelo WhatsApp em todos os modos (inclusive Mock, o da demonstração na Vercel):
  o carrinho e a gaveta oferecem apenas "Comprar pelo WhatsApp" e "Comprar agora", no produto,
  abre o pedido pelo WhatsApp. "Finalizar compra" e as formas de pagamento do rodapé ficaram
  comentadas no código para voltar junto com o checkout online.
- A tela de login não exibe mais as contas demonstrativas.

### Adicionado

- Páginas institucionais completas: Sobre a Pura Força, Política de privacidade (LGPD: controlador,
  dados, bases legais, compartilhamento, retenção, segurança, direitos do titular e encarregado),
  Termos de uso, Trocas e devoluções (arrependimento em 7 dias, vícios em 30 dias, reembolso) e
  Política de entrega, sem inventar dados da empresa (razão social, CNPJ e endereço vêm do rodapé).
  Para o Supabase, `scripts/generate-institutional-seed.mjs` gera
  `supabase/seeds/institutional_pages.sql` (upsert por slug), e o mapper passa a ler os títulos
  de seção (`## `) do conteúdo em markdown.

- Cadastro de clientes a partir dos pedidos WhatsApp: cada pedido registra ou atualiza o contato de
  quem comprou (nome, e-mail, telefone e CPF, com o CPF como chave), contando os pedidos e a data do
  último. O pedido feito com login liga o contato à conta. No banco, um gatilho na inclusão do pedido
  faz o registro na mesma transação de `create_whatsapp_order`
  (`supabase/migrations/20261217000000_customer_contacts.sql`).
- Clientes no admin reúne contas e contatos do WhatsApp numa só lista (o contato entra na conta
  ligada a ele ou com o mesmo e-mail), com telefone, CPF mascarado, tipo de conta, pedidos WhatsApp
  e último pedido, e filtros “Com pedido WhatsApp”, “Sem conta no site” e “Com conta no site”.
- Dashboard do admin com dados do Supabase: pedidos WhatsApp, em aberto, conversão, receita e o novo
  ticket médio do WhatsApp (total estimado por pedido convertido), além de produtos ativos, estoque
  baixo e clientes. Sem checkout online ou programa de parceiros, as métricas deles não aparecem.
- “Meus pedidos” mostra ao cliente os pedidos WhatsApp feitos com login, com itens, cupom, total
  estimado e a situação em linguagem do cliente (aguardando atendimento, em atendimento,
  confirmado, não concluído, encerrado). Pedidos de visitante não aparecem, nem com o mesmo e-mail.
- No modo Supabase, o admin passa a abrir no Dashboard e ganha Clientes; “Meus pedidos” volta ao
  menu da conta e ao rodapé.

- Vitrine e compra pelo WhatsApp no Supabase de produção: migrations da vitrine pública, dos números
  e dos pedidos WhatsApp aplicadas; configurações, canal de vendas e catálogo (41 produtos, 3 marcas,
  8 categorias, fotos e estoque) carregados por seeds; Site URL e Redirect URLs do Auth configurados.
  O catálogo vem de `scripts/generate-catalog-seed.mjs`, que gera um seed idempotente a partir dos
  dados do app.
- Lançamento com compra só pelo WhatsApp: o app sabe o que cada fonte de dados atende e, no modo
  Supabase, esconde o que ainda não tem backend em vez de chamar uma API REST inexistente.
  Carrinho sem “Finalizar compra”, frete e cupom; “Comprar agora” e o carrinho rápido levam ao
  pedido pelo WhatsApp; `/checkout` redireciona para ele; produto esgotado sem “Avise-me” e sem
  cálculo de frete; CEP sem preenchimento automático. Meus pedidos, rastreio e programa de
  parceiros mostram “Página indisponível” e saem dos menus e do rodapé. No admin ficam só os
  Pedidos WhatsApp, e as demais páginas levam a eles. Mock e API REST continuam com tudo.
- Ações em lote nos cadastros do admin: caixas de seleção por linha (e por cartão no celular),
  “Selecionar todos desta página” e “Selecionar todos os N” da lista filtrada; Ativar, Desativar
  (Suspender nos parceiros) e Excluir com confirmação. Os registros são gravados um a um e uma
  falha não interrompe os demais: o aviso diz quantos foram concluídos e o motivo da falha.
- Exportação em CSV em todas as listagens do admin: exporta a seleção ou, sem seleção, a lista
  filtrada, buscada e ordenada (todas as páginas). Arquivo `lista-AAAA-MM-DD.csv` em UTF-8 com BOM e
  separado por ponto e vírgula, pronto para planilhas em português; células que começam como
  fórmula são neutralizadas.
- Menu do admin mostra quantos pedidos WhatsApp estão em aberto (aguardando contato ou em
  negociação), no item “Pedidos WhatsApp”, no grupo “Vendas” quando recolhido e no botão do menu
  no celular.
- Dashboard executivo: desempenho de hoje, 7 ou 30 dias (`?periodo=`) comparado com o período
  anterior de mesma duração (hoje contra ontem até o mesmo horário), com receita confirmada,
  pedidos, ticket médio, pedidos WhatsApp, conversão WhatsApp (em pontos percentuais) e receita
  via WhatsApp; “Situação atual” reúne pendências e números do catálogo.
- Formulários do admin validam antes de salvar com o mesmo schema do serviço: cada erro aparece no
  próprio campo, em português, a página rola até o primeiro e o foca, e as mensagens acompanham as
  correções.
- A proteção de alterações não salvas vale também para o logo do cabeçalho e para os botões
  Voltar/Avançar do navegador (e o Voltar do Android): “Sair sem salvar?” mantém a página e as
  alterações ao escolher ficar.
- Botão Salvar sempre à vista nos formulários do admin: a barra com Cancelar, Salvar e o aviso de
  alterações não salvas acompanha a rolagem até o fim do formulário (web).
- Listagens do admin guardam busca, ordenação, página e filtro na URL (`?busca=`, `?ordem=-preco`,
  `?pagina=`, `?filtro=`): recarregar, voltar ou abrir um link reabre a lista no mesmo ponto.
- Filtros rápidos com contagem: produtos (ativos, inativos, estoque baixo ou esgotado, em oferta),
  cupons (ativos, inativos, expirados), parceiros (ativos, em análise, suspensos), pedidos
  (aguardando pagamento, em andamento, entregues, cancelados ou estornados), pedidos WhatsApp (em
  aberto, convertidos, perdidos ou expirados) e comissões (a liberar, disponíveis, pagas,
  estornadas). Estoque baixo e comissões a liberar seguem a mesma regra do dashboard.
- O menu lateral (admin, conta e parceiro) pergunta “Sair sem salvar?” antes de deixar uma página
  com alterações não salvas, inclusive no “Sair”; ficar mantém a página e as alterações.
- Admin no celular: ordenação dos cartões por chips “Ordenar por” e métricas do dashboard em duas
  colunas. Ao editar ou gerenciar um registro, a página volta ao topo para mostrar o formulário.
- Listagens do admin com busca (sem diferenciar acentos e maiúsculas), ordenação pelo cabeçalho
  das colunas (preço, estoque, datas e valores pelo número, não pelo texto) e paginação de 20 em 20. No celular, cada registro vira um cartão com as ações ao lado do título.
- Campos de referência: setas e Enter escolhem pelo teclado; listas grandes mostram os 50
  primeiros resultados e pedem para refinar a busca; “Cadastrar marca/categoria/fabricante…”
  abre o cadastro sem sair do formulário e já vincula o registro criado.
- Formulários do admin avisam “Alterações não salvas”, pedem confirmação antes de descartar e o
  navegador pede confirmação ao fechar ou recarregar a aba com alterações pendentes.
- O menu do admin e da conta lembra os grupos abertos e fechados entre sessões.
- Ciclo de vida dos pedidos WhatsApp: só as mudanças de situação válidas aparecem no menu (um pedido
  convertido é final; perdido ou expirado pode voltar à negociação). Converter pede confirmação e
  baixa o estoque dos itens uma única vez; sem estoque, a conversão é recusada e o pedido continua
  aberto. Pedidos em aberto sem atualização por 7 dias passam a “Expirado”.
- Dashboard do admin com o canal WhatsApp: pedidos recebidos, em aberto, convertidos, taxa de
  conversão (sobre os encerrados) e receita convertida.
- Backend dos pedidos WhatsApp no Supabase (proposto, não aplicado): tabelas `whatsapp_orders` e
  `whatsapp_order_items`, coluna `coupons.sales_channel` e funções que reprecificam os itens,
  revalidam o cupom no canal WhatsApp, numeram sem buracos (`WA-1001`…), controlam as transições e
  baixam o estoque com `inventory_movements`. Dados do cliente visíveis só para administradores.
  Validado num Postgres local com `supabase/tests/whatsapp_orders.sql`; no modo Supabase o app usa
  essas funções em vez do contrato REST.
- Campos que ligam registros por ID viram seleção pelo nome, com busca por nome, código ou ID:
  categoria, subcategoria, marca e fabricante do produto; categoria pai; fabricante da marca;
  parceiro, categorias, produtos e fabricantes elegíveis do cupom; produtos e categorias da
  promoção. A subcategoria lista só as filhas da categoria escolhida e é limpa quando a categoria
  muda. Um ID sem registro aparece como “(não encontrado)” em vez de sumir.
- “Modalidades autorizadas” do parceiro vira um select múltiplo com os nomes das modalidades
  (Comissão financeira, Crédito para compras, Desconto exclusivo para alunos e Modelo híbrido),
  em vez dos códigos digitados separados por vírgula.
- Menu do admin com grupos recolhíveis: Dashboard fixo no topo e Catálogo, Vendas, Parceiros,
  Conteúdo da loja, Sistema e Minha conta (por último) abrindo e fechando pelo título. O grupo da
  página atual já vem aberto. Administradores veem o mesmo menu em Minha conta. No celular, o
  botão do menu mostra o grupo e a seção atual.
- Pedidos do WhatsApp registrados na loja: ao abrir a conversa, o pedido ganha um número (`WA-1001`,
  `WA-1002`…) que vai no início da mensagem e aparece na tela. Preços e cupom são recalculados pela
  loja; reenviar o mesmo pedido não gera duplicado (chave de idempotência). O pedido não reserva
  estoque nem gera cobrança. Se o registro falhar, a conversa abre mesmo assim, sem número.
- Admin “Pedidos WhatsApp”: lista com número, data, cliente, telefone, cupom, total estimado e
  situação (Aguardando contato, Em negociação, Convertido, Perdido), com ações para mudar a situação
  e abrir a conversa com o cliente. Contrato REST `POST /whatsapp-orders`,
  `GET /admin/whatsapp-orders` e `PATCH /admin/whatsapp-orders/:id/status`.
- Canal de compra nos cupons (“Site e WhatsApp”, “Somente site”, “Somente WhatsApp”), editável no
  admin. `WHATSAPP-AMIGOS` passa a valer somente no WhatsApp; no carrinho do site aparece “Este
  cupom é válido somente para compras pelo WhatsApp.”.
- Cupom `WHATSAPP-AMIGOS` no Mock Mode: 10% de desconto, sem pedido mínimo nem teto, uso ilimitado,
  sem validade e aplicável também a produtos em promoção. Aceito em minúsculas (`whatsapp-amigos`).
- Marcas Nutra Gold e True no catálogo do Mock Mode, com 9 produtos: Whey DUO Protein 900g (Açaí,
  Chocolate, Banana com Canela, Doce de Leite e Leitinho), Creatina Monohidratada 300g, True Whey
  Protein Dark Chocolate 837g, True Whey Protein Coconut Ice Cream 837g e True Protein Vanilla Ice
  Cream 900g. Fotos, descrição, tabela nutricional, ingredientes, modo de uso e advertências vêm
  das páginas oficiais das marcas; cada sabor do DUO é um produto porque a tabela nutricional muda.
- Menu lateral único para as áreas logadas (cliente, parceiro e administração): avatar com nome e
  e-mail, ícones, grupos, destaque da seção atual (inclusive em páginas internas, como o detalhe
  do pedido) e “Sair”. No celular e no tablet o menu recolhe e mostra a seção atual. O portal do
  parceiro ganhou atalhos para a conta e a loja, e o admin agrupa os itens por área.
- Compra pelo WhatsApp no carrinho: o cliente envia o pedido (itens, quantidades, preços, código,
  cupom e total estimado sem frete) para um número de vendas e recebe um modelo para preencher o
  endereço de entrega. Os destaques (desconto, entrega e condições especiais) e os números ficam no
  admin (“WhatsApp” e “Configurações”); com vários números ativos, o cliente escolhe com quem
  falar. Tabela `whatsapp_channels` com RLS, seed com o número 55 47 99965-8995 e contrato REST
  `GET /store/whatsapp-channels` e `/admin/whatsapp-channels` (migration e seed propostos, não
  aplicados).
- Catálogo real da Essential Nutrition no Mock Mode: 32 produtos com fotos, descrição, tabela
  nutricional, ingredientes, modo de uso e advertências das páginas oficiais da marca; categorias
  reorganizadas (Whey Protein, Proteínas, Colágeno, Creatina, Pré-Treino e Energia, Aminoácidos,
  Vitaminas e Ômega-3, Bem-Estar).
- Teste E2E responsivo de todas as rotas em desktop, notebook, tablet e celular, cobrindo 404,
  erro de carregamento, rolagem horizontal, imagens quebradas e erros de hidratação.
- Testes de manipulação financeira: preço injetado, estoque, cupom inválido e parcelamento.
- Proteção que impede publicar `mock` em `production`.
- `vercel.json` com rewrites das rotas dinâmicas e cabeçalhos de segurança.
- Documentação: schema do banco, auditoria de segurança, relatório de testes, status de
  implementação, prontidão para produção, próximos passos e este changelog.

### Alterado

- Admin em largura total: a área administrativa ocupa toda a tela, sem a coluna centralizada da
  loja, para as tabelas largas não ficarem cortadas (`Container` com `isFluid`).
- Ao entrar, o administrador vai direto ao Dashboard (ou à primeira página que o backend serve);
  clientes e parceiros continuam indo para “Minha conta”, e um `redirect` válido segue valendo.
- Campos de valor do admin e o valor de resgate do parceiro com máscara de reais: os dígitos
  preenchem o valor a partir dos centavos (“14990” vira “R$ 149,90”). Campos inteiros aceitam só
  dígitos.
- Datas de cupons e promoções (início, expiração e fim) com máscara DD/MM/AAAA e calendário mensal;
  o início vale das 00:00 e o fim até as 23:59 do dia, no horário de Brasília, gravados em ISO 8601.
  Data inexistente é recusada no próprio campo.
- No pedido pelo WhatsApp, o CPF passa a ser opcional (“CPF (opcional)”): sem ele, a mensagem não
  traz a linha do CPF e o cadastro do cliente usa o e-mail como chave; um CPF informado continua
  validado e, num pedido posterior, completa o cadastro feito sem ele. No banco, a migration
  `20261218000000_optional_whatsapp_cpf.sql`, aplicada em produção, aceita o CPF nulo e serializa
  o registro do contato por CPF e e-mail. O checkout on-line continua exigindo o CPF para a nota.
- Enquanto a loja vende só pelo WhatsApp (sem checkout online), a vitrine esconde as ofertas que
  ainda não pode cumprir: parcelamento no cartão (benefício “Até 12x no Cartão”, mensagem da barra
  superior e “ou Nx de” nos preços), preço no Pix, formas de pagamento do rodapé e a mensagem de
  frete grátis (que depende da cotação de frete). Os dados continuam salvos e voltam a aparecer
  quando o checkout online for ligado. O carrinho lateral troca “Finalizar compra” pelo botão verde
  “Comprar pelo WhatsApp”, como na página do carrinho.
- Sem checkout online, o “Comprar agora” da página do produto fica verde, com o ícone do WhatsApp,
  já que abre o pedido pelo WhatsApp. A identificação do pedido pelo WhatsApp não mostra mais
  “Necessário para emissão da nota fiscal.”, e a barra superior some quando não há mensagens.
- Saudação e formas de pagamento da mensagem do WhatsApp saem do código e passam a ser editadas em
  Admin › Configurações. Sem saudação, a mensagem usa “Olá! Segue meu pedido na {loja}.”; sem
  formas de pagamento, a seção é omitida. Os destaques do canal, que não apareciam mais na loja,
  foram removidos das configurações; dados antigos continuam sendo lidos.
- Mensagem da compra pelo WhatsApp simplificada a pedido da loja: nova saudação do canal exclusivo,
  itens sem código e separados por linha em branco, sem o modelo de endereço de entrega e com as
  formas de pagamento (Pix, Pix parcelado em até 3x e link de pagamento).
- Botão “Comprar pelo WhatsApp”, no verde do WhatsApp, passa para o card de resumo do carrinho,
  logo abaixo de “Finalizar compra”; o card separado com os destaques do canal foi removido.
- Barra de avisos e cabeçalho com o preto da logo; atalhos (Atendimento, Minha conta, Favoritos e
  Carrinho) e o botão de menu em branco.
- Compra pelo WhatsApp passa pela identificação: o botão do carrinho abre `/checkout/whatsapp`, que
  pede nome completo, e-mail, telefone e CPF (obrigatórios e validados) e mostra o resumo com cupom
  de desconto. Ao continuar, a conversa abre com os dados do cliente no início da mensagem e o cupom
  validado nos totais; com vários números de vendas, o cliente escolhe com quem falar.
- Listas do admin (recursos do catálogo e da loja, pedidos e comissões) com um botão “Ações” que
  abre as opções da linha em um menu, no lugar dos botões soltos que ficavam cortados na tabela.
- Produtos demonstrativos de outras marcas removidos do Mock Mode; banners, pedidos de exemplo e
  testes passam a usar o catálogo Essential Nutrition. Cupom `DUX5` substituído por `ESSENTIAL5`.

### Corrigido

- O rodapé não mostra mais o título “Formas de pagamento” sem nenhuma forma cadastrada.

- Menu lateral: cada clique recarregava a página inteira desde a proteção de alterações não
  salvas; a navegação volta a acontecer dentro do app, sem novo carregamento.
- Menu “Ações”: a ação escolhida só roda depois que o menu fecha. Antes, o foco devolvido ao botão
  rolava a página de volta para a lista e tirava o foco de diálogos abertos pela ação.
- Admin: mudar a situação de um pedido WhatsApp atualiza também o estoque, o dashboard e a loja.
- Admin: a modalidade vigente do parceiro precisa estar entre as modalidades autorizadas; o
  formulário só oferece as autorizadas como vigente.
- Listagens do admin ocupam toda a largura do card; as colunas se distribuem na proporção da
  largura base e, em telas estreitas, a tabela continua rolando na horizontal.
- Botão de cadastro com o gênero correto (“Nova marca”, “Nova categoria”, “Nova promoção”), em
  vez de “Novo” para todas as entidades.
- GitHub Actions voltou a passar no typecheck: `src/shared/types/expo-env.d.ts` era ignorado pelo
  `.gitignore` e não chegava ao CI.
- Botões “Aplicar” (cupom) e “Calcular” (frete) alinhados à linha do campo, inclusive com mensagem
  de erro; “Assinar” da newsletter centralizado no campo de e-mail.
- Campos “Mínimo” e “Máximo” da faixa de preço cortados na barra lateral do catálogo.
- Erro de hidratação do React (#418) ao abrir por link direto a busca (`/busca?q=`) e o catálogo com
  filtros (`/produtos?marca=`), que descartava o HTML pré-renderizado.
- Links da documentação para um arquivo de status inexistente.

## Estágio B — Supabase Auth (2026-11-26)

### Adicionado

- Login, cadastro, recuperação e troca de senha pelo Supabase Auth.
- Perfil e endereços do cliente no Supabase.
- Sincronização da sessão do Supabase com a sessão do app, incluindo a renovação de tokens.

## Estágio A — Integração Supabase (2026-11-26)

### Adicionado

- Baseline do schema remoto (`public`, `private`, trigger do Auth, buckets e políticas de Storage).
- Fonte de dados `supabase` para Home, configurações, catálogo e produtos.
- Migration proposta de acesso público à vitrine (`inventory` e newsletter), ainda não aplicada.
- CI em pushes para `staging`.

### Corrigido

- Mappers alinhados ao formato real de `store_settings` e `home_sections`.
- Leitura de avaliações restrita às colunas públicas.

## Plataforma inicial (2026-11-26)

### Adicionado

- Loja completa em Mock Mode: catálogo, busca, produto, carrinho, checkout, conta do cliente,
  portal de parceiros e painel administrativo, com contratos REST para o API Mode.
